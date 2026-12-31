import {demoEnabled} from "../../../../lib/demo";
import {passkeyLabConfig} from "../../../../lib/passkey-lab";
import {readJsonLimited} from "../../../../lib/request-body";
import {helpTerms,searchHelp} from "../../../../lib/help";
import {probeLlama,llamaAssessment} from "../../../../lib/llama-server.mjs";

let busy=false, next=0;
const empty=(status:number)=>new Response(null,{status});
export async function POST(request:Request){
  if(!demoEnabled()||process.env.HUMANLAND_HELP_QWEN!=="1")return empty(404);
  const {origin}=passkeyLabConfig();
  if(request.headers.get("origin")!==origin||request.headers.get("host")!==new URL(origin).host)return empty(403);
  if(request.headers.get("content-type")!=="application/json")return empty(415);
  const body=await readJsonLimited(request).catch(()=>null);
  const terms=body?.terms;
  if(!Array.isArray(terms)||Object.keys(body).length!==1||!terms.length||terms.length>10||
    terms.some(w=>typeof w!=="string"||helpTerms(w)[0]!==w))return empty(400);
  if(busy||Date.now()<next)return empty(429);
  busy=true;
  try{
    const candidates=searchHelp(terms.join(" ")).map(({id,question})=>({id,question}));
    const {targets}=await probeLlama();
    if(!targets.length)return empty(503);
    const schema={type:"object",additionalProperties:false,required:["id"],
      properties:{id:{type:"string",enum:["none",...candidates.map(a=>a.id)]}}};
    const raw=await llamaAssessment(targets[0],"Select the closest help question for the keywords. Use none when uncertain.",
      JSON.stringify({terms,candidates}),schema);
    const result=JSON.parse(raw);
    if(!result||Object.keys(result).length!==1||!candidates.some(a=>a.id===result.id))return empty(204);
    return Response.json({id:result.id},{headers:{"Cache-Control":"no-store"}});
  }catch{return empty(503)}
  finally{busy=false;next=Date.now()+1500}
}
