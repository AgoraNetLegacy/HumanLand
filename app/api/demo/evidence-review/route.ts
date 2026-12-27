import {cookies} from "next/headers";
import {db} from "@/lib/db";
import {checkOrigin,errorResponse} from "@/lib/http";
import {readJsonLimited} from "@/lib/request-body";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {WorkshopError} from "@/lib/workshop-error";
import {LAB_BUDGET_LIMITS} from "@/lib/lab-budget-policy.mjs";
import {enforceLabBudgets,spendLabBudget} from "@/lib/lab-request-budget";
import {evidenceAction} from "@/lib/investigations/review";

export async function POST(request:Request){
  try{
    const {origin}=passkeyLabConfig();
    await checkOrigin();
    if(request.headers.get("origin")!==origin)throw new WorkshopError("Review origin rejected.",403);
    const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
    await spendLabBudget(db,"lab:global:workshop-ingress",LAB_BUDGET_LIMITS.global["workshop-ingress"],60);
    const input=await readJsonLimited(request);
    await enforceLabBudgets(db,secret,"review");
    const result=await evidenceAction(db,secret,input);
    return Response.json(result,{headers:{"Cache-Control":"private, no-store"}});
  }catch(error){return errorResponse(error)}
}
