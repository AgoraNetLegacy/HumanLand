import { PrismaClient } from "@prisma/client";
import { passkeyLabConfig,tokenHash } from "./passkey-lab";
import { WorkshopError } from "./workshop";

export class LabBudgetError extends WorkshopError {
 constructor(public readonly retryAfter:number){super("This local demo is receiving too many requests. Please try again shortly.",429)}
}

// Atomic across application processes sharing the same database. A shared budget can
// itself be exhausted by an attacker, so this is a lab control, not DDoS protection.
export async function spendLabBudget(db:PrismaClient,key:string,limit:number,seconds:number){
 if(!Number.isSafeInteger(limit)||limit<1||limit>1000000||!Number.isSafeInteger(seconds)||seconds<1||seconds>86400)throw Error("Invalid budget configuration");
 const rows=await db.$queryRaw<Array<{count:number;retryAfter:number}>>`
  INSERT INTO "LabRequestBudget" AS b ("id","count","expiresAt")
  VALUES (${key},1,NOW()+(${seconds} * INTERVAL '1 second'))
  ON CONFLICT ("id") DO UPDATE SET
   "count"=CASE WHEN b."expiresAt"<=NOW() THEN 1 ELSE LEAST(b."count"+1,${limit+1}) END,
   "expiresAt"=CASE WHEN b."expiresAt"<=NOW() THEN NOW()+(${seconds} * INTERVAL '1 second') ELSE b."expiresAt" END
  RETURNING "count",GREATEST(1,CEIL(EXTRACT(EPOCH FROM ("expiresAt"-NOW())))::integer) AS "retryAfter"`;
 if(rows[0].count>limit)throw new LabBudgetError(rows[0].retryAfter);
 return rows[0].count;
}

export async function enforceLabBudgets(db:PrismaClient,secret:unknown,scope:"admission"|"workshop"){
 passkeyLabConfig();
 const globalCount=await spendLabBudget(db,`lab:global:${scope}`,300,60);
 // Best-effort cleanup of stale ephemeral records, with an hour's grace. Do not
 // delete invitations or memberships: those are needed for reconciliation.
 if(globalCount===1){const cutoff=new Date(Date.now()-3600000);await Promise.all([
  db.labRequestBudget.deleteMany({where:{id:{startsWith:"lab:account:"},expiresAt:{lt:cutoff}}}),
  db.passkeyLabChallenge.deleteMany({where:{expiresAt:{lt:cutoff}}}),
  db.passkeyLabSession.deleteMany({where:{expiresAt:{lt:cutoff}}}),
  db.passkeyLabRecoveryCode.deleteMany({where:{expiresAt:{lt:cutoff}}})
 ]).catch(()=>undefined)}
 if(typeof secret!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(secret))return;
 const session=await db.passkeyLabSession.findUnique({where:{id:tokenHash(secret)},select:{accountId:true,expiresAt:true}});
 if(session && session.expiresAt>new Date())await spendLabBudget(db,`lab:account:${scope}:${session.accountId}`,60,60);
}
