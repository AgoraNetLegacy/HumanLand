import type { Prisma } from "@prisma/client";
import { WorkshopError } from "./workshop-error";

// Evaluate under the workshop lock for writes. For reads, a facilitator
// receives only a boolean, never a list of outstanding member IDs.
export async function hasProtectedTurns(tx:Prisma.TransactionClient,workshopId:string){
 const round=await tx.round.findFirst({
  where:{workshopId,state:"OPEN",closesAt:{gt:new Date()},
   OR:[{accessExtendedAt:{not:null}},{extensions:{some:{}}}]},
  select:{id:true,kind:true}
 });
 if(!round)return false;
 const pending=await tx.workshopMember.findFirst({
  where:{workshopId,member:{
   passkeyLabMembership:{is:{revokedAt:null}},
   turns:{none:{roundId:round.id,kind:round.kind}}
  }},
  select:{workshopId:true}
 });
 return !!pending;
}

// All three transitions would end the common window, including reopening
// a different phase. Never rely on a stale browser's disabled button.
export async function requireWindowComplete(tx:Prisma.TransactionClient,workshopId:string){
 if(await hasProtectedTurns(tx,workshopId))
  throw new WorkshopError("Wait until the extended deadline or until every active participant contributes or passes.",409);
}
