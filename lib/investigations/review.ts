import {Prisma,type PrismaClient} from "@prisma/client";
import {activeAccount,blockedPeers,lockPair} from "../community-access";
import {communityTransaction,CommunityUpdateRequired} from "../community-db";
import {getLabSession,lockLabSession,passkeyLabConfig,validateLabHandle} from "../passkey-lab";
import {WorkshopError} from "../workshop-error";
import {currentTarget,decisions} from "./review-targets";

type Input=Record<string,unknown>;
function field(value:unknown,name:string,max=160){
  if(typeof value!=="string" || !value.trim() || value.length>max || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(value))
    throw new WorkshopError("Check "+name+" (1–"+max+" characters).");
  return value.trim();
}
function parse(input:Input){
  const topic=field(input.topic,"issue"),kind=field(input.kind,"proposal type");
  const target=kind==="source"?"":field(input.target,"review target",1000);
  if(!currentTarget(topic,kind,target))throw new WorkshopError("Choose a current figure, connection or dependency question for this issue.",409);
  const source=field(input.source,"source URL",1500);
  let url:URL;
  try{url=new URL(source)}catch{throw new WorkshopError("Enter a complete HTTPS source URL.")}
  if(url.protocol!=="https:"||url.username||url.password||!url.hostname.includes(".")||/\s/.test(source))
    throw new WorkshopError("Use a public HTTPS source without credentials.");
  return {topic,kind,target,source:url.href,publisher:field(input.publisher,"publisher"),
    period:field(input.period,"period"),area:field(input.area,"geography"),
    description:field(input.description,"explanation",1500),limitation:field(input.limitation,"limitations",600)};
}
function denied():never{throw new WorkshopError("Review unavailable for this account.",403)}
function changed():never{throw new WorkshopError("This proposal changed. Reload before continuing.",409)}

export async function evidenceBoard(db:PrismaClient,secret:unknown){
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    if(!tx.labEvidenceProposal)throw new CommunityUpdateRequired();
    const me=await tx.passkeyLabMembership.findFirstOrThrow({where:{account:{handle:session.handle}}});
    const blocked=await blockedPeers(tx,me.id);
    const rows=await tx.labEvidenceProposal.findMany({where:{OR:[
      {authorId:me.id},{reviewerId:me.id,authorId:{notIn:blocked},author:{revokedAt:null},status:{not:"withdrawn"}}
    ]},include:{author:{select:{account:{select:{handle:true}}}},reviewer:{select:{revokedAt:true,account:{select:{handle:true}}}}},
    orderBy:{createdAt:"desc"}});
    return {handle:session.handle,cards:rows.map(({authorId,reviewerId,author,reviewer,...row})=>{
      const hidden=!!reviewerId&&(blocked.includes(reviewerId)||!!reviewer?.revokedAt);
      return {...row,author:author.account.handle,reviewer:hidden?null:reviewer?.account.handle,
        reason:hidden?null:row.reason,mine:me.id===authorId,current:currentTarget(row.topic,row.kind,row.target),
        createdAt:row.createdAt.toISOString(),sentAt:row.sentAt?.toISOString(),closedAt:row.closedAt?.toISOString()};
    })};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type EvidenceBoard=NonNullable<Awaited<ReturnType<typeof evidenceBoard>>>;

export async function evidenceAction(db:PrismaClient,secret:unknown,input:Input){
  passkeyLabConfig();
  if(!input||typeof input!=="object"||Array.isArray(input))throw new WorkshopError("Choose an action.");
  return communityTransaction(db,async tx=>{
    if(!tx.labEvidenceProposal)throw new CommunityUpdateRequired();
    const me=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
    if(input.action==="save"){
      const draft=parse(input);
      return tx.labEvidenceProposal.create({data:{...draft,authorId:me.id},select:{id:true}});
    }
    const id=field(input.id,"proposal");
    const row=await tx.labEvidenceProposal.findUnique({where:{id}});
    if(!row||(row.authorId!==me.id&&row.reviewerId!==me.id))denied();
    const mine=row.authorId===me.id;
    const write=async(data:Prisma.LabEvidenceProposalUncheckedUpdateManyInput)=>{
      const result=await tx.labEvidenceProposal.updateMany({where:{id,status:row.status},data});
      if(result.count!==1)changed();
      return {id};
    };
    if(input.action==="withdraw"&&mine){
      if(row.status!=="pending"&&row.status!=="draft")changed();
      return write({status:"withdrawn",closedAt:new Date()});
    }
    const send=input.action==="send";
    if(send?!mine:input.action!=="decide"||mine)denied();
    if(row.status!==(send?"draft":"pending"))changed();
    const reviewerId=send?(await tx.passkeyLabMembership.findFirst({
      where:{account:{handle:validateLabHandle(input.reviewer)},revokedAt:null}
    }))?.id:row.reviewerId;
    if(!reviewerId||reviewerId===row.authorId)throw new WorkshopError("Choose a different active demo member.",403);
    const ids=[row.authorId,reviewerId].sort();
    const active=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "PasskeyLabMembership"
      WHERE "id" IN (${Prisma.join(ids)}) AND "revokedAt" IS NULL ORDER BY "id" FOR SHARE`;
    if(active.length!==2)denied();
    const pair=await lockPair(tx,row.authorId,reviewerId);
    if(await tx.labMemberBlock.findFirst({where:{OR:pair}}))denied();
    if(!currentTarget(row.topic,row.kind,row.target))changed();
    if(send)return write({reviewerId,sentAt:new Date(),status:"pending"});
    const status=field(input.decision,"decision");
    if(!Object.hasOwn(decisions,status)||input.checked!==true)throw new WorkshopError("Check the source and select a decision.");
    return write({status,reason:field(input.reason,"review reasoning",1000),closedAt:new Date()});
  });
}
