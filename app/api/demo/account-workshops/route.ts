import {assuranceEnabled} from "@/lib/participation-assurance";
import {privateHistory} from "@/lib/private-history";
import {sendWorkshopInvitation,respondToInvitation} from "@/lib/workshop-invitations";
import { observeLab } from "@/lib/observe-lab";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { checkOrigin,errorResponse } from "@/lib/http";
import { readJsonLimited } from "@/lib/request-body";
import { getLabSession,passkeyLabConfig } from "@/lib/passkey-lab";
import { workshopEndorsement,useRoundAccessWindow,accountWorkshopCheckpointAction,createAccountWorkshop,submitAccountWorkshopContribution,advanceAccountWorkshop,extendAccountWorkshopRound,accountWorkshopPhaseAction,accountWorkshopPollAction,accountWorkshopModerationAction,reviseAccountWorkshopContribution,passAccountWorkshopRound } from "@/lib/account-workshop-lab";
import { WorkshopError } from "@/lib/workshop";
import { LAB_BUDGET_LIMITS } from "@/lib/lab-budget-policy.mjs";
import { enforceLabBudgets,spendLabBudget,workshopBudgetScope } from "@/lib/lab-request-budget";
export async function POST(request:Request){
 try {
  const {origin}=passkeyLabConfig();await checkOrigin();
  if(request.headers.get("origin")!==origin)throw new WorkshopError("Account workshop origin rejected.",403);
  const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
  // A coarse ingress allowance also counts malformed inputs before parsing.
  // Separate action budgets cannot protect against exhaustion of this shared
  // ingress allowance or the host itself; these remain local demo controls.
  await spendLabBudget(db,"lab:global:workshop-ingress",LAB_BUDGET_LIMITS.global["workshop-ingress"],60);
  // Parse only the bounded request body before choosing independent review or
  // ordinary workshop budgets. Apply limits before workshop mutations.
  const body=await readJsonLimited(request);
  // Legacy browser fixtures have no decision challenge to issue or charge.
  if(body.action==="checkpoint-decision-start"&&!assuranceEnabled())return Response.json({fixture:true},{headers:{"Cache-Control":"no-store"}});
  await enforceLabBudgets(db,secret,workshopBudgetScope(body.action),body.workshopId);
  // A second tab can change the session cookie underneath an open editor.
  // Bind a turn or ballot to the account that opened it. The action still
  // checks the session, membership and permissions inside its transaction.
  if(["submit","pass","revise-contribution","checkpoint-vote-start","poll-vote"].includes(body.action)){
   const session=await getLabSession(db,secret);
   if(!session)throw new WorkshopError("Sign in again before continuing.",401);
   if(session.handle!==body.expectedHandle)throw new WorkshopError("Account changed. Return to the original account before continuing. Nothing was submitted.",409);
  }
  if(body.action==="my-history"){
   const history=await privateHistory(db,secret,body);
   return Response.json({history},{headers:{"Cache-Control":"private, no-store"}});
  }
  if(body.action==="create") {const w=await createAccountWorkshop(db,secret,{expectedHandle:body.expectedHandle,title:body.title,question:body.question,solving:body.solving,needToKnow:body.needToKnow,success:body.success,participationChecks:body.participationChecks===true});return Response.json({ok:true,id:w.id})}
  if(body.action==="accept-invite"||body.action==="decline-invite"||body.action==="block-inviter"){
   const id=await respondToInvitation(db,secret,body);
   return Response.json({ok:true,id},{headers:{"Cache-Control":"no-store"}});
  }
  if(typeof body.workshopId!=="string")throw new WorkshopError("Workshop is required.");
  if((body.action==="submit" || body.action==="advance") && typeof body.roundId!=="string")throw new WorkshopError("Round is required.");
  if(body.action==="submit" && (typeof body.body!=="string" || typeof body.requestId!=="string"))throw new WorkshopError("Contribution and request ID are required.");
  if(body.action==="submit" && ((body.sourceUrl!=null&&typeof body.sourceUrl!=="string")||(body.replyToId!=null&&typeof body.replyToId!=="string")))throw new WorkshopError("Invalid source or response reference.");
  if(typeof body.action==="string"&&body.action.startsWith("checkpoint-")){
   const check=()=>accountWorkshopCheckpointAction(db,secret,body.workshopId,body.action,body);
   return Response.json({ok:true,...await ((body.action==="checkpoint-verify"||body.action==="checkpoint-decision-verify")?observeLab(db,"checkpoint-verify",check):check())},{headers:{"Cache-Control":"no-store"}});
  }
  if(body.action==="invite"||body.action==="withdraw-invite")await sendWorkshopInvitation(db,secret,body.workshopId,body);
  else if(body.action==="add")throw new WorkshopError("Reload and invite the participant so they can choose whether to join.",409);
  else if(body.action==="submit")await observeLab(db,"submit",()=>submitAccountWorkshopContribution(db,secret,{workshopId:body.workshopId,roundId:body.roundId,assistance:body.assistance,body:body.body,sourceUrl:body.sourceUrl,claimType:body.claimType,sourceRole:body.sourceRole,replyToId:body.replyToId,requestId:body.requestId}));
  else if(body.action==="advance")await advanceAccountWorkshop(db,secret,body.workshopId,body.roundId);
  else if(body.action==="round-access-time"){
   if(typeof body.roundId!=="string"||!body.roundId)throw new WorkshopError("Round is required.");
   await useRoundAccessWindow(db,secret,body.workshopId,body.roundId);
  }
  else if(body.action==="extend"){
   if(typeof body.roundId!=="string")throw new WorkshopError("Round is required.");
   await extendAccountWorkshopRound(db,secret,body.workshopId,body.roundId,body.reason);
  }
  else if(body.action==="pass"){
   if(typeof body.roundId!=="string"||typeof body.requestId!=="string")throw new WorkshopError("Round and request ID are required.");
   await passAccountWorkshopRound(db,secret,{workshopId:body.workshopId,roundId:body.roundId,requestId:body.requestId});
  }
  else if(body.action==="revise-contribution"){
   if(typeof body.contributionId!=="string" || typeof body.body!=="string")throw new WorkshopError("Contribution and revision are required.");
   await reviseAccountWorkshopContribution(db,secret,{workshopId:body.workshopId,contributionId:body.contributionId,assistance:body.assistance,body:body.body});
  }
  else if(body.action==="endorse"||body.action==="keep-endorsement"||body.action==="withdraw-endorsement")await workshopEndorsement(db,secret,body);
  else if(body.action==="poll-vote")await observeLab(db,"poll-vote",()=>accountWorkshopPollAction(db,secret,body.workshopId,body.action,body));
  else if(typeof body.action==="string"&&body.action.startsWith("poll-"))await accountWorkshopPollAction(db,secret,body.workshopId,body.action,body);
  else if(typeof body.action==="string"&&body.action.startsWith("moderation-"))await accountWorkshopModerationAction(db,secret,body.workshopId,body.action,body);
  else if(typeof body.action==="string")await accountWorkshopPhaseAction(db,secret,body.workshopId,body.action,body);
  else throw new WorkshopError("Unknown account workshop action.");
  return Response.json({ok:true});
 }catch(e){return errorResponse(e)}
}
