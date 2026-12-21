import { readJsonLimited } from "@/lib/request-body";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse, requireDemoMember } from "@/lib/http";
import { advanceRound } from "@/lib/workshop";
export async function POST(request: Request) {
 try {await checkOrigin();const member=await requireDemoMember();const body=await readJsonLimited(request);const round=await advanceRound(db,body.workshopId,member.id,body.roundId);return Response.json({ok:true,roundId:round.id})}
 catch(e){return errorResponse(e)}
}
