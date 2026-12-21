import { readJsonLimited } from "@/lib/request-body";
import { db } from "@/lib/db";
import { checkOrigin, errorResponse, requireDemoMember } from "@/lib/http";
import { addDemoParticipant } from "@/lib/workshop";

export async function POST(request:Request) {
  try {
    await checkOrigin();
    const actor = await requireDemoMember();
    const { workshopId, handle } = await readJsonLimited(request);
    if (typeof workshopId !== "string" || typeof handle !== "string") return Response.json({error:"Choose a workshop and participant."},{status:400});
    await addDemoParticipant(db, workshopId, actor.id, handle);
    return Response.json({ok:true});
  } catch (e) { return errorResponse(e); }
}
