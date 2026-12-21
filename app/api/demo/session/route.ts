import { readJsonLimited } from "@/lib/request-body";
import { cookies } from "next/headers";
import { demoEnabled, DEMO_HANDLES } from "@/lib/demo";
import { checkOrigin, errorResponse } from "@/lib/http";
export async function POST(request: Request) {
  try {
    if (!demoEnabled()) return Response.json({error:"Demo access is unavailable."},{status:404});
    await checkOrigin();
    const {handle}=await readJsonLimited(request);
    if (!DEMO_HANDLES.includes(handle)) return Response.json({error:"Unknown demo participant."},{status:400});
    (await cookies()).set("humanland-demo",handle,{httpOnly:true,sameSite:"strict",secure:false,path:"/",maxAge:3600});
    return Response.json({ok:true});
  } catch(e){return errorResponse(e)}
}
export async function DELETE() {
  try { await checkOrigin(); (await cookies()).delete("humanland-demo"); return Response.json({ok:true}); }
  catch(e){return errorResponse(e)}
}
