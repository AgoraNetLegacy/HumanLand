import {Prisma,type PrismaClient} from "@prisma/client";
import {activeAccount,blockedPeers} from "./community-access";
import {communityTransaction,CommunityUpdateRequired} from "./community-db";
import {hasContributionModels} from "./community-models.mjs";
import {acknowledgementKinds,pathFor} from "./contribution-paths";
import {lockWorkshop} from "./locking";
import {getLabSession,lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {restrictedCase} from "./visibility";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
const moderation={select:{disposition:true,appealStatus:true}};

// Discovery is narrower than a workshop view. No special access for an author,
// reporter or reviewer, and no private initial turns, even one's own.
function shared(memberId:string,excluded:string[]):Prisma.ContributionWhereInput{
  return {
    workshop:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}},
    labModerationCases:{none:{OR:[
      {disposition:"RESTRICT",OR:[{appealStatus:null},{appealStatus:{not:"OVERTURNED"}}]},
      {disposition:"KEEP",appealStatus:"OVERTURNED"}
    ]}},
    author:{passkeyLabMembership:{is:{id:{notIn:excluded},revokedAt:null}}},
    OR:[{kind:"RESPONSE"},{kind:"PRIMARY",round:{state:"CLOSED"}}]
  };
}

async function project(tx:Tx,id:string,memberId:string){
  const excluded=await blockedPeers(tx,id);
  const rows=await tx.contribution.findMany({
    where:{...shared(memberId,excluded),AND:[{OR:[
      {sourceUrl:{not:null}},{claimType:{in:["ASSUMPTION","PROPOSAL","COUNTERARGUMENT","EVIDENCE","HYPOTHESIS"]}}
    ]}]},
    orderBy:[{createdAt:"desc"},{id:"asc"}],
    select:{id:true,memberId:true,body:true,claimType:true,sourceUrl:true,sourceRole:true,createdAt:true,
      workshop:{select:{id:true,title:true}},round:{select:{phase:true}},labModerationCases:moderation,
      revisions:{where:{kind:"CORRECTION"},orderBy:[{createdAt:"asc"},{id:"asc"}],select:{body:true}},
      acknowledgements:{
        where:{membership:{revokedAt:null,id:{notIn:excluded}},OR:[{membershipId:id},{contribution:{memberId}}]},
        select:{kind:true,correctionCount:true}}}
  });
  return rows.filter(c=>!c.labModerationCases.some(restrictedCase)).map(c=>{
    const own=c.memberId===memberId;
    const marks=c.acknowledgements.filter(a=>a.correctionCount===c.revisions.length);
    return {id:c.id,workshop:c.workshop,phase:c.round.phase,body:c.body,claimType:c.claimType,
      sourceUrl:c.sourceUrl,sourceRole:c.sourceRole,date:c.createdAt.toISOString(),
      corrections:c.revisions.map(r=>r.body),path:pathFor(c),own,
      feedback:acknowledgementKinds(c).map(kind=>({kind,marked:marks.some(m=>m.kind===kind)}))};
  });
}
export type Opportunity=Awaited<ReturnType<typeof project>>[number];

export async function contributionBoard(db:PrismaClient,secret:unknown){
  passkeyLabConfig();
  if(!secret)return null;
  return communityTransaction(db,async tx=>{
    if(!hasContributionModels(tx))throw new CommunityUpdateRequired();
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const member=await tx.passkeyLabMembership.findFirst({
      where:{account:{handle:session.handle},revokedAt:null},select:{id:true,memberId:true}
    });
    if(!member)return null;
    return {handle:session.handle,items:member.memberId?await project(tx,member.id,member.memberId):[]};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}

export async function acknowledge(db:PrismaClient,secret:unknown,input:Record<string,unknown>){
  passkeyLabConfig();
  const {workshopId,contributionId,kind,marked,correctionCount}=input;
  if(typeof workshopId!=="string"||!workshopId||workshopId.length>128||
     typeof contributionId!=="string"||!contributionId||contributionId.length>128||
     (kind!=="source"&&kind!=="objection")||typeof marked!=="boolean"||typeof correctionCount!=="number")
    throw new WorkshopError("Choose a source or objection on the current page.");
  return communityTransaction(db,async tx=>{
    if(!hasContributionModels(tx))throw new CommunityUpdateRequired();
    // Match workshop mutation lock order. Recheck the version under the same
    // lock used for corrections and moderation. No turn or ballot is touched.
    const unavailable=new WorkshopError("This contribution is unavailable. Refresh the page.",403);
    try{await lockWorkshop(tx,workshopId)}
    catch(error){if(error instanceof WorkshopError&&error.status===404)throw unavailable;throw error}
    const member=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
    if(!member.memberId)throw unavailable;
    const c=await tx.contribution.findFirst({
      where:{...shared(member.memberId,await blockedPeers(tx,member.id)),workshopId,id:contributionId,
        memberId:{not:member.memberId}},
      select:{claimType:true,sourceUrl:true,sourceRole:true,labModerationCases:moderation,
        _count:{select:{revisions:{where:{kind:"CORRECTION"}}}}}
    });
    if(!c||c.labModerationCases.some(restrictedCase)||!acknowledgementKinds(c).includes(kind))throw unavailable;
    if(c._count.revisions!==correctionCount)throw new WorkshopError("The author added a correction. Refresh before deciding.",409);
    const key={contributionId,membershipId:member.id,kind};
    if(!marked)await tx.labAcknowledgement.deleteMany({where:key});
    else await tx.labAcknowledgement.upsert({where:{contributionId_membershipId_kind:key},
      create:{...key,correctionCount},update:{correctionCount},select:{kind:true}});
  });
}
