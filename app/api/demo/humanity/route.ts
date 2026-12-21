import { db } from "@/lib/db";
import { checkOrigin, errorResponse, requireDemoMember } from "@/lib/http";
import { readJsonLimited } from "@/lib/request-body";
import { applyDemoHumanity, reviewDemoHumanity, resetDemoHumanity, requestDemoAppeal, decideDemoAppeal } from "@/lib/humanity-demo";
import { WorkshopError } from "@/lib/workshop";
export async function POST(request:Request) {
 try {
  await checkOrigin(); const actor=await requireDemoMember(); const body=await readJsonLimited(request);
  if(body.action==="apply") await applyDemoHumanity(db,actor.id);
  else if(body.action==="reset") await resetDemoHumanity(db,actor.id);
  else if(body.action==="appeal" && typeof body.applicationId==="string") await requestDemoAppeal(db,actor.id,body.applicationId);
  else if(body.action==="decide-appeal" && typeof body.applicationId==="string") await decideDemoAppeal(db,actor.id,body.applicationId,body.decision);
  else if(body.action==="review" && typeof body.applicationId==="string") await reviewDemoHumanity(db,actor.id,body.applicationId,body.decision);
  else throw new WorkshopError("Unknown demo action.");
  return Response.json({ok:true});
 } catch(e) { return errorResponse(e) }
}
