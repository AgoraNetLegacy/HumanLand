import {createHash} from "node:crypto";
import type {Prisma,PrismaClient} from "@prisma/client";
import {protectedDecision,type DecisionArea} from "./decision-policy";
import {assuranceEnabled} from "./participation-assurance";
import {completePresence,configuredCheckpointProvider,issueCheckpoint,pendingCheckpoint,
 requireCheckpoint,turnstileConfig,verifyTurnstile,type CheckpointScope} from "./participation-checkpoints";
import {presenceSession} from "./passkey-presence";
import {lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {ensureMember} from "./community-access";
import {lockWorkshop} from "./locking";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Input=Record<string,unknown>;

// Hash exactly the JSON sent twice, including decision, version, target and account.
// A changed field order simply requires another check. Never store the payload.
function decisionScope(area:DecisionArea,workshopId:string,memberId:string,input:Input){
 const sitekey=configuredCheckpointProvider()==="TURNSTILE"?turnstileConfig().sitekey:null;
 const scopeId=createHash("sha256").update(JSON.stringify([area,sitekey,input])).digest("hex");
 const scope:CheckpointScope={workshopId,memberId,kind:"DECISION",scopeId};
 return {sitekey,scope};
}

export async function requireDecision(tx:Tx,secret:unknown,area:DecisionArea,workshopId:string,
 memberId:string,action:unknown,input:Input){
 if(!protectedDecision(area,action)||!assuranceEnabled())return;
 if(input.action!==action||input.workshopId!==workshopId)throw new WorkshopError("Check this decision again.",428);
 await requireCheckpoint(tx,decisionScope(area,workshopId,memberId,input).scope,"PASSKEY",secret);
}

export async function decisionCheck(db:PrismaClient,secret:unknown,workshopId:string,body:Input){
 passkeyLabConfig();
 const {area,decision,nonce}=body;
 if((area!=="workshop"&&area!=="project")||!decision||typeof decision!=="object"||Array.isArray(decision))
  throw new WorkshopError("Choose a decision.");
 const input=decision as Input;
 if(input.workshopId!==workshopId||!protectedDecision(area,input.action))throw new WorkshopError("Unknown decision.");
 if(!assuranceEnabled())return {fixture:true};
 const resolve=async(tx:Tx)=>{
  await lockWorkshop(tx,workshopId);
  const accountId=await lockLabSession(tx,secret);
  const memberId=await ensureMember(tx,accountId);
  const account=await tx.passkeyLabAccount.findUniqueOrThrow({where:{id:accountId},select:{handle:true}});
  if(account.handle!==(area==="project"?input.handle:input.expectedHandle))throw new WorkshopError("Account changed. Reload before continuing.",409);
  const participant=await tx.workshopMember.findFirst({where:{workshopId,memberId,workshop:{passkeyLabWorkshop:{isNot:null}}}});
  if(!participant)throw new WorkshopError("Join this workshop first.",403);
  return decisionScope(area,workshopId,memberId,input);
 };
 if(body.action==="checkpoint-decision-start")return db.$transaction(async tx=>{
  const {scope,sitekey}=await resolve(tx);
  // Bound storage and invalidate earlier prompts, including in another tab.
  await tx.labParticipationCheckpoint.deleteMany({where:{sessionId:presenceSession(secret),kind:"DECISION"}});
  return {...await issueCheckpoint(tx,scope,"PASSKEY",secret),sitekey};
 });
 if(body.action!=="checkpoint-decision-verify")throw new WorkshopError("Unknown check.");
 const pending=await db.$transaction(async tx=>{
  const {scope,sitekey}=await resolve(tx);
  const row=await pendingCheckpoint(tx,scope,"PASSKEY",nonce,secret);
  if(row.verifiedUntil)throw new WorkshopError("Already confirmed.",409);
  return {sitekey,nonce:row.nonce};
 });
 // Never hold locks during Siteverify. Recheck policy, session and scope afterwards.
 if(pending.sitekey)await verifyTurnstile(body.token,pending.nonce);
 const result=await db.$transaction(async tx=>{
  const {scope,sitekey}=await resolve(tx);
  if(sitekey!==pending.sitekey)throw new WorkshopError("Policy changed. Retry.",409);
  return completePresence(tx,scope,secret,nonce,body.assertion);
 });
 if(result.failure)throw result.failure;
 return {...result.result,verifiedBy:pending.sitekey?"combined":"passkey"};
}
