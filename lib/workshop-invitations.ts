import type {Prisma,PrismaClient} from "@prisma/client";
import {lockWorkshop} from "./locking";
import {lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {blockPeer,ensureMember,activeAccount,blockedPeers,lockPair} from "./community-access";
import {communityTransaction} from "./community-db";
import {WorkshopError} from "./workshop-error";

const day=86400000;
const open=(now:Date)=>({
  rounds:{some:{phase:"Define the problem",kind:"PRIMARY",state:"OPEN",closesAt:{gt:now}}},
  contributions:{none:{}},reviews:{none:{}}
});
const unavailable=()=>new WorkshopError("This invitation is no longer available. Refresh My workshops.",409);

// Read current eligibility instead of storing notifications with private previews.
export async function incoming(tx:Prisma.TransactionClient,id:string,excluded:string[]){
  const now=new Date();
  const rows=await tx.labWorkshopInvitation.findMany({
    where:{recipientId:id,closedAt:null,expiresAt:{gt:now},senderId:{notIn:excluded},sender:{revokedAt:null},
      workshop:{workshop:open(now)}},
    select:{id:true,expiresAt:true,sender:{select:{account:{select:{handle:true}}}},
      workshop:{select:{workshop:{select:{title:true}}}}},
    orderBy:[{createdAt:"desc"},{id:"asc"}]
  });
  return rows.map(r=>({id:r.id,from:r.sender.account.handle,title:r.workshop.workshop.title,expires:r.expiresAt.toISOString()}));
}

export function workshopInbox(db:PrismaClient,secret:unknown,handle:string){
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const member=await activeAccount(tx,await lockLabSession(tx,secret),handle);
    return incoming(tx,member.id,await blockedPeers(tx,member.id));
  });
}

export async function sendWorkshopInvitation(db:PrismaClient,secret:unknown,workshopId:string,input:Record<string,unknown>){
  passkeyLabConfig();
  const handle=typeof input.handle==="string"?input.handle.trim():"";
  if(!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(handle)||handle===input.expectedHandle)
    throw new WorkshopError("Choose another fictional handle.");
  return communityTransaction(db,async tx=>{
    await lockWorkshop(tx,workshopId);
    const sender=await activeAccount(tx,await lockLabSession(tx,secret),input.expectedHandle);
    const role=sender.memberId && await tx.workshopMember.findUnique({
      where:{workshopId_memberId:{workshopId,memberId:sender.memberId}},select:{role:true}});
    if(!role||role.role!=="facilitator")throw new WorkshopError("Only the facilitator can invite a participant.",403);
    const now=new Date();
    const workshop=await tx.workshop.findFirst({where:{id:workshopId,passkeyLabWorkshop:{isNot:null},...open(now)},select:{id:true}});
    if(!workshop)throw new WorkshopError("Invite participants before the first contribution while the opening round is active.",409);
    const target=await tx.passkeyLabMembership.findFirst({where:{account:{handle},revokedAt:null},select:{id:true,memberId:true}});
    // Do not reveal inactive accounts, blocks, or a recipient's private decline.
    if(!target)return;
    const pair=await lockPair(tx,sender.id,target.id);
    const key={workshopId,recipientId:target.id};
    if(input.action==="withdraw-invite"){
      await tx.labWorkshopInvitation.updateMany({where:{...key,senderId:sender.id,closedAt:null},data:{closedAt:now}});
      return;
    }
    if(await tx.labMemberBlock.findFirst({where:{OR:pair}}))return;
    if(target.memberId && await tx.workshopMember.findFirst({where:{workshopId,memberId:target.memberId}}))return;
    if(await tx.labWorkshopInvitation.count({where:{senderId:sender.id,createdAt:{gt:new Date(+now-day)}}})>=30)
      throw new WorkshopError("You can send thirty workshop invitations per day.",429);
    await tx.labWorkshopInvitation.upsert({where:{workshopId_recipientId:key},update:{},
      create:{...key,senderId:sender.id,expiresAt:new Date(+now+2*day)}});
  });
}

export async function respondToInvitation(db:PrismaClient,secret:unknown,input:Record<string,unknown>){
  passkeyLabConfig();
  const id=input.invitationId;
  if(typeof id!=="string"||!id||id.length>64||(input.action!=="accept-invite" && input.action!=="decline-invite" && input.action!=="block-inviter"))throw unavailable();
  return communityTransaction(db,async tx=>{
    const ref=await tx.labWorkshopInvitation.findUnique({where:{id},select:{workshopId:true,senderId:true,recipientId:true}});
    if(!ref)throw unavailable();
    const {workshopId,senderId,recipientId}=ref;
    await lockWorkshop(tx,workshopId);
    const accountId=await lockLabSession(tx,secret);
    const recipient=await activeAccount(tx,accountId,input.expectedHandle);
    if(recipient.id!==recipientId)throw unavailable();
    const pair=await lockPair(tx,senderId,recipientId);
    const now=new Date();
    if(await tx.labMemberBlock.findFirst({where:{OR:pair}}))throw unavailable();
    const claimed=await tx.labWorkshopInvitation.updateMany({
      where:{id,recipientId,closedAt:null,expiresAt:{gt:now}},data:{closedAt:now}});
    if(!claimed.count)throw unavailable();
    if(input.action==="block-inviter"){
      await blockPeer(tx,recipientId,senderId);
      return null;
    }
    if(input.action==="decline-invite")return null;
    const active=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "PasskeyLabMembership"
      WHERE "id"=${senderId} AND "revokedAt" IS NULL FOR SHARE`;
    if(!active.length || !await tx.workshop.findFirst({where:{id:workshopId,...open(now),
      members:{some:{role:"facilitator",member:{passkeyLabMembership:{id:senderId}}}}},select:{id:true}}))throw unavailable();
    const memberId=await ensureMember(tx,accountId);
    await tx.workshopMember.create({data:{workshopId,memberId,role:"participant"}});
    return workshopId;
  });
}
