import { CheckpointCooldown } from "./observe-lab";
import { cookies, headers } from "next/headers";
import { db } from "./db";
import { demoEnabled, DEMO_HANDLES } from "./demo";
import { WorkshopError } from "./workshop";
import { LabBudgetError } from "./lab-request-budget";
export async function demoMember() {
  if (!demoEnabled()) return null;
  const handle = (await cookies()).get("humanland-demo")?.value;
  if (!handle || !DEMO_HANDLES.includes(handle as typeof DEMO_HANDLES[number])) return null;
  return db.member.findUnique({where:{handle}});
}
export async function requireDemoMember() {
  const member=await demoMember();
  if (!member) throw new WorkshopError("Choose a demo participant first.",401);
  return member;
}
export async function checkOrigin() {
  const h=await headers();
  const origin=h.get("origin");
  const host=h.get("host");
  if (!origin || !host) throw new WorkshopError("Request origin required.",403);
  try { if (new URL(origin).host !== host) throw new Error(); } catch { throw new WorkshopError("Request origin rejected.",403); }
}
export function errorResponse(error: unknown) {
  if (error instanceof LabBudgetError || error instanceof CheckpointCooldown) return Response.json({error:error.message},{status:429,headers:{"Retry-After":String(error.retryAfter),"Cache-Control":"no-store"}});
  if (error instanceof WorkshopError) return Response.json({error:error.message},{status:error.status});
  console.error("Unexpected request failure. Request details withheld.");
  return Response.json({error:"Something went wrong. Your draft is still here."},{status:500});
}
