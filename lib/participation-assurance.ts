import {randomInt} from "node:crypto";
import type {Prisma} from "@prisma/client";
import {LAB_BUDGET_LIMITS} from "./lab-budget-policy.mjs";
import {presenceSession} from "./passkey-presence";
import {providerOrNull,roundCheckpointProvider, type CheckpointProvider, type CheckpointScope} from "./participation-checkpoints";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Policy={workshopId:string;checkpointProvider:string;checkpointSeed:string|null};
const windowMs=15*60_000;

// Legacy puzzle scenarios are restricted to explicitly marked local test databases.
// Never take this choice from workshop input, cookies, or a public client flag.
export function assuranceEnabled(){
 if(process.env.HUMANLAND_ASSURANCE_FIXTURE!=="1")return true;
 const url=new URL(process.env.DATABASE_URL||"");
 if(process.env.NODE_ENV==="production"||!["localhost","127.0.0.1","[::1]"].includes(url.hostname)||
    !["/humanland_test","/humanland_sentinel_test"].includes(url.pathname))
  throw new WorkshopError("The puzzle fixture requires an isolated local test database.",503);
 return false;
}

export function voteProvider(stored:string):CheckpointProvider|null{
 if(assuranceEnabled())return "PASSKEY";
 return providerOrNull(stored);
}

// The caller holds the workshop, account, session and membership locks. A view
// never rolls the dice. One remaining allowance follows a member across workshops.
export async function turnProvider(tx:Tx,policy:Policy,memberId:string,roundId:string,secret:unknown,preferPasskey=false):Promise<CheckpointProvider|null>{
 if(!assuranceEnabled())return roundCheckpointProvider(policy,memberId,roundId);
 const sessionId=presenceSession(secret);
 const session=await tx.passkeyLabSession.findUniqueOrThrow({where:{id:sessionId},
  select:{accountId:true,lastPresenceAt:true,account:{select:{membership:{select:{memberId:true,uncheckedTurns:true}}}}}});
 const member=session.account.membership;
 if(!member||member.memberId!==memberId)throw new WorkshopError("Membership changed. Sign in again.",403);
 const now=Date.now();
 if(!session.lastPresenceAt||session.lastPresenceAt.getTime()<=now-windowMs)return "PASSKEY";

 // Use the same local counters as Sentinel. A site-wide surge never singles
 // out a member. An elevated rate can require verification, never a sanction.
 const pressure=await tx.labRequestBudget.findFirst({where:{expiresAt:{gt:new Date(now)},OR:
  (["workshop","checkpoint"] as const).map(scope=>({
   id:"lab:account:"+scope+":"+session.accountId,count:{gte:Math.ceil(0.75*LAB_BUDGET_LIMITS.account[scope])}
  }))},select:{id:true}});
 if(pressure)return "PASSKEY";
 if(member.uncheckedTurns>0)return null;
 if(preferPasskey||process.env.HUMANLAND_CHECKPOINT_PROVIDER!=="TURNSTILE")return "PASSKEY";
 // A person can always choose the local passkey instead of contacting Cloudflare.
 const local=await tx.labParticipationCheckpoint.findFirst({where:{
  workshopId:policy.workshopId,memberId,kind:"ROUND",scopeId:roundId,sessionId,provider:"PASSKEY",
  expiresAt:{gt:new Date(now)}
 },select:{nonce:true}});
 return local?"PASSKEY":"TURNSTILE";
}

// Only called for a new contribution, in the transaction that records it.
// Rollback, retries, passes, votes and failed checks never advance the schedule.
export async function recordTurn(tx:Tx,scope:CheckpointScope,secret:unknown,provider:CheckpointProvider|null){
 if(!assuranceEnabled())return;
 if(provider==="PASSKEY")await tx.passkeyLabSession.update({where:{id:presenceSession(secret)},data:{lastPresenceAt:new Date()}});
 const updated=await tx.passkeyLabMembership.updateMany({
  where:{memberId:scope.memberId,revokedAt:null,...(!provider?{uncheckedTurns:{gt:0}}:{})},
  data:{uncheckedTurns:provider?randomInt(7):{decrement:1}}
 });
 if(updated.count!==1)throw new WorkshopError("Participation changed. Reload the workshop.",409);
}
