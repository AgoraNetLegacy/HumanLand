import {presenceSession,presenceOptions,verifyPresence} from "./passkey-presence";
import { CheckpointFailure } from "./observe-lab";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { WorkshopError } from "./workshop";

export type CheckpointProvider = "PUZZLE" | "TURNSTILE" | "PASSKEY";
export type CheckpointKind = "ROUND" | "POLL" | "DECISION" | "BALLOT";
export type CheckpointScope = {workshopId:string;memberId:string;kind:CheckpointKind;scopeId:string};
type Tx=Prisma.TransactionClient;
const TTL=5*60*1000;
const TURNSTILE_ACTION="humanland_checkpoint";

// This is a lab provider choice, frozen when the workshop/poll is created.
export function configuredCheckpointProvider():CheckpointProvider{
 const mode=process.env.HUMANLAND_CHECKPOINT_PROVIDER||"PUZZLE";
 if(mode==="PUZZLE"||mode==="PASSKEY")return mode;
 if(mode==="TURNSTILE"){turnstileConfig();return mode}
 throw new WorkshopError("Invalid checkpoint provider configuration.",503);
}
export function turnstileConfig(){
 const sitekey=process.env.HUMANLAND_TURNSTILE_SITE_KEY;
 const secret=process.env.HUMANLAND_TURNSTILE_SECRET_KEY;
 // Real scope binding is required; Cloudflare's dummy response omits action/cdata.
 if(!sitekey||!secret||/^[123]x0{8}/.test(sitekey)||/^[123]x0{8}/.test(secret))throw new WorkshopError("Turnstile needs real, configured keys for this lab. Checks are unavailable.",503);
 return {sitekey,secret};
}
export function newCheckpointSeed(){return randomBytes(32).toString("hex")}
// A secret, persisted workshop seed determines a 1-in-4 selection for each
// member/round. Refreshes, failed transactions and multiple processes cannot reroll it.
export function selectedRound(seed:string,memberId:string,roundId:string){
 return createHmac("sha256",Buffer.from(seed,"hex")).update(JSON.stringify(["round-v1",memberId,roundId])).digest()[0]<64;
}
export function roundCheckpointProvider(policy:{checkpointProvider:string;checkpointSeed:string|null},memberId:string,roundId:string):CheckpointProvider|null{
 if(policy.checkpointProvider==="OFF")return null;
 if(!policy.checkpointSeed||! /^[a-f0-9]{64}$/.test(policy.checkpointSeed))throw new WorkshopError("Checkpoint policy is unavailable.",503);
 if(!selectedRound(policy.checkpointSeed,memberId,roundId))return null;
 return providerOrNull(policy.checkpointProvider);
}
export function providerOrNull(provider:string):CheckpointProvider|null{
 if(provider==="OFF")return null;
 if(provider==="PUZZLE"||provider==="TURNSTILE"||provider==="PASSKEY")return provider;
 throw new WorkshopError("Checkpoint provider is unavailable.",503);
}
function key(scope:CheckpointScope){return {workshopId_memberId_kind_scopeId:scope}}
export async function checkpointState(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider|null,secret:unknown){
 if(!provider)return null;
 const row=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 return {provider,verifiedUntil:row?.provider===provider&&(provider==="PUZZLE"||row.sessionId===presenceSession(secret))&&row.verifiedUntil&&row.verifiedUntil>new Date()?row.verifiedUntil.toISOString():null};
}
export async function requireCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider|null,secret:unknown){
 if(!provider)return;
 // Consume in the same transaction as the vote or substantive turn.
 // A failed submission rolls back the deletion. Keep no spent session link.
 if(provider!=="PUZZLE"){
  const used=await tx.labParticipationCheckpoint.deleteMany({where:{
   ...scope,provider,sessionId:presenceSession(secret),verifiedUntil:{gt:new Date()}
  }});
  if(used.count!==1)throw new WorkshopError("Complete the fresh participation check for this action first.",428);
  return;
 }
 const state=await checkpointState(tx,scope,provider,secret);
 if(!state?.verifiedUntil)throw new WorkshopError("Complete the fresh participation check for this action first.",428);
}
export async function issueCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider,secret:unknown){
 const sitekey=provider==="TURNSTILE"?turnstileConfig().sitekey:null;
 const sessionId=provider==="PUZZLE"?null:presenceSession(secret);
 const now=new Date(),existing=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 const fresh={provider,sessionId,nonce:randomBytes(24).toString("base64url"),
  puzzleA:provider==="PUZZLE"?randomInt(2,20):null,puzzleB:provider==="PUZZLE"?randomInt(2,20):null,
  expiresAt:new Date(now.getTime()+TTL),verifiedUntil:null,failedAnswers:0,retryAt:null};
 // A different signed-in session must perform its own check. Only one
 // outstanding challenge or receipt per member and action can exist.
 const row=existing&&existing.provider===provider&&existing.sessionId===sessionId&&
  (existing.expiresAt>now||(existing.verifiedUntil&&existing.verifiedUntil>now))?existing:
  await tx.labParticipationCheckpoint.upsert({where:key(scope),create:{...scope,...fresh},update:fresh});
 const verifiedUntil=row.verifiedUntil&&row.verifiedUntil>now?row.verifiedUntil.toISOString():null;
 const options=provider==="PASSKEY"&&sessionId&&!verifiedUntil?await presenceOptions(tx,scope.memberId,sessionId,row.nonce):null;
 return {provider,nonce:row.nonce,expiresAt:row.expiresAt.toISOString(),verifiedUntil,options,
  prompt:provider==="PUZZLE"?`What is ${row.puzzleA} + ${row.puzzleB}?`:null,sitekey,action:TURNSTILE_ACTION};
}
export async function pendingCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider,nonce:unknown,secret?:unknown){
 if(typeof nonce!=="string"||! /^[A-Za-z0-9_-]{32}$/.test(nonce))throw new WorkshopError("Start a participation check first.",400);
 const row=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 if(!row||row.provider!==provider||row.nonce!==nonce||(provider!=="PUZZLE"&&row.sessionId!==presenceSession(secret)))throw new CheckpointFailure("This challenge does not belong to this action.",403,"wrongScope");
 if(row.verifiedUntil&&row.verifiedUntil>new Date())return row;
 if(row.expiresAt<=new Date())throw new CheckpointFailure("This check expired. Start a new check.",409,"expired");
 return row;
}
export async function verifyTurnstile(response:unknown,nonce:string,fetcher:typeof fetch=fetch){
 const {secret}=turnstileConfig();
 if(typeof response!=="string"||response.length<1||response.length>2048)throw new WorkshopError("Complete the Turnstile check first.");
 let result:unknown;
 try{
  const r=await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret,response}),signal:AbortSignal.timeout(3500),cache:"no-store",redirect:"error"});
  if(!r.ok)throw Error("Provider unavailable");
  result=await r.json();
 }catch{throw new CheckpointFailure("Turnstile is unavailable. Try again later; no action has been spent.",503,"providerUnavailable")}
 if(!result||typeof result!=="object")throw new CheckpointFailure("Turnstile did not validate this challenge.",403,"proofRejected");
 const v=result as Record<string,unknown>;
 if(Array.isArray(v["error-codes"])&&v["error-codes"].some(code=>["internal-error","invalid-input-secret","missing-input-secret","bad-request"].includes(code))){
  throw new CheckpointFailure("Turnstile is unavailable. No action was spent.",503,"providerUnavailable");
 }
 // The lab can only run on localhost. Never send a member ID, vote, text or remoteip.
 const time=typeof v.challenge_ts==="string"?Date.parse(v.challenge_ts):NaN;
 if(v.success!==true||v.hostname!=="localhost"||v.action!==TURNSTILE_ACTION||v.cdata!==nonce||!Number.isFinite(time)||time>Date.now()+30000||time<Date.now()-TTL)throw new CheckpointFailure("Turnstile did not validate this scoped challenge. Reset the widget and retry.",403,"proofRejected");
}
export function verifyPuzzle(row:{puzzleA:number|null;puzzleB:number|null},response:unknown){
 if(typeof response!=="string"||! /^\s*\d{1,2}\s*$/.test(response)||row.puzzleA===null||row.puzzleB===null||Number(response)!==row.puzzleA+row.puzzleB)throw new CheckpointFailure("That answer does not match. Retry the demo puzzle.",400,"proofRejected");
}
export async function grantCheckpoint(tx:Tx,scope:CheckpointScope,provider:Exclude<CheckpointProvider,"PASSKEY">,nonce:string,secret:unknown){
 const row=await pendingCheckpoint(tx,scope,provider,nonce,secret);
 if(row.verifiedUntil&&row.verifiedUntil>new Date())return {verifiedUntil:row.verifiedUntil.toISOString()};
 const verifiedUntil=row.expiresAt;
 await tx.labParticipationCheckpoint.update({where:key(scope),data:{verifiedUntil,failedAnswers:0,retryAt:null}});
 return {verifiedUntil:verifiedUntil.toISOString()};
}

// The signed challenge and its receipt share one lifetime. Reverification
// cannot extend it. Failed assertions consume the nonce without spending a turn.
export async function completePresence(tx:Tx,scope:CheckpointScope,secret:unknown,nonce:unknown,response:unknown){
 const row=await pendingCheckpoint(tx,scope,"PASSKEY",nonce,secret);
 if(row.verifiedUntil)throw new WorkshopError("This passkey check was already completed.",409);
 const sessionId=presenceSession(secret);
 let sessionExpiry:Date;
 try{sessionExpiry=await verifyPresence(tx,scope.memberId,sessionId,row.nonce,response)}
 catch(error){
  if(!(error instanceof CheckpointFailure))throw error;
  await tx.labParticipationCheckpoint.delete({where:{nonce:row.nonce}});
  return {failure:error};
 }
 const verifiedUntil=new Date(Math.min(row.expiresAt.getTime(),sessionExpiry.getTime()));
 if(verifiedUntil<=new Date())throw new CheckpointFailure("Start a new passkey check.",409,"expired");
 await tx.labParticipationCheckpoint.update({where:{nonce:row.nonce},data:{verifiedUntil}});
 return {result:{verifiedUntil:verifiedUntil.toISOString()}};
}
