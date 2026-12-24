import {demoEnabled} from "../../../../lib/demo";
import {issueDocument} from "../../../../lib/issues/library";

export const dynamic="force-dynamic";

export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const versions=new URL(req.url).searchParams.getAll("edition");
  const file=demoEnabled()&&versions.length===1&&issueDocument(id,versions[0]);
  if(!file)return new Response(null,{status:404});
  return Response.json(file,{headers:{
    "Content-Disposition":'attachment; filename="'+file.record.id+'-v'+file.record.version+'.json"',
    "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"
  }});
}
