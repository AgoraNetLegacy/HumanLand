import type { PrismaClient } from "@prisma/client";
import { WorkshopError } from "./workshop-error";
import { countOutcome } from "./sentinel-outcomes.mjs";

type Operation="register-start"|"register-finish"|"checkpoint-verify"|"submit"|"poll-vote";
export class CheckpointFailure extends WorkshopError {
 constructor(message:string,status:number,public readonly signal:"expired"|"wrongScope"|"proofRejected"|"providerUnavailable"|"cooldown"){
  super(message,status);
 }
}
export class CheckpointCooldown extends CheckpointFailure {
 constructor(public readonly retryAfter:number,triggered=false){
  super("Too many incorrect answers. Try this check again in "+retryAfter+" seconds. No turn or vote was spent.",429,triggered?"proofRejected":"cooldown");
 }
}
// Called after the route budgets. This adapter accepts just the operation
// and its typed result. No body, credential or actor goes into the buffer.
export async function observeLab<T>(db:PrismaClient,op:Operation,run:()=>Promise<T>):Promise<T>{
 try{
  const result=await run();
  const replay=result&&typeof result==="object"&&"replayed" in result&&result.replayed===true;
  countOutcome(db,replay?"retry":op==="register-start"?"registrationStarted":
   op==="register-finish"?"registered":op==="checkpoint-verify"?"proofAccepted":"actionAccepted");
  // Subsets of proofAccepted, based only on the completed server verifier.
  if(!replay&&op==="checkpoint-verify"&&result&&typeof result==="object"&&"verifiedBy" in result){
   if(result.verifiedBy==="combined")countOutcome(db,"combinedAccepted");
   if(result.verifiedBy==="turnstile")countOutcome(db,"turnstileAccepted");
  }
  return result;
 }catch(error){
  if(error instanceof CheckpointFailure)countOutcome(db,error.signal);
  else if(error instanceof WorkshopError){
   if(error.status===428)countOutcome(db,"freshnessRequired");
   if(op==="register-start"&&[403,409].includes(error.status))countOutcome(db,"registrationRejected");
   if(op==="checkpoint-verify"&&error.status===503)countOutcome(db,"providerUnavailable");
  }
  throw error;
 }
}
