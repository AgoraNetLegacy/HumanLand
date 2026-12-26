import {demoEnabled} from "../../../../lib/demo";
import {db} from "../../../../lib/db";
import {publishedLibrary,issueUnavailable} from "../../../../lib/issues/archive";
import {issueDocument,findIssue} from "../../../../lib/issues/library";

export const dynamic="force-dynamic";

export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const versions=new URL(req.url).searchParams.getAll("edition");
  if(!demoEnabled()||versions.length!==1||!findIssue(id)||!/^[1-9]\d{0,5}$/.test(versions[0]))
    return new Response(null,{status:404});
  let file=issueDocument(id,versions[0]);
  if(!file){
    const items=await publishedLibrary(db,id).catch(issueUnavailable);
    if(!items)return new Response(null,{status:503});
    file=issueDocument(id,versions[0],items);
  }
  if(!file)return new Response(null,{status:404});
  return Response.json(file,{headers:{
    "Content-Disposition":'attachment; filename="'+file.record.id+'-v'+file.record.version+'.json"',
    "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"
  }});
}
