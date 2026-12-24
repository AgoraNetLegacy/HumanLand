import {closeExchanges} from "./project-safety";
import type {Prisma} from "@prisma/client";
import {WorkshopError} from "./workshop-error";

export async function activeAccount(tx:Prisma.TransactionClient,accountId:string,expectedHandle:unknown){
  const member=await tx.passkeyLabMembership.findUnique({where:{accountId},
    select:{id:true,memberId:true,revokedAt:true,account:{select:{handle:true}}}});
  if(!member || member.revokedAt)throw new WorkshopError("Activate a demo membership first.",403);
  if(expectedHandle!==member.account.handle)throw new WorkshopError("Account changed. Reload the page.",409);
  return member;
}

export async function blockedPeers(tx:Prisma.TransactionClient,id:string){
  const edges=await tx.labMemberBlock.findMany({where:{OR:[{blockerId:id},{blockedId:id}]}});
  return edges.map(e=>e.blockerId===id?e.blockedId:e.blockerId);
}

// Block and invitation writes for the same pair share one transaction lock.
export async function lockPair(tx:Prisma.TransactionClient,a:string,b:string){
  const pair=JSON.stringify([a,b].sort());
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(7093,hashtext(${pair}))`;
  return [{blockerId:a,blockedId:b},{blockerId:b,blockedId:a}];
}

export async function ensureMember(tx:Prisma.TransactionClient,accountId:string){
 const rows=await tx.$queryRaw<Array<{id:string;memberId:string|null;revokedAt:Date|null}>>`SELECT "id", "memberId", "revokedAt" FROM "PasskeyLabMembership" WHERE "accountId"=${accountId} FOR UPDATE`;
 const membership=rows[0];
 if(!membership || membership.revokedAt)throw new WorkshopError("An active demo membership is required.",403);
 if(membership.memberId)return membership.memberId;
 const account=await tx.passkeyLabAccount.findUnique({where:{id:accountId},select:{handle:true}});
 if(!account)throw new WorkshopError("Lab account not found.",401);
 const member=await tx.member.create({data:{handle:`lab_${accountId}`,displayName:account.handle}});
 await tx.passkeyLabMembership.update({where:{id:membership.id},data:{memberId:member.id}});
 return member.id;
}

export async function blockPeer(tx:Prisma.TransactionClient,blocker:string,blocked:string){
  const pair=await lockPair(tx,blocker,blocked);
  await tx.labMemberBlock.upsert({where:{blockerId_blockedId:pair[0]},create:pair[0],update:{}});
  const [firstId,secondId]=[blocker,blocked].sort();
  await closeExchanges(tx,{firstId,secondId});
  await tx.labWorkshopInvitation.updateMany({where:{closedAt:null,
    OR:pair.map(p=>({senderId:p.blockerId,recipientId:p.blockedId}))},data:{closedAt:new Date()}});
}
