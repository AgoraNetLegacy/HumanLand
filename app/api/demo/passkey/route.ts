import { requireMembershipClient } from "@/lib/membership-db";
import { observeLab } from "@/lib/observe-lab";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse } from "@/lib/http";
import { readJsonLimited } from "@/lib/request-body";
import { passkeyLabConfig, startLabRegistration, finishLabRegistration, startLabAuthentication, finishLabAuthentication, endLabSession, issueLabRecoveryCode, startLabRecovery, finishLabRecovery } from "@/lib/passkey-lab";
import { activateDemoMembership, recordAttendance, issueLabInvite, redeemLabInvite, revokeLabInvite, revokeLabMembership, submitLabTurn } from "@/lib/invitation-lab";
import { WorkshopError } from "@/lib/workshop";
import { enforceLabBudgets } from "@/lib/lab-request-budget";
const challengeCookie="humanland-passkey-lab-challenge",sessionCookie="humanland-passkey-lab-session";
const cookieOptions={httpOnly:true,sameSite:"strict" as const,secure:false,path:"/"};
export async function POST(request:Request) {
 try {
  const {origin}=passkeyLabConfig();
  await checkOrigin();
  if(request.headers.get("origin")!==origin) throw new WorkshopError("Passkey Lab origin rejected.",403);
  const jar=await cookies();
  await enforceLabBudgets(db,jar.get(sessionCookie)?.value,"admission");
  const body=await readJsonLimited(request);
  if(body.action!=="logout")requireMembershipClient(db);
  if(body.action==="register-start" || body.action==="login-start") {
   const result=body.action==="register-start"?await observeLab(db,"register-start",()=>startLabRegistration(db,body.handle,body.code)):await startLabAuthentication(db,body.handle);
   jar.set(challengeCookie,result.secret,{...cookieOptions,maxAge:300});
   return Response.json({ok:true,options:result.options});
  }
  if(body.action==="recovery-start") {
   const result=await startLabRecovery(db,body.handle,body.code);jar.set(challengeCookie,result.secret,{...cookieOptions,maxAge:300});return Response.json({ok:true,options:result.options});
  }
  if(body.action==="recovery-finish") {
   await finishLabRecovery(db,jar.get(challengeCookie)?.value,body.response);jar.delete(challengeCookie);jar.delete(sessionCookie);return Response.json({ok:true});
  }
  if(body.action==="issue-recovery") {
   const code=await issueLabRecoveryCode(db,jar.get(sessionCookie)?.value);return Response.json({ok:true,code});
  }
  if(body.action==="register-finish") {
   await observeLab(db,"register-finish",()=>finishLabRegistration(db,jar.get(challengeCookie)?.value,body.response));
   jar.delete(challengeCookie);return Response.json({ok:true});
  }
  if(body.action==="login-finish") {
   const secret=await finishLabAuthentication(db,jar.get(challengeCookie)?.value,body.response);
   jar.delete(challengeCookie);jar.set(sessionCookie,secret,{...cookieOptions,maxAge:3600});
   return Response.json({ok:true});
  }
  if(body.action==="submit-turn") {
   const result=await submitLabTurn(db,jar.get(sessionCookie)?.value,body.body,body.requestId);return Response.json({ok:true,replayed:result.replayed});
  }
  if(body.action==="witness-count"){
   const result=await recordAttendance(db,jar.get(sessionCookie)?.value,body.observed);
   return Response.json({ok:true,replayed:result.replayed});
  }
  if(body.action==="activate-demo") {
   const result=await activateDemoMembership(db,jar.get(sessionCookie)?.value,body.handle);
   return Response.json({ok:true,...result});
  }
  if(body.action==="issue-invite") {
   const code=await issueLabInvite(db,jar.get(sessionCookie)?.value);return Response.json({ok:true,code});
  }
  if(body.action==="revoke-membership") {
   const result=await revokeLabMembership(db,jar.get(sessionCookie)?.value);return Response.json({ok:true,replayed:result.replayed});
  }
  if(body.action==="revoke-invite") {
   const result=await revokeLabInvite(db,jar.get(sessionCookie)?.value,body.code);return Response.json({ok:true,replayed:result.replayed});
  }
  if(body.action==="redeem-invite") {
   const result=await redeemLabInvite(db,jar.get(sessionCookie)?.value,body.code);return Response.json({ok:true,replayed:result.replayed});
  }
  if(body.action==="logout") {
   await endLabSession(db,jar.get(sessionCookie)?.value);jar.delete(sessionCookie);return Response.json({ok:true});
  }
  throw new WorkshopError("Unknown passkey lab action.");
 } catch(e){return errorResponse(e)}
}
