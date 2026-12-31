import {endorsementNoticeKey,supportVersion} from "./endorsement-version";
import {decisionCheck,requireDecision} from "./decision-check";
import {assuranceEnabled,recordTurn,turnProvider,voteProvider} from "./participation-assurance";
import {ensureMember} from "./community-access";
import { publicFinding } from "./public-finding";
import { hasProtectedTurns } from "./round-window";
import { parsePollOptions } from "./poll-options";
import { CheckpointFailure,CheckpointCooldown } from "./observe-lab";
import { completePresence, checkpointState, configuredCheckpointProvider, grantCheckpoint, issueCheckpoint, newCheckpointSeed, pendingCheckpoint, providerOrNull, requireCheckpoint, verifyPuzzle, verifyTurnstile, type CheckpointKind, type CheckpointScope } from "./participation-checkpoints";
import {presenceSession,verifyPresence} from "./passkey-presence";
import { createHash,randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { lockLabSession,passkeyLabConfig } from "./passkey-lab";
import { lockWorkshop } from "./locking";
import { readableContributions, canSeeContribution, restrictedCase, moderationPermissions } from "./visibility";
import { advanceRound,passRound,reviseContribution,submitContribution,validateFrame,WorkshopError } from "./workshop";
import { addChallenge,approveReview,decidePublication,finishChallengeDemo,preparePublication,proposeReview,publishFinding,reopenPhase,resolveChallenge,reviseReview } from "./phases";

// All account-backed workshops are local fictional experiments, never a real admission system.
async function actor(tx:Prisma.TransactionClient,secret:unknown){return ensureMember(tx,await lockLabSession(tx,secret))}
async function requireLabWorkshop(tx:Prisma.TransactionClient,id:string){
 requireWorkshopClient();
 const policy=await tx.passkeyLabWorkshop.findUnique({where:{workshopId:id}});
 if(!policy)throw new WorkshopError("Lab workshop not found.",404);
 const provider=providerOrNull(policy.checkpointProvider);
 if(provider && (!policy.checkpointSeed || !/^[a-f0-9]{64}$/.test(policy.checkpointSeed)))
  throw new WorkshopError("Checkpoint policy is unavailable.",503);
 return policy;
}
function requireWorkshopClient(){
 const fields=Prisma.PasskeyLabWorkshopScalarFieldEnum;
 if(!fields?.checkpointProvider || !fields.checkpointSeed || !Prisma.LabPollScalarFieldEnum?.extendedAt || !Prisma.RoundScalarFieldEnum?.accessExtendedAt || !Prisma.FindingScalarFieldEnum?.reviewAt)
  throw new WorkshopError("Workshop checks need a refreshed database client. Restart the server with npm run demo.",503);
}
export async function listAccountWorkshops(db:PrismaClient,secret:unknown){
 passkeyLabConfig();
 requireWorkshopClient();
 return db.$transaction(async tx=>{
  const memberId=await actor(tx,secret);
  const now=new Date();
  const workshops=await tx.workshop.findMany({where:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}},select:{
   id:true,title:true,members:{where:{memberId},select:{role:true}},
   rounds:{where:{state:"OPEN"},select:{id:true,accessExtendedAt:true,phase:true,kind:true,closesAt:true,turns:{where:{memberId},select:{id:true}}}},
   reviews:{where:{status:"PENDING"},select:{phase:true,proposerId:true,challengeUntil:true,challenges:{where:{status:"OPEN"},select:{id:true}}}},
   publicationDrafts:{where:{status:"PENDING"},select:{authorId:true,consents:{select:{memberId:true,decision:true}}}},
   findings:{take:1,orderBy:{version:"desc"},select:{version:true,invalidatedAt:true,reviewAt:true}},
   labModerationCases:{
    where:{OR:[{status:"OPEN"},{appealStatus:"PENDING"},{status:"RESOLVED",appealStatus:null,OR:[{authorId:memberId},{reporterId:memberId}]}]},
    select:{id:true,status:true,authorId:true,reporterId:true,reviewerId:true,disposition:true,appealStatus:true},
    orderBy:[{createdAt:"asc"},{id:"asc"}]
   },
   labPolls:{where:{closedAt:null,closesAt:{gt:now}},select:{
    id:true,closesAt:true,extensionRequested:true,extendedAt:true,
    voters:{where:{memberId,votedAt:null},select:{pollId:true}}
   }}
  },orderBy:{createdAt:"desc"}});
  return workshops.map(({id,title,rounds,members,reviews,publicationDrafts,findings,labPolls,labModerationCases})=>{
   const round=rounds[0],facilitator=members[0]?.role==="facilitator",review=reviews[0],draft=publicationDrafts[0];
   const turn=!round?"review":round.closesAt<=now?"expired":round.turns.length?"used":"available";
   const reminders:{kind:string;label:string;dueAt:string|null;target?:string}[]=[];
   // One link per task type, oldest available first. Avoid exposing the
   // reporter, contribution text or cited rule in the workshop directory.
   const tasks=labModerationCases.map(c=>({id:c.id,...moderationPermissions(c,memberId)}));
   for(const [permission,kind,label] of [
    ["canAppeal","appeal","You can appeal a moderation decision"],
    ["canDecideAppeal","appeal-review","Review a pending appeal"],
    ["canReview","report-review","Review an open report"]
   ] as const){
    const task=tasks.find(t=>t[permission]);
    if(task)reminders.push({kind,label,dueAt:null,target:"moderation-"+task.id});
   }
   if(round&&turn==="available")reminders.push({kind:"turn",label:round.phase+" — "+(round.kind==="PRIMARY"?"initial turn":"response turn")+(round.accessExtendedAt?" · deadline extended":""),dueAt:round.closesAt.toISOString(),...(round.accessExtendedAt?{target:"time-"+round.id}:{})});
   if(round&&turn==="expired"&&facilitator)reminders.push({kind:"extension",label:"Consider extending the expired round",dueAt:null});
   if(review){
    if(facilitator&&review.challenges.length)reminders.push({kind:"objections",label:"Address open objections",dueAt:null});
    if(review.proposerId!==memberId&&!review.challenges.length&&review.challengeUntil<=now)reminders.push({kind:"review",label:"Review the proposed phase finding",dueAt:null});
    if(review.challengeUntil>now)reminders.push({kind:"challenge",label:"Review evidence and raise objections if needed",dueAt:review.challengeUntil.toISOString()});
   }
   if(draft){
    if(draft.consents.some(c=>c.memberId===memberId&&c.decision==="PENDING"))reminders.push({kind:"consent",label:"Review the proposed public record",dueAt:null});
    if(facilitator&&draft.authorId===memberId&&draft.consents.every(c=>c.decision==="CONSENTED"))reminders.push({kind:"publish",label:"The consented record is ready to publish",dueAt:null});
   }
   const latest=findings[0];
   if(latest?.reviewAt && !latest.invalidatedAt && latest.reviewAt<=now){
    reminders.push({kind:"follow-up",label:"Follow-up due for finding "+latest.version,dueAt:latest.reviewAt.toISOString(),target:"finding-"+latest.version});
   }
   const pendingVote=labPolls.find(p=>p.voters.length);
   if(pendingVote)reminders.push({kind:"poll",target:"poll-"+pendingVote.id,label:pendingVote.extendedAt?"Voting extended for everyone — your vote is still available":"One demo poll is open for your vote",dueAt:pendingVote.closesAt.toISOString()});
   const requested=labPolls.find(p=>p.extensionRequested&&!p.extendedAt);
   if(facilitator&&requested)reminders.push({kind:"poll-extension",target:"poll-"+requested.id,label:"Review a request for extra voting time",dueAt:requested.closesAt.toISOString()});
   return {id,title,turn,reminders};
  });
 });
}
export async function createAccountWorkshop(db:PrismaClient,secret:unknown,input:Parameters<typeof validateFrame>[0]&{participationChecks?:boolean;expectedHandle?:string}){
 passkeyLabConfig();const frame=validateFrame(input);
 requireWorkshopClient();
 return db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,secret);
  if(input.expectedHandle!==undefined){
   const account=await tx.passkeyLabAccount.findUnique({where:{id:accountId},select:{handle:true}});
   if(input.expectedHandle!==account?.handle)throw new WorkshopError("Account changed. Reload before creating a workshop.",409);
  }
  const memberId=await ensureMember(tx,accountId);
  const provider=assuranceEnabled()?"PASSKEY":input.participationChecks?configuredCheckpointProvider():null;
  const create=provider?{checkpointProvider:provider,checkpointSeed:newCheckpointSeed()}:{};
  return tx.workshop.create({data:{...frame,passkeyLabWorkshop:{create},members:{create:{memberId,role:"facilitator"}},frames:{create:{solving:frame.solving,needToKnow:frame.needToKnow,success:frame.success}},rounds:{create:{phase:"Define the problem",cycleKey:randomUUID(),kind:"PRIMARY",closesAt:new Date(Date.now()+7*86400000)}}},select:{id:true}});
 });
}
async function identify(db:PrismaClient,secret:unknown){return db.$transaction(tx=>actor(tx,secret))}
export async function submitAccountWorkshopContribution(db:PrismaClient,secret:unknown,input:{workshopId:string;roundId:string;body:string;sourceUrl?:string|null;assistance?:unknown;claimType?:unknown;sourceRole?:unknown;replyToId?:string|null;requestId:string}){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return submitContribution(db,{...input,memberId},async tx=>{const policy=await requireLabWorkshop(tx,input.workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403);
  // Only fresh substantive turns require the selected check. An already-spent turn
  // is handled by the underlying idempotency/one-use rules, even after receipt expiry.
  const round=await tx.round.findFirst({where:{id:input.roundId,workshopId:input.workshopId,state:"OPEN",closesAt:{gt:new Date()}}});
  if(round&&await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId:input.workshopId,memberId}}})&&!await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId,kind:round.kind}}})){
   const scope:CheckpointScope={workshopId:input.workshopId,memberId,kind:"ROUND",scopeId:round.id};
   const provider=await turnProvider(tx,policy,memberId,round.id,secret);
   await requireCheckpoint(tx,scope,provider,secret);
   await recordTurn(tx,scope,secret,provider);
  }
  if(input.replyToId&&(await tx.labModerationCase.findMany({where:{contributionId:input.replyToId},select:{disposition:true,appealStatus:true}})).some(restrictedCase))throw new WorkshopError("This contribution is restricted and cannot receive a response.",409)});
}
export async function advanceAccountWorkshop(db:PrismaClient,secret:unknown,workshopId:string,roundId:string){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return advanceRound(db,workshopId,memberId,roundId,async tx=>{await requireLabWorkshop(tx,workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403)});
}
// No fresh check is required to obtain time to complete one. The caller
// can supply neither a duration nor a reason, and never spends a turn.
export async function useRoundAccessWindow(db:PrismaClient,secret:unknown,workshopId:string,roundId:string){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);
  await requireLabWorkshop(tx,workshopId);
  const memberId=await actor(tx,secret);
  if(!await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}}))
   throw new WorkshopError("Join this workshop first.",403);
  const round=await tx.round.findFirst({
   where:{id:roundId,workshopId,state:"OPEN"},
   select:{kind:true,closesAt:true,accessExtendedAt:true,_count:{select:{extensions:true}}}
  });
  if(!round)throw new WorkshopError("This round is no longer open.",409);
  const spent=await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId,memberId,kind:round.kind}}});
  if(spent)throw new WorkshopError("Only a participant with an unused turn can add time.",403);
  const now=new Date();
  if(round.closesAt<=now)throw new WorkshopError("The deadline passed. Ask the facilitator to extend this round.",409);
  if(round.accessExtendedAt)return {closesAt:round.closesAt,replayed:true};
  if(round._count.extensions)throw new WorkshopError("The facilitator has already extended this round.",409);
  const closesAt=new Date(round.closesAt.getTime()+86400000);
  await tx.round.update({where:{id:roundId},data:{closesAt,accessOriginalDeadline:round.closesAt,accessExtendedAt:now}});
  return {closesAt,replayed:false};
 });
}
export async function extendAccountWorkshopRound(db:PrismaClient,secret:unknown,workshopId:string,roundId:string,reason:unknown){
 passkeyLabConfig();
 if(typeof reason!=="string"||!reason.trim()||reason.trim().length>500)throw new WorkshopError("Give a reason of up to 500 characters.");
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);await requireLabWorkshop(tx,workshopId);
  const memberId=await actor(tx,secret);
  const member=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(member?.role!=="facilitator")throw new WorkshopError("Only the facilitator can extend a round.",403);
  const round=await tx.round.findFirst({where:{id:roundId,workshopId,state:"OPEN"}});
  if(!round)throw new WorkshopError("This round is no longer open.",409);
  const now=new Date();if(round.closesAt>now)throw new WorkshopError("Only an expired round can be extended.",409);
  const closesAt=new Date(now.getTime()+7*86400000);
  await tx.roundExtension.create({data:{roundId,memberId,reason:reason.trim(),previousClosesAt:round.closesAt,closesAt}});
  await tx.round.update({where:{id:roundId},data:{closesAt}});
  return {closesAt};
 });
}
export async function passAccountWorkshopRound(db:PrismaClient,secret:unknown,input:{workshopId:string;roundId:string;requestId:string}){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return passRound(db,{...input,memberId},async tx=>{await requireLabWorkshop(tx,input.workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403)});
}
export async function reviseAccountWorkshopContribution(db:PrismaClient,secret:unknown,input:{workshopId:string;contributionId:string;body:string;assistance?:unknown}){
 passkeyLabConfig();const memberId=await identify(db,secret);
 return reviseContribution(db,{...input,memberId},async tx=>{await requireLabWorkshop(tx,input.workshopId);if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403)});
}
export async function accountWorkshopPhaseAction(db:PrismaClient,secret:unknown,workshopId:string,action:string,input:Record<string,unknown>){
 passkeyLabConfig();const memberId=await identify(db,secret);
 const guard=async(tx:Prisma.TransactionClient,actualWorkshopId:string)=>{
  if(actualWorkshopId!==workshopId)throw new WorkshopError("Lab workshop not found.",404);
  await requireLabWorkshop(tx,actualWorkshopId);
  if(await actor(tx,secret)!==memberId)throw new WorkshopError("Lab session changed.",403);
  await requireDecision(tx,secret,"workshop",workshopId,memberId,action,input);
 };
 const id=(key:string)=>{const value=input[key];if(typeof value!=="string" || !value)throw new WorkshopError(key+" is required.");return value};
 switch(action){
  case "propose":return proposeReview(db,{workshopId,memberId,roundId:id("roundId"),summary:input.summary,dissent:input.dissent,evidenceIds:input.evidenceIds},guard);
  case "revise":return reviseReview(db,{reviewId:id("reviewId"),memberId,summary:input.summary,dissent:input.dissent,evidenceIds:input.evidenceIds},guard);
  case "challenge":return addChallenge(db,{reviewId:id("reviewId"),memberId,body:input.body},guard);
  case "resolve":return resolveChallenge(db,{challengeId:id("challengeId"),memberId,resolution:input.resolution,preserve:input.preserve===true},guard);
  case "finish-demo":return finishChallengeDemo(db,{reviewId:id("reviewId"),memberId},guard);
  case "approve":return approveReview(db,{reviewId:id("reviewId"),memberId},guard);
  case "reopen":return reopenPhase(db,{workshopId,memberId,phase:input.phase,reason:input.reason},guard);
  case "prepare":return preparePublication(db,{workshopId,memberId,summary:input.summary,dissent:input.dissent,nextStep:input.nextStep,
   expectedDraftId:input.expectedDraftId,baseVersion:input.baseVersion,changeKind:input.changeKind,changeNote:input.changeNote},guard);
  case "consent":if(typeof input.agree!=="boolean")throw new WorkshopError("Choose whether you consent.");return decidePublication(db,{draftId:id("draftId"),memberId,agree:input.agree},guard);
  case "publish":return publishFinding(db,{draftId:id("draftId"),memberId},guard);
  default:throw new WorkshopError("Unknown account workshop action.");
 }
}
/** Optional fictional poll: frozen lab membership, not a secret ballot or proof of humanity. */
export async function accountWorkshopPollAction(db:PrismaClient,secret:unknown,workshopId:string,action:string,input:Record<string,unknown>){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);const policy=await requireLabWorkshop(tx,workshopId);const memberId=await actor(tx,secret);
  const membership=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(!membership)throw new WorkshopError("Join this workshop first.",403);
  await requireDecision(tx,secret,"workshop",workshopId,memberId,action,input);
  if(action==="poll-create"){
   if(membership.role!=="facilitator")throw new WorkshopError("Only the facilitator can create a poll.",403);
   if(typeof input.question!=="string"||!input.question.trim()||input.question.length>400)throw new WorkshopError("Add a poll question of up to 400 characters.");
   const parsed=parsePollOptions(input.options);
   if("error" in parsed)throw new WorkshopError(parsed.error);
   const {options}=parsed;
   if(await tx.labPoll.count({where:{workshopId,closedAt:null,closesAt:{gt:new Date()}}}))throw new WorkshopError("Close the current poll before opening another.",409);
   const members=await tx.workshopMember.findMany({where:{workshopId},select:{memberId:true}});
   // Only isolated legacy fixtures honor a facilitator choice of checkpoint.
   const presence=!assuranceEnabled()&&input.passkeyPresence===true;
   if(presence&&(policy.checkpointProvider!=="OFF"||configuredCheckpointProvider()!=="PUZZLE"))
    throw new WorkshopError("This workshop already has a checkpoint policy.",409);
   const checkpointProvider=(assuranceEnabled()||presence)?"PASSKEY":input.major===true?(providerOrNull(policy.checkpointProvider)||configuredCheckpointProvider()):"OFF";
   return tx.labPoll.create({data:{workshopId,checkpointProvider,question:input.question.trim(),options,closesAt:new Date(Date.now()+24*3600000),voters:{create:members.map(m=>({memberId:m.memberId}))}},select:{id:true}});
  }
  if(typeof input.pollId!=="string")throw new WorkshopError("Poll is required.");
  const poll=await tx.labPoll.findUnique({where:{id:input.pollId}});
  if(!poll||poll.workshopId!==workshopId)throw new WorkshopError("Poll not found.",404);
  if(action==="poll-request-time" || action==="poll-extend"){
   if(!providerOrNull(poll.checkpointProvider))throw new WorkshopError("Extra time is available only for major polls.",409);
   if(poll.extendedAt)throw new WorkshopError("This poll has already been extended.",409);
   if(action==="poll-request-time"){
    const voter=await tx.labPollVoter.findUnique({where:{pollId_memberId:{pollId:poll.id,memberId}},select:{votedAt:true}});
    if(!voter || voter.votedAt)throw new WorkshopError("Only an eligible voter with an unused vote can request time.",403);
    if(poll.closedAt||poll.closesAt<=new Date())throw new WorkshopError("This poll is closed.",409);
    // One shared signal regardless of retries. Never record who asked, why or how many times.
    if(!poll.extensionRequested)await tx.labPoll.update({where:{id:poll.id},data:{extensionRequested:true}});
    return {id:poll.id};
   }
   if(membership.role!=="facilitator")throw new WorkshopError("Only the facilitator can extend voting.",403);
   const now=new Date();
   if(poll.closedAt||poll.closesAt<=now)throw new WorkshopError("This poll is closed.",409);
   // Never reopen a poll whose totals may already have been disclosed.
   const closesAt=new Date(poll.closesAt.getTime()+86400000);
   return tx.labPoll.update({where:{id:poll.id},data:{originalClosesAt:poll.closesAt,extendedAt:now,closesAt},select:{id:true}});
  }
  if(action==="poll-close"){
   if(membership.role!=="facilitator")throw new WorkshopError("Only the facilitator can close the demo poll.",403);
   if(poll.closedAt||poll.closesAt<=new Date())throw new WorkshopError("This poll is already closed.",409);
   if(poll.extendedAt)throw new WorkshopError("Extended voting must remain open until the new deadline.",409);
   if(poll.extensionRequested)throw new WorkshopError("A time request protects voting until the scheduled deadline.",409);
   return tx.labPoll.update({where:{id:poll.id},data:{closedAt:new Date()},select:{id:true}});
  }
  const reviewing=action==="checkpoint-vote-start"&&assuranceEnabled();
  if(!reviewing&&action!=="poll-vote")throw new WorkshopError("Unknown poll action.");
  if(!Number.isSafeInteger(input.choice)||!Array.isArray(poll.options)||Number(input.choice)<0||Number(input.choice)>=poll.options.length)throw new WorkshopError("Choose a poll option.");
  if(typeof input.requestId!=="string"||!/^[a-zA-Z0-9-]{8,100}$/.test(input.requestId))throw new WorkshopError("Invalid poll request.");
  const voter=await tx.labPollVoter.findUnique({where:{pollId_memberId:{pollId:poll.id,memberId}}});
  if(!voter)throw new WorkshopError("This account was not in the frozen poll electorate.",403);
  if(voter.votedAt){if(!reviewing&&voter.requestId===input.requestId&&voter.choice===input.choice)return {replayed:true};throw new WorkshopError("This membership already voted in the poll.",409)}
  if(poll.closedAt||poll.closesAt<=new Date())throw new WorkshopError("This poll is closed.",409);
  if(assuranceEnabled()){
   // One random challenge per review. Resolve the question and option from
   // the locked poll, never from a client-supplied display label.
   const choice=poll.options[Number(input.choice)];
   if(typeof choice!=="string")throw new WorkshopError("Poll option unavailable.",409);
   const scopeId=createHash("sha256").update(JSON.stringify([
    poll.id,poll.question,poll.options,input.choice,input.requestId
   ])).digest("hex");
   const scope:CheckpointScope={workshopId,memberId,kind:"BALLOT",scopeId};
   if(reviewing){
    await tx.labParticipationCheckpoint.deleteMany({where:{workshopId,memberId,kind:"BALLOT"}});
    const challenge=await issueCheckpoint(tx,scope,"PASSKEY",secret);
    return {nonce:challenge.nonce,options:challenge.options,question:poll.question,choice};
   }
   if(!input.nonce||!input.assertion)throw new WorkshopError("Review your choice and confirm with your passkey.",428);
   const pending=await pendingCheckpoint(tx,scope,"PASSKEY",input.nonce,secret);
   await verifyPresence(tx,memberId,presenceSession(secret),pending.nonce,input.assertion);
   const now=new Date();
   if(pending.expiresAt<=now||poll.closesAt<=now)throw new WorkshopError("Vote confirmation or poll expired.",409);
   // Never issue a separate, reusable verified receipt for a ballot.
   await tx.labParticipationCheckpoint.delete({where:{nonce:pending.nonce}});
  }else{
   await requireCheckpoint(tx,{workshopId,memberId,kind:"POLL",scopeId:poll.id},voteProvider(poll.checkpointProvider),secret);
  }
  await tx.labPollVoter.update({where:{pollId_memberId:{pollId:poll.id,memberId}},data:{choice:Number(input.choice),requestId:input.requestId,votedAt:new Date()}});
  return {replayed:false};
 });
}

/** Authenticate and bind every checkpoint to a live, unused, eligible action. */
async function activeCheckpointScope(tx:Prisma.TransactionClient,secret:unknown,workshopId:string,kind:CheckpointKind,scopeId:string,preferPasskey=false){
 await lockWorkshop(tx,workshopId);
 const policy=await requireLabWorkshop(tx,workshopId),memberId=await actor(tx,secret);
 if(!await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}}))throw new WorkshopError("Join this workshop first.",403);
 const scope:CheckpointScope={workshopId,memberId,kind,scopeId};
 let provider;
 if(kind==="ROUND"){
  const round=await tx.round.findFirst({where:{id:scopeId,workshopId,state:"OPEN",closesAt:{gt:new Date()}}});
  if(!round||await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:scopeId,memberId,kind:round.kind}}}))throw new WorkshopError("No available turn for this check.",409);
  provider=await turnProvider(tx,policy,memberId,scopeId,secret,preferPasskey);
 }else{
  const poll=await tx.labPoll.findFirst({where:{id:scopeId,workshopId,closedAt:null,closesAt:{gt:new Date()}},include:{voters:{where:{memberId,votedAt:null}}}});
  if(!poll||!poll.voters.length)throw new WorkshopError("No available vote for this check.",409);
  provider=voteProvider(poll.checkpointProvider);
 }
 if(!provider)throw new WorkshopError("This action does not require a participation check.",409);
 return {scope,provider};
}
export async function accountWorkshopCheckpointAction(db:PrismaClient,secret:unknown,workshopId:string,action:string,input:Record<string,unknown>){
 passkeyLabConfig();
 if(action==="checkpoint-vote-start")return accountWorkshopPollAction(db,secret,workshopId,action,input);
 if(input.kind==="POLL"&&assuranceEnabled())throw new WorkshopError("Choose an answer and review your vote first.",428);
 if(action.startsWith("checkpoint-decision-"))return decisionCheck(db,secret,workshopId,{...input,action});
 if((input.kind!=="ROUND"&&input.kind!=="POLL")||typeof input.scopeId!=="string"||input.scopeId.length>128||!input.scopeId)throw new WorkshopError("Choose a valid participation check.");
 const kind=input.kind,scopeId=input.scopeId;
 const resolve=(tx:Prisma.TransactionClient)=>activeCheckpointScope(tx,secret,workshopId,kind,scopeId,action==="checkpoint-start"&&input.preferPasskey===true);
 if(action==="checkpoint-start")return db.$transaction(async tx=>{const {scope,provider}=await resolve(tx);return issueCheckpoint(tx,scope,provider,secret)});
 if(action!=="checkpoint-verify")throw new WorkshopError("Unknown participation check action.");
 // Do not hold the workshop or membership locks during the external provider call.
 const initial=await db.$transaction(async tx=>{
  const {scope,provider}=await resolve(tx);
  if(provider==="PASSKEY")return completePresence(tx,scope,secret,input.nonce,input.response);
  const row=await pendingCheckpoint(tx,scope,provider,input.nonce,secret);
  if(row.verifiedUntil&&row.verifiedUntil>new Date())return {result:{verifiedUntil:row.verifiedUntil.toISOString(),replayed:true}};
  if(provider==="TURNSTILE")return {scope,provider,row};
  // Serialize guesses under the workshop lock. Return the failure so the
  // counter commits before presenting an error. A blocked retry never extends it.
  if(row.retryAt&&row.retryAt.getTime()>Date.now())return {failure:new CheckpointCooldown(Math.max(1,Math.ceil((row.retryAt.getTime()-Date.now())/1000)))};
  try{verifyPuzzle(row,input.response)}
  catch(error){
   if(!(error instanceof CheckpointFailure))throw error;
   const pause=row.failedAnswers===2;
   await tx.labParticipationCheckpoint.update({where:{nonce:row.nonce},data:{
    failedAnswers:pause?0:row.failedAnswers+1,retryAt:pause?new Date(Date.now()+10000):null
   }});
   return {failure:pause?new CheckpointCooldown(10,true):error};
  }
  return {result:await grantCheckpoint(tx,scope,provider,row.nonce,secret)};
 });
 if("failure" in initial&&initial.failure)throw initial.failure;
 if(initial.result)return initial.result;
 if(!("row" in initial)||!initial.row)throw new WorkshopError("Start a new participation check.",409);
 await verifyTurnstile(input.response,initial.row.nonce);
 return db.$transaction(async tx=>{
  const {scope,provider}=await resolve(tx);
  if(scope.memberId!==initial.scope.memberId||provider!=="TURNSTILE"||provider!==initial.provider)throw new WorkshopError("The participation check changed.",409);
  return {...await grantCheckpoint(tx,scope,provider,initial.row.nonce,secret),verifiedBy:"turnstile"};
 });
}

/** Fictional human review and appeals; deliberately no automated content decisions. */
export async function accountWorkshopModerationAction(db:PrismaClient,secret:unknown,workshopId:string,action:string,input:Record<string,unknown>){
 passkeyLabConfig();return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);await requireLabWorkshop(tx,workshopId);const memberId=await actor(tx,secret);
  if(!await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}}))throw new WorkshopError("Join this workshop first.",403);
  await requireDecision(tx,secret,"workshop",workshopId,memberId,action,input);
  if(action==="moderation-report"){
   if(typeof input.contributionId!=="string")throw new WorkshopError("Contribution is required.");
   if(typeof input.rule!=="string"||!["HARASSMENT","THREAT","PRIVATE_INFO","SPAM"].includes(input.rule))throw new WorkshopError("Choose a published demo rule.");
   const c=await tx.contribution.findUnique({where:{id:input.contributionId},include:{round:true,labModerationCases:true}});
   if(!c||c.workshopId!==workshopId)throw new WorkshopError("Contribution not found.",404);
   if(c.memberId===memberId)throw new WorkshopError("An author cannot report their own contribution.",403);
   if(c.kind==="PRIMARY"&&c.round.state!=="CLOSED")throw new WorkshopError("Initial contributions cannot be reported before reveal.",403);
   if(c.labModerationCases.some(restrictedCase))throw new WorkshopError("This contribution is already restricted.",409);
   const existing=c.labModerationCases.find(x=>x.reporterId===memberId);
   if(existing){if(existing.rule===input.rule)return {replayed:true};throw new WorkshopError("This account already reported the contribution.",409)}
   await tx.labModerationCase.create({data:{workshopId,contributionId:c.id,reporterId:memberId,authorId:c.memberId,rule:input.rule}});return {replayed:false};
  }
  if(typeof input.caseId!=="string")throw new WorkshopError("Report is required.");
  const c=await tx.labModerationCase.findUnique({where:{id:input.caseId}});
  if(!c||c.workshopId!==workshopId)throw new WorkshopError("Report not found.",404);
  const permissions=moderationPermissions(c,memberId);
  if(action==="moderation-review"){
   if(c.status!=="OPEN")throw new WorkshopError("This report has already been reviewed.",409);
   if(!permissions.canReview)throw new WorkshopError("An independent participant must review this report.",403);
   if(input.disposition!=="KEEP"&&input.disposition!=="RESTRICT")throw new WorkshopError("Choose a review outcome.");
   if(input.disposition==="RESTRICT"?input.reason!=="RULE_APPLIES":input.reason!=="INSUFFICIENT_EVIDENCE"&&input.reason!=="NOT_VIOLATION")throw new WorkshopError("Choose a reason consistent with the review outcome.");
   return tx.labModerationCase.update({where:{id:c.id},data:{status:"RESOLVED",disposition:input.disposition,reviewReason:String(input.reason),reviewerId:memberId,resolvedAt:new Date()},select:{id:true}});
  }
  if(action==="moderation-appeal"){
   if(c.status!=="RESOLVED"||c.appealStatus)throw new WorkshopError("This report cannot be appealed now.",409);
   if(!permissions.canAppeal)throw new WorkshopError("Only the affected participant can appeal this decision.",403);
   return tx.labModerationCase.update({where:{id:c.id},data:{appealById:memberId,appealStatus:"PENDING"},select:{id:true}});
  }
  if(action==="moderation-appeal-decision"){
   if(c.appealStatus!=="PENDING")throw new WorkshopError("This appeal is not pending.",409);
   if(!permissions.canDecideAppeal)throw new WorkshopError("An uninvolved participant must review the appeal.",403);
   if(input.decision!=="UPHELD"&&input.decision!=="OVERTURNED")throw new WorkshopError("Choose an appeal outcome.");
   if(input.decision==="UPHELD"?input.reason!=="RULE_CONFIRMED":input.reason!=="RULE_MISAPPLIED"&&input.reason!=="NEW_INFORMATION")throw new WorkshopError("Choose a reason consistent with the appeal outcome.");
   return tx.labModerationCase.update({where:{id:c.id},data:{appealStatus:input.decision,appealReason:String(input.reason),appealReviewerId:memberId},select:{id:true}});
  }
  throw new WorkshopError("Unknown moderation action.");
 });
}
// The reader may remove their own record even after moderation hides the text.
// Never return other members' endorsements, aggregate them or copy the wording.
export async function workshopEndorsement(db:PrismaClient,secret:unknown,input:Record<string,unknown>){
 passkeyLabConfig();
 const {workshopId,contributionId,action}=input;
 if(typeof workshopId!=="string"||typeof contributionId!=="string"||
    (action!=="endorse"&&action!=="keep-endorsement"&&action!=="withdraw-endorsement"))throw new WorkshopError("Choose a workshop contribution.");
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,workshopId);
  await requireLabWorkshop(tx,workshopId);
  const accountId=await lockLabSession(tx,secret);
  const memberId=await ensureMember(tx,accountId);
  const account=await tx.passkeyLabAccount.findUniqueOrThrow({where:{id:accountId},select:{handle:true}});
  if(input.expectedHandle!==account.handle)throw new WorkshopError("Account changed. Reload this workshop.",409);
  const participant=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(!participant)throw new WorkshopError("Join this workshop first.",403);
  const key={workshopId,memberId,contributionId};
  if(action==="withdraw-endorsement"){
   if(typeof input.endorsementId!=="string"||!input.endorsementId)throw new WorkshopError("Choose your endorsement.");
   await tx.labEndorsement.deleteMany({where:{...key,id:input.endorsementId}});
   return;
  }
  const c=await tx.contribution.findFirst({where:{id:contributionId,workshopId},include:{
   round:{select:{state:true}},labModerationCases:true,revisions:{orderBy:[{createdAt:"asc"},{id:"asc"}]}
  }});
  if(!c||(c.kind==="PRIMARY"&&c.round.state!=="CLOSED")||c.labModerationCases.some(restrictedCase)||c.claimType==="QUESTION")
   throw new WorkshopError("This statement is unavailable for endorsement.",403);
  const current=supportVersion(c);
  if(input.version!==current.version)throw new WorkshopError("The statement changed. Reload and review the latest wording.",409);
  const prior=await tx.labEndorsement.findUnique({where:{workshopId_memberId_contributionId:key}});
  if(action==="keep-endorsement"||input.replaceId!==undefined){
   if(!prior||prior.id!==input.replaceId||prior.correctionCount>=current.correctionCount)
    throw new WorkshopError("Your endorsement changed. Refresh before deciding.",409);
   if(action==="keep-endorsement"){
    const latest=c.revisions.filter(r=>r.kind==="CORRECTION").at(-1)!;
    const membership=await tx.passkeyLabMembership.findUniqueOrThrow({where:{accountId},select:{id:true}});
    const mark={membershipId:membership.id,eventKey:endorsementNoticeKey(prior.id,latest.id)};
    await tx.labInboxMark.upsert({where:{membershipId_eventKey:mark},create:{...mark,cleared:true},update:{cleared:true}});
    return;
   }
  }else if(prior)throw new WorkshopError("Review your existing endorsement first.",409);
  await requireDecision(tx,secret,"workshop",workshopId,memberId,action,input);
  // Replace atomically with a fresh ID so an old withdrawal cannot undo a new decision.
  if(prior)await tx.labEndorsement.delete({where:{id:prior.id}});
  await tx.labEndorsement.create({data:{...key,...current}});
 });
}

export async function getAccountWorkshop(db:PrismaClient,secret:unknown,workshopId:string){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  const policy=await requireLabWorkshop(tx,workshopId);const memberId=await actor(tx,secret);
  const membership=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
  if(!membership)throw new WorkshopError("This lab account is not a workshop participant.",403);
  const asOf=new Date();
  const w=await tx.workshop.findUniqueOrThrow({where:{id:workshopId},include:{
   members:{include:{member:{select:{displayName:true}}}},
   rounds:{where:{state:"OPEN"},include:{extensions:{orderBy:{createdAt:"asc"}}}},
   contributions:{where:readableContributions(memberId),include:{
    author:{select:{displayName:true}},round:{select:{kind:true,state:true,phase:true,cycleKey:true,closesAt:true}},
    endorsements:{where:{memberId,workshopId},select:{id:true,version:true,correctionCount:true}},
    revisions:{orderBy:[{createdAt:"asc"},{id:"asc"}],select:{id:true,kind:true,body:true,assistance:true}},labModerationCases:true
   },orderBy:{createdAt:"asc"}},
   reviews:{include:{challenges:true,revisions:true},orderBy:{createdAt:"asc"}},
   publicationDrafts:{where:{status:"PENDING"},include:{consents:true},orderBy:{createdAt:"desc"},take:1},
   findings:{orderBy:{version:"desc"}},reopenings:{orderBy:{createdAt:"asc"}},
   labPolls:{include:{voters:{where:{memberId},select:{votedAt:true}}},orderBy:{createdAt:"desc"}}
  }});
  // Open polls never need choices, request IDs or other voters' rows.
  // Aggregate closed history in one query, retaining abstentions in eligibility.
  const closedIds=w.labPolls.filter(p=>p.closedAt||p.closesAt<=asOf).map(p=>p.id);
  const tallies=new Map<string,{eligible:number;votes:number;counts:number[]}>();
  if(closedIds.length){
   const buckets=await tx.labPollVoter.groupBy({
    by:["pollId","choice"],where:{pollId:{in:closedIds},poll:{workshopId,OR:[{closedAt:{not:null}},{closesAt:{lte:asOf}}]}},
    _count:{_all:true,votedAt:true}
   });
   for(const {pollId,choice,_count} of buckets){
    const tally=tallies.get(pollId)??{eligible:0,votes:0,counts:[] as number[]};
    tally.eligible+=_count._all;
    tally.votes+=_count.votedAt;
    if(choice!==null)tally.counts[choice]=_count.votedAt;
    tallies.set(pollId,tally);
   }
  }
  const round=w.rounds[0]||null;
  const publishedProject=w.findings.length?await tx.labProjectEdition.findFirst({
   where:{workshopId,publishedAt:{not:null}},orderBy:{version:"desc"},
   select:{version:true,sourceVersion:true,ruleChange:true,evidence:true,experiment:true}
  }):null;
  const contributions=w.contributions.filter(c=>canSeeContribution(c,memberId));
  const reviewRounds=await tx.round.findMany({where:{workshopId,id:{in:w.reviews.map(r=>r.roundId)}},select:{id:true,cycleKey:true}});
  const reviewCycles=new Map(reviewRounds.map(r=>[r.id,r.cycleKey]));
  const used=round?!!await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId,kind:round.kind}}}):false;
  const roundCheck=round&&!used&&round.closesAt>new Date()?await checkpointState(tx,{workshopId,memberId,kind:"ROUND",scopeId:round.id},await turnProvider(tx,policy,memberId,round.id,secret),secret):null;
  const waitingForTurns=membership.role==="facilitator" && !!round && (!!round.accessExtendedAt||round.extensions.length>0) && await hasProtectedTurns(tx,workshopId);
  const accessWindow=round?.accessOriginalDeadline && round.accessExtendedAt?{
   previousDeadline:round.accessOriginalDeadline.toISOString(),grantedAt:round.accessExtendedAt.toISOString()
  }:null;
  const canInvite=membership.role==="facilitator" && round?.phase==="Define the problem" &&
    round.kind==="PRIMARY" && round.closesAt>asOf && !w.reviews.length &&
    !await tx.contribution.count({where:{workshopId}});
  return {publishedProject,canInvite,roundCheck,assurance:assuranceEnabled(),canChoosePasskey:!assuranceEnabled()&&policy.checkpointProvider==="OFF"&&(!process.env.HUMANLAND_CHECKPOINT_PROVIDER||process.env.HUMANLAND_CHECKPOINT_PROVIDER==="PUZZLE"),randomChecks:assuranceEnabled()||policy.checkpointProvider!=="OFF",id:w.id,title:w.title,question:w.question,solving:w.solving,needToKnow:w.needToKnow,success:w.success,memberId,role:membership.role,members:w.members.map(m=>m.member.displayName),round:round?{accessWindow,waitingForTurns,id:round.id,kind:round.kind,phase:round.phase,cycleKey:round.cycleKey,closesAt:round.closesAt.toISOString(),expired:round.closesAt<=new Date(),extensions:round.extensions.map(e=>({id:e.id,reason:e.reason,previousClosesAt:e.previousClosesAt.toISOString(),closesAt:e.closesAt.toISOString(),by:w.members.find(m=>m.memberId===e.memberId)?.member.displayName||"Participant"}))}:null,used,contributions:contributions.map(c=>{const restricted=c.labModerationCases.some(restrictedCase);const canView=!restricted||c.memberId===memberId||c.labModerationCases.some(m=>m.reporterId===memberId||m.reviewerId===memberId||m.appealReviewerId===memberId||moderationPermissions(m,memberId).canDecideAppeal);const support=!restricted&&c.claimType!=="QUESTION"&&(c.kind==="RESPONSE"||c.round.state==="CLOSED")?supportVersion(c):null;
   const mine=c.endorsements[0];
   return {support,endorsement:mine?{id:mine.id,current:mine.version===support?.version,correctionCount:restricted?null:mine.correctionCount}:null,id:c.id,author:c.author.displayName,authorId:c.memberId,body:canView?c.body:"This contribution is restricted in the local moderation demo.",sourceUrl:canView?c.sourceUrl:null,assistance:canView?c.assistance:"UNDECLARED",claimType:canView?c.claimType:"UNCLASSIFIED",sourceRole:canView?c.sourceRole:null,kind:c.kind,phase:c.round.phase,shared:c.kind==="RESPONSE"||c.round.state==="CLOSED",cycleKey:c.round.cycleKey,replyToId:c.replyToId,restricted,canView,canEdit:canView&&c.kind==="PRIMARY"&&c.round.state==="OPEN"&&c.round.closesAt>new Date(),revisions:canView?c.revisions.map(r=>({id:r.id,kind:r.kind,body:r.body,assistance:r.assistance})):[],moderation:c.labModerationCases.map(m=>({id:m.id,rule:m.rule,status:m.status,disposition:m.disposition,reviewReason:m.reviewReason,reviewerName:w.members.find(x=>x.memberId===m.reviewerId)?.member.displayName||null,appealStatus:m.appealStatus,appealReason:m.appealReason,appealReviewerName:w.members.find(x=>x.memberId===m.appealReviewerId)?.member.displayName||null,...moderationPermissions(m,memberId)}))}}),reviews:w.reviews.map(r=>({id:r.id,phase:r.phase,cycleKey:reviewCycles.get(r.roundId)||null,status:r.status,summary:r.summary,dissent:r.dissent,evidenceIds:r.evidenceIds,proposerId:r.proposerId,challengeUntil:r.challengeUntil.toISOString(),windowShortened:r.windowShortened,challenges:r.challenges.map(c=>({id:c.id,body:c.body,status:c.status,resolution:c.resolution})),revisions:r.revisions.map(x=>({id:x.id,summary:x.summary,dissent:x.dissent,evidenceIds:x.evidenceIds}))})),publication:w.publicationDrafts[0]?{id:w.publicationDrafts[0].id,baseVersion:w.publicationDrafts[0].baseVersion,changeKind:w.publicationDrafts[0].changeKind,changeNote:w.publicationDrafts[0].changeNote,summary:w.publicationDrafts[0].summary,dissent:w.publicationDrafts[0].dissent,nextStep:w.publicationDrafts[0].nextStep,consents:w.publicationDrafts[0].consents.map(c=>({memberId:c.memberId,name:w.members.find(m=>m.memberId===c.memberId)?.member.displayName||"Participant",decision:c.decision}))}:null,findings:w.findings.map(publicFinding),reopenings:w.reopenings.map(r=>({id:r.id,phase:r.phase,reason:r.reason})),polls:await Promise.all(w.labPolls.map(async p=>{
   const options=Array.isArray(p.options)?p.options.filter((o):o is string=>typeof o==="string"):[];
   const closed=!!p.closedAt||p.closesAt<=asOf,mine=p.voters[0],tally=tallies.get(p.id);
   const checkpoint=!assuranceEnabled()&&!closed&&mine&&!mine.votedAt?await checkpointState(tx,{workshopId,memberId,kind:"POLL",scopeId:p.id},voteProvider(p.checkpointProvider),secret):null;
   return {
    checkpoint,major:p.checkpointProvider!=="OFF",id:p.id,question:p.question,options,
    closesAt:p.closesAt.toISOString(),closed,endedEarly:!!p.closedAt,eligible:!!mine,voted:!!mine?.votedAt,
    timeRequested:membership.role==="facilitator"&&!closed&&!p.extendedAt&&p.extensionRequested,
    extension:p.extendedAt&&p.originalClosesAt?{at:p.extendedAt.toISOString(),from:p.originalClosesAt.toISOString()}:null,
    results:closed&&tally?{eligible:tally.eligible,votes:tally.votes,counts:options.map((_,i)=>tally.counts[i]??0)}:null
   };
  }))};
 });
}
