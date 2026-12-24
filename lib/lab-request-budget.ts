import { Prisma, PrismaClient } from "@prisma/client";
import { passkeyLabConfig,tokenHash } from "./passkey-lab";
import { WorkshopError } from "./workshop";
import { LAB_BUDGET_LIMITS } from "./lab-budget-policy.mjs";

export class LabBudgetError extends WorkshopError {
 constructor(public readonly retryAfter:number){super("This local demo is receiving too many requests. Please try again shortly.",429)}
}

// Atomic across application processes sharing the same database. A shared budget can
// itself be exhausted by an attacker, so this is a lab control, not DDoS protection.
// Prisma timestamps are UTC without a time zone: do not write server-local wall
// time into expiresAt or compare it with a zoned timestamp.
export async function spendLabBudget(db:PrismaClient|Prisma.TransactionClient,key:string,limit:number,seconds:number){
 if(!Number.isSafeInteger(limit)||limit<1||limit>1000000||!Number.isSafeInteger(seconds)||seconds<1||seconds>86400)throw Error("Invalid budget configuration");
 const rows=await db.$queryRaw<Array<{count:number;retryAfter:number}>>`
  INSERT INTO "LabRequestBudget" AS b ("id","count","expiresAt")
  VALUES (${key},1,(CURRENT_TIMESTAMP AT TIME ZONE 'UTC')+(${seconds} * INTERVAL '1 second'))
  ON CONFLICT ("id") DO UPDATE SET
   "count"=CASE WHEN b."expiresAt"<=(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN 1 ELSE LEAST(b."count"+1,${limit+1}) END,
   "expiresAt"=CASE WHEN b."expiresAt"<=(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')+(${seconds} * INTERVAL '1 second') ELSE b."expiresAt" END
  RETURNING "count",GREATEST(1,CEIL(EXTRACT(EPOCH FROM ("expiresAt"-(CURRENT_TIMESTAMP AT TIME ZONE 'UTC'))))::integer) AS "retryAfter"`;
 if(rows[0].count>limit)throw new LabBudgetError(rows[0].retryAfter);
 return rows[0].count;
}

export type LabBudgetScope="acknowledge"|"admission"|"workshop"|"review"|"checkpoint";
export function workshopBudgetScope(action:unknown):LabBudgetScope{
 if(typeof action==="string"&&action.startsWith("checkpoint-"))return "checkpoint";
 return typeof action==="string"&&(action.startsWith("moderation-")||action==="challenge"||action==="resolve")?"review":"workshop";
}
export async function enforceLabBudgets(db:PrismaClient,secret:unknown,scope:LabBudgetScope,workshopId?:unknown){
 passkeyLabConfig();
 const globalCount=await spendLabBudget(db,`lab:global:${scope}`,LAB_BUDGET_LIMITS.global[scope],60);
 // Best-effort cleanup of stale ephemeral records, with an hour's grace. Do not
 // delete invitations or memberships: those are needed for reconciliation.
 if(globalCount===1){const cutoff=new Date(Date.now()-3600000);await Promise.all([
  db.labRequestBudget.deleteMany({where:{id:{startsWith:"signal:v2:"},expiresAt:{lt:new Date()}}}),
  db.labRequestBudget.deleteMany({where:{OR:[{id:{startsWith:"lab:account:"}},{id:{startsWith:"lab:workshop:"}}],expiresAt:{lt:cutoff}}}),
  db.passkeyLabChallenge.deleteMany({where:{expiresAt:{lt:cutoff}}}),
  db.passkeyLabSession.deleteMany({where:{expiresAt:{lt:cutoff}}}),
  db.passkeyLabRecoveryCode.deleteMany({where:{expiresAt:{lt:cutoff}}})
 ]).catch(()=>undefined)}
 if(typeof secret!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(secret))return;
 const session=await db.passkeyLabSession.findUnique({where:{id:tokenHash(secret)},select:{accountId:true,expiresAt:true,account:{select:{membership:{select:{memberId:true,revokedAt:true}}}}}});
 if(!session||session.expiresAt<=new Date())return;
 await spendLabBudget(db,`lab:account:${scope}:${session.accountId}`,LAB_BUDGET_LIMITS.account[scope],60);
 // Allocate a workshop bucket only for an authenticated, active participant of
 // an existing lab workshop. Arbitrary IDs must not create database rows.
 const membership=session.account.membership;
 if(scope==="acknowledge"||scope==="admission"||typeof workshopId!=="string"||!workshopId||workshopId.length>128||!membership?.memberId||membership.revokedAt)return;
 const participant=await db.workshopMember.findFirst({where:{workshopId,memberId:membership.memberId,workshop:{passkeyLabWorkshop:{isNot:null}}},select:{workshopId:true}});
 if(participant)await spendLabBudget(db,`lab:workshop:${scope}:${participant.workshopId}`,LAB_BUDGET_LIMITS.workshop[scope],60);
}
