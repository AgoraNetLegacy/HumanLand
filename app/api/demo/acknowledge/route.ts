import {cookies} from "next/headers";
import {db} from "@/lib/db";
import {checkOrigin,errorResponse} from "@/lib/http";
import {readJsonLimited} from "@/lib/request-body";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {WorkshopError} from "@/lib/workshop-error";
import {enforceLabBudgets} from "@/lib/lab-request-budget";
import {acknowledge} from "@/lib/useful-contributions";

export async function POST(request:Request){
  try {
    const {origin}=passkeyLabConfig();
    await checkOrigin();
    if(request.headers.get("origin")!==origin)throw new WorkshopError("Contribution origin rejected.",403);
    const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
    await enforceLabBudgets(db,secret,"acknowledge");
    await acknowledge(db,secret,await readJsonLimited(request));
    return Response.json({ok:true},{headers:{"Cache-Control":"private, no-store"}});
  } catch(error){return errorResponse(error)}
}
