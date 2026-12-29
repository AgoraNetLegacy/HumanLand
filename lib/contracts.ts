import {Prisma,type PrismaClient} from "@prisma/client";
import {getLabSession,passkeyLabConfig} from "./passkey-lab";
import {communityTransaction,CommunityUpdateRequired} from "./community-db";
import {hasContractModels} from "./community-models.mjs";
import {WorkshopError} from "./workshop-error";
import {promptTemplate} from "./investigations/categories";
import {fields,reasons,differences,parseTerms,type Term} from "./contract-terms";
import type {contractActions} from "./contract-actions";

type Tx=Prisma.TransactionClient;
type Event={memberId:string;action:string;field:string|null;reason:string|null};
type People={memberId:string;role:string}[];
const snapshot={isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead};
const sourceFields={version:true,summary:true,dissent:true,nextStep:true,invalidatedAt:true} as const;
const currentFinding={orderBy:{version:"desc"},take:1,select:sourceFields} as const;
const revisions={id:true,revision:true,roster:true,topic:true,terms:true,sourceVersion:true,
  withdrawnAt:true,edition:true,publishedAt:true,
  reviews:{orderBy:{sequence:"asc"},select:{memberId:true,action:true,field:true,reason:true}}
} as const;
function check(tx:Tx){
  if(!hasContractModels(tx))throw new CommunityUpdateRequired();
}
function termsOf(raw:unknown){
  const terms=parseTerms(raw);
  if(!terms)throw new WorkshopError("Check every term and the review date. Use up to 120 characters for the title and 600 for each answer.");
  return terms;
}
function rosterOf(members:People){return members.map(m=>m.memberId).sort()}
function matches(ids:string[],members:People){
  const current=rosterOf(members);
  return ids.length>=2&&ids.length===current.length&&ids.every((id,i)=>id===current[i]);
}
function votes(roster:string[],events:Event[],memberId:string){
  const latest=new Map(events.map(e=>[e.memberId,e]));
  const responses=roster.map(id=>latest.get(id));
  const requests=responses.flatMap(e=>e?.action==="contract-request"?[
    {field:fields[e.field as Term],reason:reasons[e.reason as keyof typeof reasons]}
  ]:[]);
  const consented=responses.filter(e=>e?.action==="contract-consent").length;
  const mine=latest.get(memberId);
  return {requests,consented,total:roster.length,unanimous:roster.length>=2&&consented===roster.length,
    mine:mine?.action==="contract-consent"?"consent":mine?.action==="contract-request"?"request":"pending"};
}

// Anonymous projections deliberately omit roster, internal sequence, draft IDs,
// authors and review events, even when a newer draft exists for this workshop.
export async function publicContracts(db:PrismaClient,workshopId?:string){
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    check(tx);
    const rows=await tx.labContractRevision.findMany({
      where:{workshopId,edition:{not:null},publishedAt:{not:null},withdrawnAt:null,
        source:{workshop:{passkeyLabWorkshop:{isNot:null}}}},
      ...(workshopId?{}:{distinct:["workshopId" as const]}),
      orderBy:workshopId?[{edition:"desc"}]:[{publishedAt:"desc"},{edition:"desc"},{workshopId:"asc"}],
      select:{workshopId:true,edition:true,topic:true,terms:true,sourceVersion:true,publishedAt:true,
        source:{select:{...sourceFields,workshop:{select:{title:true,findings:{orderBy:{version:"desc"},take:1,
          select:{version:true,invalidatedAt:true}}}}}}}
    });
    return rows.map(({source,terms,...record})=>{
      const {workshop,...finding}=source;
      const current=workshop.findings[0];
      return {...record,terms:termsOf(terms),finding,workshopTitle:workshop.title,
        historical:!!finding.invalidatedAt||!!current?.invalidatedAt||current?.version!==finding.version};
    });
  },snapshot);
}

export async function contractWorkspace(db:PrismaClient,secret:unknown,workshopId?:string){
  passkeyLabConfig();
  if(!secret)return null;
  return communityTransaction(db,async tx=>{
    check(tx);
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const {handle}=session;
    const account=await tx.passkeyLabMembership.findFirst({where:{account:{handle},revokedAt:null},select:{memberId:true}});
    const memberId=account?.memberId;
    if(!memberId)return {handle,options:[],current:null};
    const where={members:{some:{memberId}},passkeyLabWorkshop:{isNot:null},findings:{some:{}}};
    if(!workshopId){
      const options=await tx.workshop.findMany({where,select:{id:true,title:true},orderBy:{id:"asc"}});
      return {handle,options,current:null};
    }
    const workshop=await tx.workshop.findFirst({where:{...where,id:workshopId},select:{
      title:true,findings:currentFinding,members:{select:{memberId:true,role:true}}
    }});
    if(!workshop)return null;
    const [last,prior]=await Promise.all([
      tx.labContractRevision.findFirst({where:{workshopId},orderBy:{revision:"desc"},select:revisions}),
      tx.labContractRevision.findFirst({where:{workshopId,edition:{not:null}},orderBy:{edition:"desc"},
        select:{edition:true,sourceVersion:true,topic:true,terms:true}})
    ]);
    // A participant added later cannot inspect an earlier private draft.
    if(last&&!last.publishedAt&&!last.roster.includes(memberId))return null;
    const latest=last&&{
      id:last.id,revision:last.revision,topic:last.topic,terms:termsOf(last.terms),sourceVersion:last.sourceVersion,
      state:last.publishedAt?"published":last.withdrawnAt?"withdrawn":"review",
      sequence:last.reviews.length,sameRoster:matches(last.roster,workshop.members),
      ...votes(last.roster,last.reviews,memberId)
    };
    const previous=latest&&latest.revision>1?await tx.labContractRevision.findFirst({
      where:{workshopId,revision:latest.revision-1,roster:{has:memberId}},
      select:{terms:true,topic:true,sourceVersion:true,roster:true,reviews:revisions.reviews}
    }):null;
    return {handle,options:[],current:{workshopId,title:workshop.title,source:workshop.findings[0],
      facilitator:workshop.members.some(m=>m.memberId===memberId&&m.role==="facilitator"),
      count:workshop.members.length,latest,
      previous:previous&&{topic:previous.topic,sourceVersion:previous.sourceVersion,terms:termsOf(previous.terms),
        requests:votes(previous.roster,previous.reviews,memberId).requests},
      published:prior&&{...prior,terms:termsOf(prior.terms)}
    }};
  },snapshot);
}
export type ContractWorkspace=NonNullable<NonNullable<Awaited<ReturnType<typeof contractWorkspace>>>["current"]>;

function stale():never{throw new WorkshopError("The finding, proposal or review changed. Reload and check the latest text.",409)}
function denied():never{throw new WorkshopError("This action is unavailable for your workshop role.",403)}
async function activeRoster(tx:Tx,ids:string[]){
  if(ids.length<2)throw new WorkshopError("A workshop needs at least two members to review a proposal.",409);
  const rows=await tx.$queryRaw<{memberId:string}[]>`SELECT "memberId" FROM "PasskeyLabMembership"
    WHERE "memberId" IN (${Prisma.join(ids)}) AND "revokedAt" IS NULL FOR SHARE`;
  if(rows.length!==ids.length)throw new WorkshopError("All workshop memberships must still be active.",409);
}

// Called ONLY from projectAction after the account, workshop and session
// locks, exact-payload decision proof and participant checks in that transaction.
export async function changeContract(tx:Tx,workshopId:string,memberId:string,members:People,
  source:{version:number;invalidatedAt:Date|null},action:typeof contractActions[number],input:Record<string,unknown>){
  check(tx);
  const last=await tx.labContractRevision.findFirst({where:{workshopId},orderBy:{revision:"desc"},select:revisions});
  const state=!last?"empty":last.publishedAt?"published":last.withdrawnAt?"withdrawn":"review";
  if(input.sourceVersion!==source.version||input.revisionId!==(last?.id??null)||
    input.sequence!==(last?.reviews.length??0)||input.state!==state)stale();
  const facilitator=members.some(m=>m.memberId===memberId&&m.role==="facilitator");
  const ids=rosterOf(members);
  const today=new Date().toISOString().slice(0,10);
  if(action==="contract-propose"){
    if(!facilitator)denied();
    if(source.invalidatedAt||last&&!last.roster.includes(memberId))stale();
    const terms=termsOf(input.terms);
    const prompt=promptTemplate(input.topic);
    if(!prompt||terms.reviewOn<=today)throw new WorkshopError("Choose a World Challenge and a future reconsideration date (UTC).");
    if(last){
      if(last.topic!==prompt.prompt&&await tx.labContractRevision.findFirst({
        where:{workshopId,edition:{not:null}},select:{edition:true}
      }))throw new WorkshopError("Keep the same challenge as the public edition.");
      if(state!=="withdrawn"&&last.topic===prompt.prompt&&source.version===last.sourceVersion&&matches(last.roster,members)&&
        !differences(termsOf(last.terms),terms).some(k=>k!=="change"))
        throw new WorkshopError("Revise a term before requesting a new review.");
    }
    await activeRoster(tx,ids);
    await tx.labContractRevision.create({data:{workshopId,sourceVersion:source.version,topic:prompt.prompt,
      terms,revision:(last?.revision??0)+1,roster:ids}});
    return;
  }
  if(!last||state!=="review"||!last.roster.includes(memberId))stale();
  if(action==="contract-withdraw"){
    if(!facilitator)denied();
    await tx.labContractRevision.update({where:{id:last.id},data:{withdrawnAt:new Date()}});
    return;
  }
  const result=votes(last.roster,last.reviews,memberId);
  if(action==="contract-retract"){
    if(result.mine==="pending")stale();
  }else{
    if(source.invalidatedAt||last.sourceVersion!==source.version||!matches(last.roster,members))stale();
    if(termsOf(last.terms).reviewOn<=today)throw new WorkshopError("The review date passed. Revise the proposal.",409);
    if(action==="contract-publish"){
      if(!facilitator)denied();
      if(!result.unanimous)throw new WorkshopError("Every member must consent to sharing this revision.",409);
      await activeRoster(tx,ids);
      const prior=await tx.labContractRevision.findFirst({where:{workshopId,edition:{not:null}},
        orderBy:{edition:"desc"},select:{edition:true}});
      await tx.labContractRevision.update({where:{id:last.id},data:{publishedAt:new Date(),edition:(prior?.edition??0)+1}});
      return;
    }
    if(action==="contract-consent"&&result.mine==="consent")stale();
    if(action==="contract-request"&&(typeof input.field!=="string"||!Object.hasOwn(fields,input.field)||
      typeof input.reason!=="string"||!Object.hasOwn(reasons,input.reason)))throw new WorkshopError("Choose a term and a reason.");
  }
  await tx.labContractReview.create({data:{revisionId:last.id,sequence:last.reviews.length+1,memberId,action,
    field:action==="contract-request"?String(input.field):null,reason:action==="contract-request"?String(input.reason):null}});
}
