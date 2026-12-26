import { readJsonLimited } from "@/lib/request-body";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse, requireDemoMember } from "@/lib/http";
import { submitContribution } from "@/lib/workshop";
export async function POST(request: Request) {
 try {
  await checkOrigin();
  const member=await requireDemoMember();
  const data=await readJsonLimited(request);
  const result=await submitContribution(db,{workshopId:data.workshopId,roundId:data.roundId,memberId:member.id,assistance:data.assistance,body:data.body,sourceUrl:data.sourceUrl,claimType:data.claimType,sourceRole:data.sourceRole,replyToId:data.replyToId,requestId:data.requestId});
  return Response.json({ok:true,id:result.contribution.id,replayed:result.replayed});
 } catch(e){return errorResponse(e)}
}

export async function PATCH(request:Request) {
 try {
  await checkOrigin();
  const member=await requireDemoMember();
  const data=await readJsonLimited(request);
  const {reviseContribution}=await import("@/lib/workshop");
  const result=await reviseContribution(db,{workshopId:data.workshopId,contributionId:data.contributionId,memberId:member.id,assistance:data.assistance,body:data.body});
  return Response.json({ok:true,kind:result.kind});
 } catch(e){return errorResponse(e)}
}
