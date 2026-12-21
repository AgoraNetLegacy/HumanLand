import { readJsonLimited } from "@/lib/request-body";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse, requireDemoMember } from "@/lib/http";
import { createWorkshop, editFrame } from "@/lib/workshop";
export async function POST(request: Request) {
 try {await checkOrigin();const member=await requireDemoMember();const body=await readJsonLimited(request);const workshop=await createWorkshop(db,member.id,body);return Response.json({ok:true,id:workshop.id})}
 catch(e){return errorResponse(e)}
}

export async function PATCH(request: Request) {
 try {await checkOrigin();const member=await requireDemoMember();const body=await readJsonLimited(request);await editFrame(db,body.workshopId,member.id,body);return Response.json({ok:true})}
 catch(e){return errorResponse(e)}
}
