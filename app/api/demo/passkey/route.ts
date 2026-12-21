import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse } from "@/lib/http";
import { readJsonLimited } from "@/lib/request-body";
import { passkeyLabConfig, startLabRegistration, finishLabRegistration, startLabAuthentication, finishLabAuthentication, endLabSession } from "@/lib/passkey-lab";
import { WorkshopError } from "@/lib/workshop";
const challengeCookie="humanland-passkey-lab-challenge",sessionCookie="humanland-passkey-lab-session";
const cookieOptions={httpOnly:true,sameSite:"strict" as const,secure:false,path:"/"};
export async function POST(request:Request) {
 try {
  const {origin}=passkeyLabConfig();
  await checkOrigin();
  if(request.headers.get("origin")!==origin) throw new WorkshopError("Passkey Lab origin rejected.",403);
  const body=await readJsonLimited(request), jar=await cookies();
  if(body.action==="register-start" || body.action==="login-start") {
   const result=body.action==="register-start"?await startLabRegistration(db,body.handle):await startLabAuthentication(db,body.handle);
   jar.set(challengeCookie,result.secret,{...cookieOptions,maxAge:300});
   return Response.json({ok:true,options:result.options});
  }
  if(body.action==="register-finish") {
   await finishLabRegistration(db,jar.get(challengeCookie)?.value,body.response);
   jar.delete(challengeCookie);return Response.json({ok:true});
  }
  if(body.action==="login-finish") {
   const secret=await finishLabAuthentication(db,jar.get(challengeCookie)?.value,body.response);
   jar.delete(challengeCookie);jar.set(sessionCookie,secret,{...cookieOptions,maxAge:3600});
   return Response.json({ok:true});
  }
  if(body.action==="logout") {
   await endLabSession(db,jar.get(sessionCookie)?.value);jar.delete(sessionCookie);return Response.json({ok:true});
  }
  throw new WorkshopError("Unknown passkey lab action.");
 } catch(e){return errorResponse(e)}
}
