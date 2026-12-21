import { readJsonLimited } from "@/lib/request-body";
import { db } from "@/lib/db";
import { checkOrigin,errorResponse,requireDemoMember } from "@/lib/http";
import { proposeReview,reviseReview,addChallenge,resolveChallenge,approveReview,finishChallengeDemo,reopenPhase } from "@/lib/phases";
import { WorkshopError } from "@/lib/workshop";
export async function POST(request:Request) {
 try {
  await checkOrigin();const member=await requireDemoMember();const b=await readJsonLimited(request);
  if(b.action==="propose") await proposeReview(db,{...b,memberId:member.id});
  else if(b.action==="revise") await reviseReview(db,{...b,memberId:member.id});
  else if(b.action==="challenge") await addChallenge(db,{...b,memberId:member.id});
  else if(b.action==="resolve") await resolveChallenge(db,{...b,memberId:member.id,preserve:b.preserve===true});
  else if(b.action==="approve") await approveReview(db,{...b,memberId:member.id});
  else if(b.action==="finish-demo") await finishChallengeDemo(db,{...b,memberId:member.id});
  else if(b.action==="reopen") await reopenPhase(db,{...b,memberId:member.id});
  else throw new WorkshopError("Unknown review action.");
  return Response.json({ok:true});
 } catch(e) {return errorResponse(e)}
}
