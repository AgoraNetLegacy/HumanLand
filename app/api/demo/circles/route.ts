import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { checkOrigin,errorResponse } from "@/lib/http";
import { readJsonLimited } from "@/lib/request-body";
import { passkeyLabConfig } from "@/lib/passkey-lab";
import { WorkshopError } from "@/lib/workshop";
import { LAB_BUDGET_LIMITS } from "@/lib/lab-budget-policy.mjs";
import { enforceLabBudgets,spendLabBudget } from "@/lib/lab-request-budget";
import { circleAction } from "@/lib/circles";

export async function POST(request:Request) {
  try {
    const {origin}=passkeyLabConfig();
    await checkOrigin();
    if(request.headers.get("origin")!==origin) throw new WorkshopError("Circle origin rejected.",403);
    const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
    await spendLabBudget(db,"lab:global:workshop-ingress",LAB_BUDGET_LIMITS.global["workshop-ingress"],60);
    const body=await readJsonLimited(request);
    await enforceLabBudgets(db,secret,["report","decide","appeal","resolve"].includes(body.action)?"review":"workshop");
    const result=await circleAction(db,secret,body);
    return Response.json(result,{headers:{"Cache-Control":"no-store"}});
  } catch(error) {return errorResponse(error)}
}
