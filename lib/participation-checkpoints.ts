import { CheckpointFailure } from "./observe-lab";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { WorkshopError } from "./workshop";

export type CheckpointProvider = "PUZZLE" | "TURNSTILE";
export type CheckpointKind = "ROUND" | "POLL";
export type CheckpointScope = {workshopId:string;memberId:string;kind:CheckpointKind;scopeId:string};
type Tx=Prisma.TransactionClient;
const TTL=5*60*1000;
const TURNSTILE_ACTION="humanland_checkpoint";

// This is a lab provider choice, frozen when the workshop/poll is created.
export function configuredCheckpointProvider():CheckpointProvider{
 const mode=process.env.HUMANLAND_CHECKPOINT_PROVIDER||"PUZZLE";
 if(mode==="PUZZLE")return mode;
 if(mode==="TURNSTILE"){turnstileConfig();return mode}
 throw new WorkshopError("Invalid checkpoint provider configuration.",503);
}
function turnstileConfig(){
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
 if(provider==="PUZZLE"||provider==="TURNSTILE")return provider;
 throw new WorkshopError("Checkpoint provider is unavailable.",503);
}
function key(scope:CheckpointScope){return {workshopId_memberId_kind_scopeId:scope}}
export async function checkpointState(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider|null){
 if(!provider)return null;
 const row=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 return {provider,verifiedUntil:row?.provider===provider&&row.verifiedUntil&&row.verifiedUntil>new Date()?row.verifiedUntil.toISOString():null};
}
export async function requireCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider|null){
 if(!provider)return;
 const state=await checkpointState(tx,scope,provider);
 if(!state?.verifiedUntil)throw new WorkshopError("Complete the fresh participation check for this action first.",428);
}
export async function issueCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider){
 const sitekey=provider==="TURNSTILE"?turnstileConfig().sitekey:null;
 const now=new Date(),existing=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 // Live challenges stay stable through refresh/retry. A live receipt is not reset.
 const row=existing&&existing.provider===provider&&(existing.expiresAt>now||(existing.verifiedUntil&&existing.verifiedUntil>now))?existing:
 await tx.labParticipationCheckpoint.upsert({where:key(scope),create:{...scope,provider,nonce:randomBytes(24).toString("base64url"),puzzleA:provider==="PUZZLE"?randomInt(2,20):null,puzzleB:provider==="PUZZLE"?randomInt(2,20):null,expiresAt:new Date(now.getTime()+TTL)},update:{provider,nonce:randomBytes(24).toString("base64url"),puzzleA:provider==="PUZZLE"?randomInt(2,20):null,puzzleB:provider==="PUZZLE"?randomInt(2,20):null,expiresAt:new Date(now.getTime()+TTL),verifiedUntil:null,failedAnswers:0,retryAt:null}});
 return {provider,nonce:row.nonce,expiresAt:row.expiresAt.toISOString(),verifiedUntil:row.verifiedUntil&&row.verifiedUntil>now?row.verifiedUntil.toISOString():null,prompt:provider==="PUZZLE"?`What is ${row.puzzleA} + ${row.puzzleB}?`:null,sitekey,action:TURNSTILE_ACTION};
}
export async function pendingCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider,nonce:unknown){
 if(typeof nonce!=="string"||! /^[A-Za-z0-9_-]{32}$/.test(nonce))throw new WorkshopError("Start a participation check first.",400);
 const row=await tx.labParticipationCheckpoint.findUnique({where:key(scope)});
 if(!row||row.provider!==provider||row.nonce!==nonce)throw new CheckpointFailure("This challenge does not belong to this action.",403,"wrongScope");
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
export async function grantCheckpoint(tx:Tx,scope:CheckpointScope,provider:CheckpointProvider,nonce:string){
 const row=await pendingCheckpoint(tx,scope,provider,nonce);
 if(row.verifiedUntil&&row.verifiedUntil>new Date())return {verifiedUntil:row.verifiedUntil.toISOString()};
 const verifiedUntil=new Date(Date.now()+TTL);
 await tx.labParticipationCheckpoint.update({where:key(scope),data:{verifiedUntil,failedAnswers:0,retryAt:null}});
 return {verifiedUntil:verifiedUntil.toISOString()};
}
