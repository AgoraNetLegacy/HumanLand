import { boundedResponse } from "./bounded-response.mjs";

// A direct llama-server may identify its GGUF by the absolute file path.
// Keep that identifier private to the discovered target and its local server.
const connections=new WeakMap();
function origin(){
 const value=process.env.HUMANLAND_LLAMA_PORT??"8080";
 if(!/^[1-9][0-9]{0,4}$/.test(value)||Number(value)>65535)throw Error("HUMANLAND_LLAMA_PORT must be an integer between 1 and 65535.");
 return "http://127.0.0.1:"+value;
}
export async function probeLlama(fetcher=fetch){
 const host=origin();
 const result=(message,targets=[])=>({host,message,targets});
 let response;
 try{
  response=await fetcher(host+"/v1/models",{redirect:"error",signal:AbortSignal.timeout(3000)});
 }catch{
  return result("Could not reach the local llama-server. Check its port. A llama-cli chat alone does not provide an HTTP server.");
 }
 if([401,403].includes(response.status))return result("The server requires authorization. This adapter does not send API keys.");
 if(response.status===503)return result("The model server is still loading or unavailable. Retry once it is ready.");
 if(!response.ok)return result("The model list returned HTTP "+response.status+". Check the llama-server port.");
 let list;
 try{list=await boundedResponse(response)}catch{return result("The response was invalid or exceeded 64 KiB. Check the llama-server port.")}
 if(!Array.isArray(list?.data))return result("The service did not provide a llama.cpp model list.");
 const targets=[];
 for(const item of list.data){
  if(!item||typeof item.id!=="string"||item.id.length>2048||/[\x00-\x1F\x7F]|:\/\/|cloud|remote/i.test(item.id))continue;
  if(item.owned_by!=="llamacpp"&&item.owned_by!=="llama.cpp"&&!Number.isSafeInteger(item.meta?.n_params))continue;
  const status=item.status?.value??item.status;
  if((status!==undefined&&status!=="loaded")||item.meta===null||item.remote_host||item.remote_model)continue;
  if(item.architecture?.output_modalities&&!item.architecture.output_modalities.includes("text"))continue;
  const model=item.id.split(/[\\/]/).at(-1);
  if(!model||!/^[-a-zA-Z0-9_. ()+:]{1,200}$/.test(model)||!(/qwen/i.test(model)||/qwen/i.test(item.meta?.name??"")))continue;
  const params=item.meta?.n_params;
  const is35B=/35(?:[.]0+)?[ _-]?b/i.test(model)||(Number.isSafeInteger(params)&&Math.round(params/1e9)===35);
  const target={runtime:"llamacpp",model,digest:null,is35B};
  connections.set(target,{id:item.id,host});
  targets.push(target);
 }
 return result(targets.length?"Loaded Qwen models found.":"No loaded Qwen model found. Check readiness and the model alias, for example --alias qwen-35b.",targets);
}

export async function llamaAssessment(target,system,prompt,schema,fetcher=fetch){
 const connection=connections.get(target);
 if(!connection)throw Error("Discover the loaded llama.cpp model first.");
 const response=await fetcher(connection.host+"/v1/chat/completions",{
  method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},
  signal:AbortSignal.timeout(30000),
  body:JSON.stringify({model:connection.id,stream:false,temperature:0,max_tokens:128,
   chat_template_kwargs:{enable_thinking:false},
   messages:[{role:"system",content:system},{role:"user",content:prompt}],
   response_format:{type:"json_schema",json_schema:{name:"health",strict:true,schema}}})
 });
 const data=await boundedResponse(response);
 const choice=data?.choices?.[0];
 if(choice?.message?.refusal||choice?.finish_reason==="content_filter")throw Object.assign(Error("Selection declined."),{code:"MODEL_REFUSAL"});
 if(choice?.finish_reason==="length"||choice?.message?.tool_calls?.length)throw Error("Incomplete or unexpected answer.");
 return choice?.message?.content;
}
