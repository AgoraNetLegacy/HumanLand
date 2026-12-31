import {randomUUID} from "node:crypto";
import type {Prisma} from "@prisma/client";
import {blockPeer,lockPair} from "./community-access";
import {introLimits as limits,reportReasons} from "./project-limits";
import {closeExchanges,stopIntroductions} from "./project-safety";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Input=Record<string,unknown>;
const day=86400000;
const unavailable=()=>new WorkshopError("This introduction is unavailable. Refresh the project.",409);
const pairIds=(a:string,b:string)=>a<b?{firstId:a,secondId:b}:{firstId:b,secondId:a};
type Volunteer={membershipId:string;introVersion:number|null;introKey:string|null;membership:{account:{handle:string}}};
type Peer={
  handle:string;key:string;status:"available"|"incoming"|"requested"|"open"|"cooldown";
  exchangeId?:string;expires?:string;notes:{position:number;mine:boolean;body:string}[]
};

// Called only with active, unblocked volunteers who belong to this workshop.
// The facilitator has no special access. Never project the other party's decline.
export async function introductions(tx:Tx,workshopId:string,version:number,id:string,volunteers:Volunteer[]){
  const active=volunteers.filter(v=>v.introVersion===version&&v.introKey);
  const key=active.find(v=>v.membershipId===id)?.introKey??null;
  const peers:Peer[]=[];
  if(!key)return {key,peers};
  const now=new Date();
  const rows=await tx.labProjectExchange.findMany({
    where:{workshopId,expiresAt:{gt:now},OR:[{firstId:id},{secondId:id}]},
    select:{id:true,firstId:true,secondId:true,firstSent:true,version:true,status:true,expiresAt:true}
  });
  const byPeer=new Map(rows.map(r=>[r.firstId===id?r.secondId:r.firstId,r]));
  const open=new Map<string,{peer:Peer;first:boolean}>();
  for(const v of active){
    if(v.membershipId===id||!v.introKey)continue;
    const peer:Peer={handle:v.membership.account.handle,key:v.introKey,status:"available",notes:[]};
    peers.push(peer);
    const row=byPeer.get(v.membershipId);
    if(!row)continue;
    const first=row.firstId===id,sender=first===row.firstSent;
    peer.expires=row.expiresAt.toISOString();
    if(row.version!==version||row.status==="CLOSED"||(row.status==="DECLINED"&&!sender)){
      peer.status="cooldown";
      continue;
    }
    peer.exchangeId=row.id;
    peer.status=row.status==="OPEN"?"open":sender?"requested":"incoming";
    if(peer.status==="open")open.set(row.id,{peer,first});
  }
  if(open.size){
    const notes=await tx.labProjectNote.findMany({where:{exchangeId:{in:[...open.keys()]}},
      orderBy:{position:"asc"},select:{exchangeId:true,position:true,body:true,fromFirst:true}});
    for(const n of notes){
      const {peer,first}=open.get(n.exchangeId)!;
      peer.notes.push({position:n.position,mine:n.fromFirst===first,body:n.body});
    }
  }
  return {key,peers};
}

async function request(tx:Tx,workshopId:string,version:number,me:string,peer:string){
  // The caller holds the account and pair locks. Serialize a recipient's quota
  // across different workshops without locking a second account.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(7094,hashtext(${peer}))`;
  const now=new Date(),ids=pairIds(me,peer);
  const createdAt={gt:new Date(+now-day)};
  const outgoing=await tx.labProjectExchange.count({where:{createdAt,OR:[
    {firstId:me,firstSent:true},{secondId:me,firstSent:false}
  ]}});
  if(outgoing>=limits.outgoing)throw new WorkshopError("Three introduction requests per 24 hours. Try again later.",429);
  const incoming=await tx.labProjectExchange.count({where:{createdAt,OR:[
    {firstId:peer,firstSent:false},{secondId:peer,firstSent:true}
  ]}});
  // A second project cannot bypass a quiet decline, withdrawal or block.
  if(incoming>=limits.incoming||await tx.labProjectExchange.findFirst({where:{...ids,expiresAt:{gt:now}}}))
    throw unavailable();
  await tx.labProjectExchange.deleteMany({where:{...ids,expiresAt:{lte:now}}});
  await tx.labProjectExchange.create({data:{workshopId,version,...ids,firstSent:ids.firstId===me,
    createdAt:now,expiresAt:new Date(+now+limits.days*day)}});
}

// Caller holds the workshop and session locks and has rechecked the published edition.
export async function collaborate(tx:Tx,workshopId:string,version:number,me:string,roster:string[],input:Input){
  const {action,key,peerKey,exchangeId}=input;
  const where={workshopId_membershipId:{workshopId,membershipId:me}};
  const mine=await tx.labProjectVolunteer.findUnique({where});
  if(!mine)throw unavailable();
  if(action==="intro-enable"){
    if(mine.introKey||key!==null)throw unavailable();
    await tx.labProjectVolunteer.update({where,data:{introVersion:version,introKey:randomUUID()}});
    return;
  }
  if(!mine.introKey||mine.introVersion!==version||key!==mine.introKey)throw unavailable();
  if(action==="intro-disable")return stopIntroductions(tx,{workshopId,membershipId:me});
  if(typeof peerKey!=="string"||peerKey.length!==36||peerKey===key)throw unavailable();
  const target=await tx.labProjectVolunteer.findFirst({where:{workshopId,introVersion:version,introKey:peerKey,
    membership:{memberId:{in:roster},revokedAt:null}},select:{membershipId:true}});
  if(!target)throw unavailable();
  const peer=target.membershipId;
  const pair=await lockPair(tx,me,peer);
  const active=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "PasskeyLabMembership"
    WHERE "id" IN (${me},${peer}) AND "revokedAt" IS NULL FOR SHARE`;
  if(active.length!==2||await tx.labMemberBlock.findFirst({where:{OR:pair}}))throw unavailable();
  if(action!=="intro-note"&&"body" in input)throw new WorkshopError("Only an accepted conversation can contain notes.");
  if(action==="intro-block")return blockPeer(tx,me,peer);
  if(action==="intro-request")return request(tx,workshopId,version,me,peer);
  if(typeof exchangeId!=="string"||!exchangeId||exchangeId.length>64)throw unavailable();
  const now=new Date();
  const row=await tx.labProjectExchange.findFirst({where:{id:exchangeId,workshopId,version,
    ...pairIds(me,peer),expiresAt:{gt:now},status:{not:"CLOSED"}}});
  if(!row)throw unavailable();
  const first=row.firstId===me,sender=row.firstSent===first;
  if(action==="intro-report"){
    const {reason,position}=input;
    if(typeof reason!=="string"||!Object.hasOwn(reportReasons,reason))throw new WorkshopError("Choose a report reason.");
    if(row.status!=="OPEN"&&(sender||row.status!=="PENDING"))throw unavailable();
    let excerpt:string|null=null;
    if(position!==undefined){
      if(row.status!=="OPEN"||typeof position!=="number"||!Number.isSafeInteger(position)||position<1||position>limits.turns)throw unavailable();
      const note=await tx.labProjectNote.findUnique({where:{exchangeId_position:{exchangeId,position}}});
      if(!note||note.fromFirst===first)throw unavailable();
      excerpt=note.body;
    }
    await tx.labProjectReport.create({data:{subjectId:peer,reason,excerpt,createdAt:now,
      expiresAt:new Date(+now+limits.reportDays*day)}});
    return blockPeer(tx,me,peer);
  }
  if(action==="intro-end"&&(row.status==="OPEN"||sender))return closeExchanges(tx,{id:row.id});
  if(!sender&&row.status==="PENDING"&&(action==="intro-accept"||action==="intro-decline")){
    await tx.labProjectExchange.update({where:{id:row.id},data:{status:action==="intro-accept"?"OPEN":"DECLINED"}});
    return;
  }
  if(action!=="intro-note"||row.status!=="OPEN")throw unavailable();
  const body=typeof input.body==="string"?input.body.trim():"";
  if(!body||body.length>limits.characters||body.includes("\0"))throw new WorkshopError("Use 1–280 characters.");
  const last=await tx.labProjectNote.findFirst({where:{exchangeId},orderBy:{position:"desc"}});
  const position=(last?.position??0)+1;
  if(position>limits.turns||last?.fromFirst===first||input.position!==position)
    throw new WorkshopError("Check the latest turn before posting.",409);
  await tx.labProjectNote.create({data:{exchangeId,position,fromFirst:first,body}});
}
