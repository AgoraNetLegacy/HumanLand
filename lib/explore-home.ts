import {randomUUID} from "node:crypto";
import type {Prisma,PrismaClient} from "@prisma/client";
import {activeAccount} from "./community-access";
import {communityTransaction,CommunityUpdateRequired} from "./community-db";
import {hasExploreModel,hasIssueModels} from "./community-models.mjs";
import {defaults,initialPreferences,validFilters,type Preferences} from "./explore";
import {publishedLibrary} from "./issues/archive";
import {findIssue} from "./issues/library";
import {lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
const privateFields={topics:true,region:true,newest:true,revision:true,pinnedIssue:true,pinnedVersion:true};

export async function exploreHome(tx:Tx,id:string){
  if(!hasExploreModel(tx)||!hasIssueModels(tx))throw new CommunityUpdateRequired();
  const preferences=await tx.labExplorePreference.findUnique({where:{membershipId:id},select:privateFields});
  // Keep the proposal text, digest, decision details and other people's
  // identifiers out of Explore, even for a member assigned to the review.
  const pending=await tx.labIssueReview.findMany({
    where:{publishedAt:null,OR:[{authorId:id},{reviewerId:id},{publisherId:id}],
      author:{revokedAt:null},reviewer:{revokedAt:null},publisher:{revokedAt:null}},
    select:{issueId:true,version:true,authorId:true,reviewerId:true,publisherId:true}
  });
  const ids=[...new Set(pending.flatMap(p=>[p.authorId,p.reviewerId,p.publisherId]))];
  const blocks=ids.length?await tx.labMemberBlock.findMany({
    where:{blockerId:{in:ids},blockedId:{in:ids}},select:{blockerId:true,blockedId:true}
  }):[];
  const superseded=pending.length?await tx.labIssueEdition.findMany({
    where:{OR:pending.map(p=>({issueId:p.issueId,version:p.version}))},select:{issueId:true,version:true}
  }):[];
  const reviewIds=new Set<string>();
  for(const p of pending){
    const team=[p.authorId,p.reviewerId,p.publisherId];
    if(superseded.some(e=>e.issueId===p.issueId&&e.version===p.version))continue;
    if(!findIssue(p.issueId)||blocks.some(b=>team.includes(b.blockerId)&&team.includes(b.blockedId)))continue;
    reviewIds.add(p.issueId);
  }
  return {preferences:preferences??initialPreferences,reviewIds:[...reviewIds].sort()};
}

export async function updateExplore(db:PrismaClient,secret:unknown,raw:Record<string,unknown>):Promise<Preferences>{
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    if(!hasExploreModel(tx))throw new CommunityUpdateRequired();
    const accountId=await lockLabSession(tx,secret);
    const member=await activeAccount(tx,accountId,raw.handle);
    const where={membershipId:member.id};
    const existing=await tx.labExplorePreference.findUnique({where,select:privateFields});
    if((existing?.revision??null)!==raw.revision)
      throw new WorkshopError("Explore changed in another tab. Reload before saving.",409);
    const data={...(existing??initialPreferences),revision:randomUUID()};
    switch(raw.action){
      case "filters":
        if(!validFilters(raw.filters))throw new WorkshopError("Choose listed topics and a fictional region.");
        Object.assign(data,raw.filters);
        break;
      case "clear":
        Object.assign(data,defaults);
        break;
      case "pin":{
        const known=findIssue(raw.issueId);
        if(!known||!Number.isSafeInteger(raw.version))throw new WorkshopError("Choose a published edition.");
        const [issue]=await publishedLibrary(tx,known.id);
        const edition=issue.editions.find(e=>e.version===raw.version);
        if(!edition)throw new WorkshopError("Choose a published edition.");
        data.pinnedIssue=known.id;
        data.pinnedVersion=edition.version;
        break;
      }
      case "unpin":
        data.pinnedIssue=null;
        data.pinnedVersion=null;
        break;
      default:throw new WorkshopError("Choose a valid Explore action.");
    }
    // Retain a fresh revision even on a clear so a stale tab cannot restore it.
    return tx.labExplorePreference.upsert({where,create:{...where,...data},update:data,select:privateFields});
  });
}
