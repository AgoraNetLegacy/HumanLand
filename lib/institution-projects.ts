import {isContractAction} from "./contract-actions";
import {changeContract} from "./contracts";
import {requireDecision} from "./decision-check";
import {deadline,disputeForecast,myForecast,recordForecast} from "./project-forecast";
import {introductions,collaborate} from "./project-collaboration";
import {stopIntroductions} from "./project-safety";
import {purgeExpiredCollaboration} from "./project-retention.mjs";
import {Prisma,type PrismaClient} from "@prisma/client";
import {activeAccount,blockedPeers} from "./community-access";
import {communityTransaction,CommunityUpdateRequired} from "./community-db";
import {hasProjectModels} from "./community-models.mjs";
import {lockWorkshop} from "./locking";
import {getLabSession,lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {PHASES,reopenLockedPhase} from "./phases";
import {responseDecisions,planFields} from "./project-fields";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Input=Record<string,unknown>;
const baseline={
  institution:true,authority:true,ruleChange:true,evidence:true,safeguards:true,
  experiment:true,metric:true,target:true,direction:true,reviewOn:true
} as const;
const content={
  ...baseline,version:true,sourceVersion:true,kind:true,observed:true,resultNote:true,changeNote:true
} as const;
const publicResponse={decision:true,reason:true,owner:true,nextReview:true,phase:true,publishedAt:true} as const;
const latestFinding={
  orderBy:{version:"desc"},take:1,select:{version:true,invalidatedAt:true,summary:true,dissent:true}
} as const;
const snapshot={isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead};

function checkClient(tx:Tx){
  if(!hasProjectModels(tx)||!tx.labInstitutionResponse||!tx.labResponseConsent)throw new CommunityUpdateRequired();
}

// Public reads do not depend on a session. Keep even the existence of a draft private.
export async function publishedProjects(db:PrismaClient,record?:string){
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    checkClient(tx);
    const where={publishedAt:{not:null},source:{workshop:{passkeyLabWorkshop:{isNot:null}}}};
    if(!record){
      const list=await tx.labProjectEdition.findMany({
        where,distinct:["workshopId"],orderBy:[{publishedAt:"desc"},{version:"desc"},{workshopId:"asc"}],
        select:{workshopId:true,institution:true,kind:true,version:true,reviewOn:true,source:{select:{workshop:{select:{title:true}}}}}
      });
      return {list,history:[]};
    }
    const history=await tx.labProjectEdition.findMany({
      where:{...where,workshopId:record},orderBy:{version:"desc"},
      select:{...content,publishedAt:true,source:{select:{summary:true,dissent:true,
        workshop:{select:{title:true,findings:latestFinding}}}}}
    });
    const responses=await tx.labInstitutionResponse.findMany({
      where:{publishedAt:{not:null},edition:{workshopId:record,publishedAt:{not:null},source:{workshop:{passkeyLabWorkshop:{isNot:null}}}}},
      select:{...publicResponse,edition:{select:{version:true}}}
    });
    const byVersion=new Map(responses.map(({edition,...response})=>[edition.version,response]));
    return {list:[],history:history.map(e=>({...e,response:byVersion.get(e.version)??null}))};
  },snapshot);
}

async function workshopFor(tx:Tx,id:string,memberId:string){
  return tx.workshop.findFirst({
    where:{id,passkeyLabWorkshop:{isNot:null},members:{some:{memberId}},findings:{some:{}}},
    select:{title:true,findings:latestFinding,members:{select:{role:true,memberId:true}}}
  });
}

function unanimous(members:{memberId:string}[],decisions:{memberId:string;decision:string}[]){
  const approved=new Set(decisions.filter(d=>d.decision==="APPROVE").map(d=>d.memberId));
  return members.length>0 && members.length===decisions.length && members.every(m=>approved.has(m.memberId));
}

async function editor(tx:Tx,workshopId:string,memberId:string,membershipId:string){
  const w=await workshopFor(tx,workshopId,memberId);
  if(!w)return null;
  const excluded=await blockedPeers(tx,membershipId);
  const [last,draft,volunteers]=await Promise.all([
    tx.labProjectEdition.findFirst({where:{workshopId,publishedAt:{not:null}},orderBy:{version:"desc"},select:content}),
    tx.labProjectEdition.findFirst({where:{workshopId,publishedAt:null},select:{...content,id:true,
      consents:{select:{memberId:true,decision:true}}}}),
    tx.labProjectVolunteer.findMany({where:{workshopId,membershipId:{notIn:excluded},
      membership:{revokedAt:null,memberId:{in:w.members.map(m=>m.memberId)}}},
      orderBy:{membership:{account:{handle:"asc"}}},
      select:{membershipId:true,introVersion:true,introKey:true,membership:{select:{account:{select:{handle:true}}}}}})
  ]);
  const response=last&&last.observed!==null?await tx.labInstitutionResponse.findFirst({
    where:{edition:{workshopId,version:last.version,publishedAt:{not:null}}},
    select:{...publicResponse,id:true,reopenedAt:true,consents:{select:{memberId:true,decision:true}}}
  }):null;
  return {
    workshopId,title:w.title,source:w.findings[0],last,
    response:response?reviewView(response,w.members,memberId):null,
    forecast:await myForecast(tx,membershipId,workshopId),
    forecastOpen:!!draft&&!last&&draft.kind==="PLAN"&&draft.sourceVersion===w.findings[0].version&&
      !w.findings[0].invalidatedAt&&deadline(draft.reviewOn)>=Date.now(),
    facilitator:w.members.some(m=>m.memberId===memberId&&m.role==="facilitator"),
    introductions:last&&!w.findings[0].invalidatedAt&&last.sourceVersion===w.findings[0].version
      ?await introductions(tx,workshopId,last.version,membershipId,volunteers):null,
    volunteers:volunteers.map(v=>v.membership.account.handle),
    draft:draft?reviewView(draft,w.members,memberId):null
  };
}

function reviewView<T extends {consents:{memberId:string;decision:string}[]}>(draft:T,members:{memberId:string}[],id:string){
  const {consents,...fields}=draft;
  return {...fields,approved:unanimous(members,consents),mine:consents.find(d=>d.memberId===id)?.decision};
}

export type ProjectEditor=NonNullable<Awaited<ReturnType<typeof editor>>>;
export async function projectWorkspace(db:PrismaClient,secret:unknown,workshopId?:string){
  passkeyLabConfig();
  if(!secret)return null;
  return communityTransaction(db,async tx=>{
    checkClient(tx);
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const member=await tx.passkeyLabMembership.findFirst({
      where:{account:{handle:session.handle},revokedAt:null},select:{id:true,memberId:true}
    });
    if(!member)return null;
    const {memberId}=member;
    const options=memberId&&!workshopId?await tx.workshop.findMany({
      where:{members:{some:{memberId}},passkeyLabWorkshop:{isNot:null},findings:{some:{}}},
      select:{id:true,title:true},orderBy:[{createdAt:"desc"},{id:"asc"}]
    }):[];
    return {handle:session.handle,options,current:memberId&&workshopId?await editor(tx,workshopId,memberId,member.id):null};
  },snapshot);
}

function field(input:Input,key:string,label:string){
  const value=input[key];
  if(typeof value!=="string"||!value.trim()||value.trim().length>600||value.includes("\0"))
    throw new WorkshopError(label+" requires 1–600 characters.");
  return value.trim();
}

function quantity(value:unknown){
  if(typeof value!=="string"||!/^[-]?(0|[1-9]\d{0,8})(\.\d{1,3})?$/.test(value))
    throw new WorkshopError("Use a number with up to nine whole digits and three decimal places.");
  return value;
}

function plan(input:Input){
  const {reviewOn,direction}=input;
  if(typeof reviewOn!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(reviewOn)||!Number.isFinite(Date.parse(reviewOn))||
    new Date(reviewOn).toISOString().slice(0,10)!==reviewOn)throw new WorkshopError("Choose a valid review date.");
  if(direction!=="MIN"&&direction!=="MAX")throw new WorkshopError("Choose a target direction.");
  const fields=Object.fromEntries(Object.entries(planFields).map(([k,label])=>[k,field(input,k,label)])) as Record<keyof typeof planFields,string>;
  return {...fields,reviewOn,direction,target:quantity(input.target)};
}

// Copy only the plan columns, even if the previous edition query grows later.
function copyPlan(last:ReturnType<typeof plan>){
  const {institution,authority,ruleChange,evidence,safeguards,experiment,metric,target,direction,reviewOn}=last;
  return {institution,authority,ruleChange,evidence,safeguards,experiment,metric,target,direction,reviewOn};
}

function stale():never{throw new WorkshopError("The finding or project changed. Reload and review the latest version.",409)}

export async function projectAction(db:PrismaClient,secret:unknown,input:Input){
  passkeyLabConfig();
  const {workshopId,action,kind}=input;
  if(typeof workshopId!=="string")throw new WorkshopError("Choose a workshop.");
  return communityTransaction(db,async tx=>{
    checkClient(tx);
    // Refuse unknown and out-of-scope IDs alike before taking the workshop lock.
    // Recheck the session, membership and source under the normal write locks below.
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE"||session.handle!==input.handle){
      throw new WorkshopError("Account changed or session expired. Sign in and reload.",403);
    }
    const access=await tx.workshopMember.findFirst({where:{workshopId,workshop:{passkeyLabWorkshop:{isNot:null}},
      member:{passkeyLabMembership:{is:{revokedAt:null,account:{handle:session.handle}}}}},select:{memberId:true}});
    if(!access)throw new WorkshopError("This project is unavailable.",403);
    await lockWorkshop(tx,workshopId);
    const member=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
    const memberId=member.memberId;
    const w=memberId&&await workshopFor(tx,workshopId,memberId);
    if(!w||!memberId)throw new WorkshopError("This project is unavailable.",403);
    await requireDecision(tx,secret,"project",workshopId,memberId,action,input);
    if(isContractAction(action)){
      return changeContract(tx,workshopId,memberId,w.members,w.findings[0],action,input);
    }
    const volunteer={workshopId,membershipId:member.id};
    if(action==="withdraw"){
      await stopIntroductions(tx,volunteer);
      await tx.labProjectVolunteer.deleteMany({where:volunteer});
      return;
    }
    const source=w.findings[0];
    const last=await tx.labProjectEdition.findFirst({where:{workshopId,publishedAt:{not:null}},
      orderBy:{version:"desc"},select:{...baseline,id:true,version:true,sourceVersion:true,observed:true}});
    if(typeof action==="string"&&action.startsWith("intro-")){
      if(!last||source.invalidatedAt||last.sourceVersion!==source.version||
        input.sourceVersion!==source.version||input.baseVersion!==last.version)stale();
      await purgeExpiredCollaboration(tx);
      return collaborate(tx,workshopId,last.version,member.id,w.members.map(m=>m.memberId),input);
    }
    const draft=await tx.labProjectEdition.findFirst({where:{workshopId,publishedAt:null},select:{
      id:true,sourceVersion:true,reviewOn:true,kind:true,consents:{select:{memberId:true,decision:true}}
    }});
    if(input.baseVersion!==(last?.version??0)||input.draftId!==(draft?.id??null)||input.sourceVersion!==source.version)stale();
    const facilitator=w.members.some(m=>m.memberId===memberId&&m.role==="facilitator");
    if(action==="discard"&&draft&&facilitator){
      await tx.labProjectEdition.delete({where:{id:draft.id}});
      return;
    }
    if(source.invalidatedAt)throw new WorkshopError("Wait for a revised finding.",409);
    if(typeof action==="string"&&action.startsWith("response-")){
      if(!last||last.observed===null||last.sourceVersion!==source.version)stale();
      return responseAction(tx,workshopId,memberId,w.members,facilitator,last,input);
    }
    if(action==="forecast"){
      if(last||!draft||draft.kind!=="PLAN"||draft.sourceVersion!==source.version)stale();
      if(typeof input.rule!=="string"||typeof input.confidence!=="number")throw new WorkshopError("Choose a rule and confidence.");
      return recordForecast(tx,member.id,draft.id,draft.reviewOn,{prediction:quantity(input.prediction),
        rule:input.rule,confidence:input.confidence,rationale:field(input,"rationale","Forecast rationale")});
    }
    if(action==="dispute-forecast"){
      return disputeForecast(tx,member.id,workshopId,field(input,"dispute","Dispute reason"));
    }
    if(action==="volunteer"&&last?.sourceVersion===source.version){
      await tx.labProjectVolunteer.upsert({where:{workshopId_membershipId:volunteer},create:volunteer,update:{}});
      return;
    }
    if(action==="prepare"&&facilitator){
      if(typeof kind!=="string"||(!last?kind!=="PLAN":kind!=="RESULT"&&kind!=="CORRECTION"))throw new WorkshopError("Choose a valid project step.");
      // Results must use the approved baseline. A revised source or target needs a visible correction.
      if(kind==="RESULT"&&(!last||last.sourceVersion!==source.version))stale();
      const proposal=kind==="RESULT"&&last?copyPlan(last):plan(input);
      const outcome=kind==="RESULT"||(kind==="CORRECTION"&&last?.observed!=null)
        ?{observed:quantity(input.observed),resultNote:field(input,"resultNote","Result explanation")}:{};
      if(draft)await tx.labProjectEdition.delete({where:{id:draft.id}});
      await tx.labProjectEdition.create({data:{
        ...proposal,...outcome,workshopId,version:(last?.version??0)+1,sourceVersion:source.version,kind,
        changeNote:kind==="CORRECTION"?field(input,"changeNote","Correction note"):null,
        consents:{create:w.members.map(({memberId})=>({memberId}))}
      }});
      return;
    }
    if(!draft||draft.sourceVersion!==source.version)stale();
    if(action==="approve"||action==="decline"){
      const updated=await tx.labProjectConsent.updateMany({where:{editionId:draft.id,memberId},
        data:{decision:action==="approve"?"APPROVE":"DECLINE"}});
      if(!updated.count)stale();
      return;
    }
    if(action==="publish"&&facilitator){
      await requireApprovals(tx,w.members,draft.consents);
      // A new published edition retires any unpublished response to its predecessor.
      if(last)await tx.labInstitutionResponse.deleteMany({where:{editionId:last.id,publishedAt:null}});
      if(last)await stopIntroductions(tx,{workshopId});
      await tx.labProjectEdition.update({where:{id:draft.id},data:{publishedAt:new Date()}});
      return;
    }
    throw new WorkshopError("That project action is unavailable.",403);
  });
}

type Reviewers={memberId:string}[];
async function requireApprovals(tx:Tx,members:Reviewers,consents:{memberId:string;decision:string}[]){
  if(!unanimous(members,consents))throw new WorkshopError("Every member must approve this version.",409);
  const ids=members.map(m=>m.memberId);
  const active=await tx.$queryRaw<{memberId:string}[]>`SELECT "memberId" FROM "PasskeyLabMembership"
    WHERE "memberId" IN (${Prisma.join(ids)}) AND "revokedAt" IS NULL FOR SHARE`;
  if(active.length!==ids.length)throw new WorkshopError("All reviewers must still have active memberships.",409);
}

function nextReview(value:unknown){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||
     new Date(value).toISOString().slice(0,10)!==value||value<=new Date().toISOString().slice(0,10))
    throw new WorkshopError("Choose a valid next review date after today (UTC).");
  return value;
}

// Same workshop lock, version checks and participant roster as the result.
async function responseAction(tx:Tx,workshopId:string,memberId:string,members:Reviewers,facilitator:boolean,
  edition:{id:string;version:number},input:Input){
  const {action,responseId}=input;
  const current=await tx.labInstitutionResponse.findUnique({where:{editionId:edition.id},
    include:{consents:{select:{memberId:true,decision:true}}}});
  if(responseId!==(current?.id??null))stale();
  if(current?.publishedAt){
    if(action!=="response-reopen"||!facilitator||!current.phase||current.reopenedAt||
      input.confirmPhase!==current.phase)stale();
    await reopenLockedPhase(tx,{workshopId,memberId,phase:current.phase,
      reason:"Institutional response to project version "+edition.version+" · "+responseDecisions[current.decision]+" · "+current.reason});
    await tx.labInstitutionResponse.update({where:{id:current.id},data:{reopenedAt:new Date()}});
    return;
  }
  if(action==="response-prepare"&&facilitator){
    const {decision,phase}=input;
    if(typeof decision!=="string"||!Object.hasOwn(responseDecisions,decision))
      throw new WorkshopError("Choose a response to the result.");
    if(typeof phase!=="string"||(phase!=="KEEP_CLOSED"&&!PHASES.some(p=>p===phase)))
      throw new WorkshopError("Choose whether to reopen a phase.");
    const owner=field(input,"owner","Follow-up owner");
    if(owner.length>120)throw new WorkshopError("Use up to 120 characters for the follow-up role.");
    const data={editionId:edition.id,decision,reason:field(input,"reason","Decision reason"),owner,
      nextReview:nextReview(input.nextReview),phase:phase==="KEEP_CLOSED"?null:phase};
    if(current)await tx.labInstitutionResponse.delete({where:{id:current.id}});
    await tx.labInstitutionResponse.create({data:{...data,consents:{create:members.map(({memberId})=>({memberId}))}}});
    return;
  }
  if(!current)stale();
  if(action==="response-discard"&&facilitator){
    await tx.labInstitutionResponse.delete({where:{id:current.id}});
    return;
  }
  if(action==="response-approve"||action==="response-decline"){
    const updated=await tx.labResponseConsent.updateMany({where:{responseId:current.id,memberId},
      data:{decision:action==="response-approve"?"APPROVE":"DECLINE"}});
    if(!updated.count)stale();
    return;
  }
  if(action==="response-publish"&&facilitator){
    nextReview(current.nextReview);
    await requireApprovals(tx,members,current.consents);
    await tx.labInstitutionResponse.update({where:{id:current.id},data:{publishedAt:new Date()}});
    return;
  }
  throw new WorkshopError("This response action is unavailable.",403);
}
