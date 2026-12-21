import { randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { lockLabSession } from "./invitation-lab";
import { passkeyLabConfig } from "./passkey-lab";
import { lockWorkshop } from "./locking";
import { advanceRound,submitContribution,validateFrame,WorkshopError } from "./workshop";

// All account-backed workshops are local fictional experiments, never a real admission system.
async function ensureMember(tx:Prisma.TransactionClient,accountId:string){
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
async function actor(tx:Prisma.TransactionClient,secret:unknown){return ensureMember(tx,await lockLabSession(tx,secret))}
async function requireLabWorkshop(tx:Prisma.TransactionClient,id:string){
 if(!await tx.passkeyLabWorkshop.findUnique({where:{workshopId:id}}))throw new WorkshopError("Lab workshop not found.",404);
}
export async function listAccountWorkshops(db:PrismaClient,secret:unknown){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  const memberId=await actor(tx,secret);
  return tx.workshop.findMany({where:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}},select:{id:true,title:true},orderBy:{createdAt:"desc"}});
 });
}
export async function createAccountWorkshop(db:PrismaClient,secret:unknown,input:Parameters<typeof validateFrame>[0]){
 passkeyLabConfig();const frame=validateFrame(input);
 return db.$transaction(async tx=>{
  const memberId=await actor(tx,secret);
  return tx.workshop.create({data:{...frame,passkeyLabWorkshop:{create:{}},members:{create:{memberId,role:"facilitator"}},frames:{create:{solving:frame.solving,needToKnow:frame.needToKnow,success:frame.success}},rounds:{create:{phase:"Define the problem",cycleKey:randomUUID(),kind:"PRIMARY",closesAt:new Date(Date.now()+7*86400000)}}},select:{id:true}});
 });
}
export async function addAccountWorkshopMember(db:PrismaClient,secret:unknown,workshopId:string,handle:unknown){
 passkeyLabConfig();
 if(typeof handle!=="string")throw new WorkshopError("Choose a lab handle.");
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);await requireLabWorkshop(tx,workshopId);
  const memberId=await actor(tx,secret);
  const membership=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(membership?.role!=="facilitator")throw new WorkshopError("Only the facilitator can add a participant.",403);
  const target=await tx.passkeyLabAccount.findUnique({where:{handle},select:{id:true}});
  if(!target)throw new WorkshopError("Active demo account not found.",404);
  const targetMemberId=await ensureMember(tx,target.id);
  const existing=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId:targetMemberId}}});
  if(existing)return existing;
  const round=await tx.round.findFirst({where:{workshopId,phase:"Define the problem",kind:"PRIMARY",state:"OPEN"}});
  if(!round || await tx.contribution.count({where:{workshopId}}) || await tx.phaseReview.count({where:{workshopId}}))throw new WorkshopError("Add participants before the first contribution.",409);
  return tx.workshopMember.create({data:{workshopId,memberId:targetMemberId,role:"participant"}});
 });
}
async function identify(db:PrismaClient,secret:unknown){return db.$transaction(tx=>actor(tx,secret))}
export async function submitAccountWorkshopContribution(db:PrismaClient,secret:unknown,input:{workshopId:string;roundId:string;body:string;sourceUrl?:string|null;replyToId?:string|null;requestId:string}){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return submitContribution(db,{...input,memberId},async tx=>{await requireLabWorkshop(tx,input.workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403)});
}
export async function advanceAccountWorkshop(db:PrismaClient,secret:unknown,workshopId:string,roundId:string){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return advanceRound(db,workshopId,memberId,roundId,async tx=>{await requireLabWorkshop(tx,workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403)});
}
export async function getAccountWorkshop(db:PrismaClient,secret:unknown,workshopId:string){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  await requireLabWorkshop(tx,workshopId);const memberId=await actor(tx,secret);
  const membership=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(!membership)throw new WorkshopError("This lab account is not a workshop participant.",403);
  const w=await tx.workshop.findUniqueOrThrow({where:{id:workshopId},include:{members:{include:{member:true}},rounds:{where:{state:"OPEN"}},contributions:{include:{author:true,round:true},orderBy:{createdAt:"asc"}}}});
  const round=w.rounds[0]||null;
  const contributions=w.contributions.filter(c=>!(round?.kind==="PRIMARY" && c.roundId===round.id && c.memberId!==memberId));
  const used=round?!!await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId,kind:round.kind}}}):false;
  return {id:w.id,title:w.title,question:w.question,solving:w.solving,needToKnow:w.needToKnow,success:w.success,role:membership.role,members:w.members.map(m=>m.member.displayName),round:round?{id:round.id,kind:round.kind,phase:round.phase,cycleKey:round.cycleKey}:null,used,contributions:contributions.map(c=>({id:c.id,author:c.author.displayName,body:c.body,kind:c.kind,cycleKey:c.round.cycleKey,replyToId:c.replyToId}))};
 });
}
