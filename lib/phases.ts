import {stopIntroductions} from "./project-safety";
import { requireWindowComplete } from "./round-window";
import { PrismaClient, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { WorkshopError } from "./workshop";
import { lockWorkshop } from "./locking";
import { demoEnabled } from "./demo";
import { restrictedCase } from "./visibility";
import { PHASES } from "./discussion-steps";
export { PHASES } from "./discussion-steps";
export type PhaseGuard = (tx:Prisma.TransactionClient,workshopId:string)=>Promise<void>;
const CHALLENGE_MS = 24 * 60 * 60 * 1000;
function required(value:unknown,label:string) {
 if(typeof value!=="string" || !value.trim() || value.length>4000) throw new WorkshopError("Please add "+label+" (up to 4,000 characters).");
 return value.trim();
}
async function member(tx:Prisma.TransactionClient,workshopId:string,memberId:string,facilitator=false) {
 const m=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
 if(!m || (facilitator && m.role!=="facilitator")) throw new WorkshopError(facilitator?"Only the facilitator can do this.":"Join this workshop first.",403);
 return m;
}
async function lockReview(tx:Prisma.TransactionClient,id:string) {
 const found=await tx.phaseReview.findUnique({where:{id},select:{workshopId:true}});
 if(!found) throw new WorkshopError("Review not found.",404);
 await lockWorkshop(tx,found.workshopId);
 const rows=await tx.$queryRaw<Array<{id:string;workshopId:string;phase:string;status:string;proposerId:string;challengeUntil:Date}>>`
 SELECT "id","workshopId","phase","status","proposerId","challengeUntil" FROM "PhaseReview" WHERE "id" = ${id} FOR UPDATE`;
 const review=rows[0];
 if(!review || review.status!=="PENDING") throw new WorkshopError("This review is no longer open.",409);
 return review;
}
// An evidence link is a private reference to a contribution, not a factual endorsement.
async function checkedEvidence(tx:Prisma.TransactionClient,workshopId:string,roundId:string,value:unknown){
 if(!Array.isArray(value)||value.length>20||value.some(id=>typeof id!=="string"||!id||id.length>128)||new Set(value).size!==value.length)throw new WorkshopError("Choose up to 20 distinct evidence contributions.");
 const ids=value as string[];
 if(!ids.length)return ids;
 const round=await tx.round.findUnique({where:{id:roundId},select:{workshopId:true,phase:true,cycleKey:true,kind:true}});
 if(!round||round.workshopId!==workshopId||round.kind!=="RESPONSE")throw new WorkshopError("The evidence belongs to an unavailable round.",409);
 const matches=await tx.contribution.findMany({where:{workshopId,id:{in:ids},round:{phase:round.phase,cycleKey:round.cycleKey,OR:[{id:roundId},{kind:"PRIMARY",state:"CLOSED"}]}},select:{id:true,labModerationCases:{select:{disposition:true,appealStatus:true}}}});
 if(matches.length!==ids.length||matches.some(c=>c.labModerationCases.some(restrictedCase)))throw new WorkshopError("Evidence must reference available contributions from this phase and round; remove unavailable or restricted references.",409);
 return ids;
}
export async function proposeReview(db:PrismaClient,input:{workshopId:string;memberId:string;roundId:string;summary:unknown;dissent:unknown;evidenceIds?:unknown},guard?:PhaseGuard) {
 const summary=required(input.summary,"the proposed finding"),dissent=required(input.dissent,"remaining disagreement, or state that none was raised");
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,input.workshopId);
  if(guard)await guard(tx,input.workshopId);
  await member(tx,input.workshopId,input.memberId,true);
  const rows=await tx.$queryRaw<Array<{id:string;workshopId:string;phase:string;kind:string;state:string}>>`
   SELECT "id","workshopId","phase","kind","state" FROM "Round" WHERE "id" = ${input.roundId} FOR UPDATE`;
  const round=rows[0];
  if(!round || round.workshopId!==input.workshopId || round.kind!=="RESPONSE" || round.state!=="OPEN" || !PHASES.includes(round.phase as typeof PHASES[number])) throw new WorkshopError("This response round is no longer open.",409);
  await requireWindowComplete(tx,input.workshopId);
  const evidenceIds=await checkedEvidence(tx,input.workshopId,round.id,input.evidenceIds===undefined?[]:input.evidenceIds);
  await tx.round.update({where:{id:round.id},data:{state:"CLOSED"}});
  return tx.phaseReview.create({data:{workshopId:input.workshopId,phase:round.phase,roundId:round.id,summary,dissent,evidenceIds,proposerId:input.memberId,challengeUntil:new Date(Date.now()+CHALLENGE_MS)}});
 });
}
export async function reviseReview(db:PrismaClient,input:{reviewId:string;memberId:string;summary:unknown;dissent:unknown;evidenceIds?:unknown},guard?:PhaseGuard) {
 const summary=required(input.summary,"the revised finding"), dissent=required(input.dissent,"remaining disagreement");
 return db.$transaction(async tx=>{
  const review=await lockReview(tx,input.reviewId);if(guard)await guard(tx,review.workshopId);await member(tx,review.workshopId,input.memberId,true);
  const current=await tx.phaseReview.findUniqueOrThrow({where:{id:review.id}});
  const evidenceIds=await checkedEvidence(tx,review.workshopId,current.roundId,input.evidenceIds===undefined?current.evidenceIds:input.evidenceIds);
  await tx.reviewRevision.create({data:{reviewId:review.id,summary:current.summary,dissent:current.dissent,evidenceIds:current.evidenceIds,changedBy:input.memberId}});
  return tx.phaseReview.update({where:{id:review.id},data:{summary,dissent,evidenceIds,challengeUntil:new Date(Date.now()+CHALLENGE_MS),windowShortened:false}});
 });
}
export async function addChallenge(db:PrismaClient,input:{reviewId:string;memberId:string;body:unknown},guard?:PhaseGuard) {
 const body=required(input.body,"your objection");
 return db.$transaction(async tx=>{
  const review=await lockReview(tx,input.reviewId);if(guard)await guard(tx,review.workshopId);await member(tx,review.workshopId,input.memberId);
  if(review.challengeUntil<=new Date()) throw new WorkshopError("The challenge period has ended. A participant can request that the phase be revisited.",409);
  return tx.phaseChallenge.create({data:{reviewId:review.id,memberId:input.memberId,body}});
 });
}
export async function resolveChallenge(db:PrismaClient,input:{challengeId:string;memberId:string;resolution:unknown;preserve:boolean},guard?:PhaseGuard) {
 const resolution=required(input.resolution,"your response to the objection");
 return db.$transaction(async tx=>{
  const challenge=await tx.phaseChallenge.findUnique({where:{id:input.challengeId}});
  if(!challenge) throw new WorkshopError("Objection not found.",404);
  const review=await lockReview(tx,challenge.reviewId);if(guard)await guard(tx,review.workshopId); await member(tx,review.workshopId,input.memberId,true);
  const current=await tx.phaseChallenge.findUnique({where:{id:challenge.id}});
  if(!current || current.status!=="OPEN") throw new WorkshopError("This objection has already been addressed.",409);
  return tx.phaseChallenge.update({where:{id:challenge.id},data:{status:input.preserve?"PRESERVED":"ANSWERED",resolution}});
 });
}
export async function finishChallengeDemo(db:PrismaClient,input:{reviewId:string;memberId:string},guard?:PhaseGuard) {
 if(!demoEnabled()) throw new WorkshopError("This control is available only in the local demonstration.",403);
 return db.$transaction(async tx=>{
  const review=await lockReview(tx,input.reviewId);if(guard)await guard(tx,review.workshopId);await member(tx,review.workshopId,input.memberId,true);
  if(review.challengeUntil<=new Date()) throw new WorkshopError("The challenge period has already ended.",409);
  return tx.phaseReview.update({where:{id:review.id},data:{challengeUntil:new Date(Date.now()-1000),windowShortened:true}});
 });
}
export async function approveReview(db:PrismaClient,input:{reviewId:string;memberId:string},guard?:PhaseGuard) {
 return db.$transaction(async tx=>{
  const review=await lockReview(tx,input.reviewId);if(guard)await guard(tx,review.workshopId);await member(tx,review.workshopId,input.memberId);
  if(review.proposerId===input.memberId) throw new WorkshopError("A different participant must review this finding.",403);
  if(review.challengeUntil>new Date()) throw new WorkshopError("The challenge period must finish before this finding can be approved.",409);
  if(await tx.phaseChallenge.count({where:{reviewId:review.id,status:"OPEN"}})) throw new WorkshopError("Address all open objections before advancing.",409);
  const evidence=await tx.phaseReview.findUniqueOrThrow({where:{id:review.id},select:{roundId:true,evidenceIds:true}});
  await checkedEvidence(tx,review.workshopId,evidence.roundId,evidence.evidenceIds);
  await tx.phaseReview.update({where:{id:review.id},data:{status:"APPROVED",reviewerId:input.memberId,reviewedAt:new Date()}});
  const index=PHASES.indexOf(review.phase as typeof PHASES[number]);
  if(index<0) throw new WorkshopError("Unknown phase.");
  if(index===PHASES.length-1) return {complete:true};
  const next=await tx.round.create({data:{workshopId:review.workshopId,phase:PHASES[index+1],cycleKey:randomUUID(),kind:"PRIMARY",closesAt:new Date(Date.now()+7*86400000)}});
  return {complete:false,roundId:next.id};
 });
}
export async function reopenPhase(db:PrismaClient,input:{workshopId:string;memberId:string;phase:unknown;reason:unknown},guard?:PhaseGuard) {
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,input.workshopId);
  if(guard)await guard(tx,input.workshopId);
  return reopenLockedPhase(tx,input);
 });
}

// Caller holds the workshop lock and has authenticated the current member.
export async function reopenLockedPhase(tx:Prisma.TransactionClient,input:{workshopId:string;memberId:string;phase:unknown;reason:unknown}){
 const reason=required(input.reason,"why this phase should be revisited");
 const index=PHASES.indexOf(input.phase as typeof PHASES[number]);
 if(index<0) throw new WorkshopError("Choose a phase to reopen.");
  await member(tx,input.workshopId,input.memberId,true);
  const target=await tx.phaseReview.findFirst({where:{workshopId:input.workshopId,phase:PHASES[index],status:"APPROVED"}});
  if(!target) throw new WorkshopError("Only a previously approved phase can be reopened.",409);
  await requireWindowComplete(tx,input.workshopId);
  const affected=[...PHASES.slice(index)];
  await tx.round.updateMany({where:{workshopId:input.workshopId,state:"OPEN"},data:{state:"SUPERSEDED"}});
  await tx.phaseReview.updateMany({where:{workshopId:input.workshopId,status:{in:["APPROVED","PENDING"]},phase:{in:affected}},data:{status:"SUPERSEDED"}});
  await stopIntroductions(tx,{workshopId:input.workshopId});
  await tx.finding.updateMany({where:{workshopId:input.workshopId,invalidatedAt:null},data:{invalidatedAt:new Date()}});
  await tx.publicationDraft.updateMany({where:{workshopId:input.workshopId,status:"PENDING"},data:{status:"SUPERSEDED"}});
  await tx.phaseReopening.create({data:{workshopId:input.workshopId,phase:PHASES[index],memberId:input.memberId,reason}});
  return tx.round.create({data:{workshopId:input.workshopId,phase:PHASES[index],cycleKey:randomUUID(),kind:"PRIMARY",closesAt:new Date(Date.now()+7*86400000)}});
}
async function lockDraft(tx:Prisma.TransactionClient,draftId:string) {
 const found=await tx.publicationDraft.findUnique({where:{id:draftId},select:{workshopId:true}});
 if(!found) throw new WorkshopError("Publication draft not found.",404);
 await lockWorkshop(tx,found.workshopId);
 const draft=await tx.publicationDraft.findUnique({where:{id:draftId}});
 if(!draft || draft.status!=="PENDING") throw new WorkshopError("This publication draft is no longer open.",409);
 return draft;
}
type PublicationInput={
 workshopId:string; memberId:string; summary:unknown; dissent:unknown; nextStep:unknown;
 expectedDraftId?:unknown; baseVersion?:unknown; changeKind?:unknown; changeNote?:unknown;
};

// Called under the same workshop lock as consent, reopening and publication.
async function accountPublicationChange(tx:Prisma.TransactionClient,input:PublicationInput){
 const where={workshopId:input.workshopId};
 const latest=await tx.finding.findFirst({where,orderBy:{version:"desc"},select:{version:true,invalidatedAt:true}});
 const pending=await tx.publicationDraft.findFirst({where:{...where,status:"PENDING"},select:{id:true}});
 if((input.baseVersion??null)!==(latest?.version??null)||(input.expectedDraftId??null)!==(pending?.id??null))
  throw new WorkshopError("The public version or preview changed. Refresh and review it before preparing a new preview.",409);
 if(!latest){
  if(input.changeKind!=null||input.changeNote!=null)throw new WorkshopError("Publish the original finding first.");
  return {changeKind:"ORIGINAL",baseVersion:null,changeNote:null};
 }
 const {changeKind,changeNote}=input;
 if(latest.invalidatedAt ? changeKind!=="REVISED" : changeKind!=="FOLLOW_UP"&&changeKind!=="CORRECTION")
  throw new WorkshopError("Choose a valid update type for this finding.");
 if(typeof changeNote!=="string"||!changeNote.trim()||changeNote.length>1000)
  throw new WorkshopError("Describe the change for public readers in 1–1,000 characters.");
 return {changeKind:String(changeKind),baseVersion:latest.version,changeNote:changeNote.trim()};
}

export async function preparePublication(db:PrismaClient,input:PublicationInput,guard?:PhaseGuard) {
 const summary=required(input.summary,"a public summary"), dissent=required(input.dissent,"a public account of disagreement"), nextStep=required(input.nextStep,"the next step");
 return db.$transaction(async tx=>{
  await lockWorkshop(tx,input.workshopId);if(guard)await guard(tx,input.workshopId);await member(tx,input.workshopId,input.memberId,true);
  if(await tx.phaseReview.count({where:{workshopId:input.workshopId,status:"APPROVED"}})!==PHASES.length || await tx.round.count({where:{workshopId:input.workshopId,state:"OPEN"}})) throw new WorkshopError("Complete all seven phase reviews before preparing a public record.",409);
  const members=await tx.workshopMember.findMany({where:{workshopId:input.workshopId},select:{memberId:true}});
  if(!members.length) throw new WorkshopError("No members are available to review the draft.");
  const change=guard?await accountPublicationChange(tx,input):{};
  await tx.publicationDraft.updateMany({where:{workshopId:input.workshopId,status:"PENDING"},data:{status:"SUPERSEDED"}});
  return tx.publicationDraft.create({data:{...change,workshopId:input.workshopId,authorId:input.memberId,summary,dissent,nextStep,consents:{create:members.map(m=>({memberId:m.memberId}))}}});
 });
}
export async function decidePublication(db:PrismaClient,input:{draftId:string;memberId:string;agree:boolean},guard?:PhaseGuard) {
 if(typeof input.agree!=="boolean") throw new WorkshopError("Choose whether you consent.");
 return db.$transaction(async tx=>{
  const draft=await lockDraft(tx,input.draftId);if(guard)await guard(tx,draft.workshopId);await member(tx,draft.workshopId,input.memberId);
  const existing=await tx.publicationConsent.findUnique({where:{draftId_memberId:{draftId:draft.id,memberId:input.memberId}}});
  if(!existing) throw new WorkshopError("You are not included in this draft's review.",403);
  return tx.publicationConsent.update({where:{id:existing.id},data:{decision:input.agree?"CONSENTED":"DECLINED",consentedAt:new Date()}});
 });
}
export async function publishFinding(db:PrismaClient,input:{draftId:string;memberId:string},guard?:PhaseGuard) {
 return db.$transaction(async tx=>{
  const draft=await lockDraft(tx,input.draftId);if(guard)await guard(tx,draft.workshopId);await member(tx,draft.workshopId,input.memberId,true);
  const consents=await tx.publicationConsent.findMany({where:{draftId:draft.id}});
  if(!consents.length || consents.some(c=>c.decision!=="CONSENTED")) throw new WorkshopError("All members in this demonstration must consent to this exact draft before publication.",409);
  if(await tx.phaseReview.count({where:{workshopId:draft.workshopId,status:"APPROVED"}})!==PHASES.length || await tx.round.count({where:{workshopId:draft.workshopId,state:"OPEN"}})) throw new WorkshopError("Complete all seven phase reviews before publishing.",409);
  const last=await tx.finding.findFirst({where:{workshopId:draft.workshopId},orderBy:{version:"desc"}});
  if(draft.changeKind && draft.baseVersion!==(last?.version??null))
   throw new WorkshopError("The finding changed. Prepare a fresh preview.",409);
  const publishedAt=new Date();
  // A correction cannot defer the original commitment, even if it is overdue.
  const nextReview=new Date(publishedAt.getTime()+30*24*60*60*1000);
  const reviewAt=!draft.changeKind?null:draft.changeKind==="CORRECTION"&&last?.reviewAt?last.reviewAt:nextReview;
  if(last)await stopIntroductions(tx,{workshopId:draft.workshopId});
  const finding=await tx.finding.create({data:{
   publishedAt,reviewAt,changeKind:draft.changeKind,changeNote:draft.changeNote,baseVersion:draft.baseVersion,
   workshopId:draft.workshopId,version:(last?.version??0)+1,summary:draft.summary,dissent:draft.dissent,nextStep:draft.nextStep}});
  await tx.publicationDraft.update({where:{id:draft.id},data:{status:"PUBLISHED"}});
  return finding;
 });
}
