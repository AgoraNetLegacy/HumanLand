import {demoEnabled} from "../demo";
import {db} from "../db";
import {publishedLibrary} from "./archive";
import {preview} from "./edition";
import {maxBytes,packDirectory} from "./directory";

import {referenceFor} from "./recovery";
import {renderReader} from "./offline-reader";

export async function downloadLibrary(request:Request,kind:"json"|"html"){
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
    if(kind==="html"){
      const collection=new Map(histories.map(files=>[files[0].record.id,files]));
      return new Response(renderReader(collection,referenceFor(collection)),{headers:{
        ...headers,"Content-Type":"text/html; charset=utf-8",
        "Content-Disposition":'attachment; filename="HumanLand-reader-'+bundle.manifest.digest.slice(0,12)+'.html"',
        "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
      }});
    }
    return new Response(body,{headers:{...headers,"Content-Type":"application/json",
      "Content-Disposition":'attachment; filename="HumanLand-library-'+bundle.manifest.digest.slice(0,12)+'.json"'}});
  }catch{
    return new Response("Library unavailable. Keep your previous copy and check the local archive.",{status:503,headers});
  }
}
