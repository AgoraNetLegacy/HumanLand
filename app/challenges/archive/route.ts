import {demoEnabled} from "../../../lib/demo";
import {db} from "../../../lib/db";
import {publishedLibrary} from "../../../lib/issues/archive";
import {preview} from "../../../lib/issues/edition";
import {maxBytes,packDirectory} from "../../../lib/issues/directory";

export const dynamic="force-dynamic";

export async function GET(request:Request){
  if(!demoEnabled()||new URL(request.url).search)return new Response(null,{status:404});
  const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
  try{
    // One query, no account, filter or private review lookup. Re-project
    // each edition before export, including nested sources and measurements.
    const issues=await publishedLibrary(db);
    const histories=issues.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(preview);
    const bundle=await packDirectory(histories);
    const body=JSON.stringify(bundle);
    if(Buffer.byteLength(body)>maxBytes)
      return new Response("This library exceeds the 4 MiB reader limit. No partial copy was exported.",{status:413,headers});
    return new Response(body,{headers:{...headers,"Content-Type":"application/json",
      "Content-Disposition":'attachment; filename="HumanLand-library-'+bundle.manifest.digest.slice(0,12)+'.json"'}});
  }catch{
    return new Response("Library unavailable. Keep your previous copy and check the local archive.",{status:503,headers});
  }
}
