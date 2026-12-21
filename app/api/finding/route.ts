import { readJsonLimited } from "@/lib/request-body";
import { createPublicRecord } from "@/lib/public-record.mjs";
import { demoEnabled } from "@/lib/demo";
import { db } from "@/lib/db";
import { checkOrigin,errorResponse,requireDemoMember } from "@/lib/http";
import { preparePublication,decidePublication,publishFinding } from "@/lib/phases";
import { WorkshopError } from "@/lib/workshop";
export async function POST(request:Request) {
 try {
  await checkOrigin();const member=await requireDemoMember();const b=await readJsonLimited(request);
  if(b.action==="prepare") await preparePublication(db,{...b,memberId:member.id});
  else if(b.action==="consent") await decidePublication(db,{...b,memberId:member.id,agree:b.agree});
  else if(b.action==="publish") await publishFinding(db,{...b,memberId:member.id});
  else throw new WorkshopError("Unknown publication action.");
  return Response.json({ok:true});
 } catch(e) {return errorResponse(e)}
}
export async function GET(request:Request) {
 if(!demoEnabled()) return Response.json({error:"Demo access is unavailable."},{status:404});
 const id=new URL(request.url).searchParams.get("workshopId");
 if(!id) return Response.json({error:"Workshop is required."},{status:400});
 const workshop=await db.workshop.findUnique({where:{id},select:{title:true,question:true,findings:{orderBy:{version:"desc"},select:{version:true,summary:true,dissent:true,nextStep:true,publishedAt:true,invalidatedAt:true}}}});
 if(!workshop || !workshop.findings.length) return Response.json({error:"No public finding yet."},{status:404});
 const record={title:workshop.title,question:workshop.question,findings:workshop.findings.map(f=>({...f,publishedAt:f.publishedAt.toISOString(),invalidatedAt:f.invalidatedAt?.toISOString()??null}))};
 return Response.json(createPublicRecord(record),{headers:{"Content-Disposition":'attachment; filename="humanland-public-record.json"',"Cache-Control":"no-store"}});
}
