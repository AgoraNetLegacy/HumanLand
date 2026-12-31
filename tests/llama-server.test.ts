import { afterEach,describe,it,expect,vi } from "vitest";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { probeLlama } from "../lib/llama-server.mjs";
import { chooseQwen,discoverQwen,modelPattern } from "../lib/sentinel-patterns.mjs";

const id="/Users/private-user/Model Files/Qwen-35B-A3B-Q4_K_M.gguf";
const item={id,owned_by:"llamacpp",meta:{n_params:35100000000}};
afterEach(()=>vi.unstubAllEnvs());

describe("llama.cpp local assessment",()=>{
 it("keeps the local path private and binds the request to the discovered loopback server",async()=>{
  vi.stubEnv("HUMANLAND_LLAMA_PORT","8088");
  const matches=await discoverQwen(async (url,init)=>{
   expect(String(url)).toBe("http://127.0.0.1:8088/v1/models");
   expect(init?.redirect).toBe("error");
   return Response.json({data:[item]});
  },"llamacpp");
  const target=chooseQwen(matches);
  expect(JSON.stringify(target)).not.toContain("private-user");
  vi.stubEnv("HUMANLAND_LLAMA_PORT","9999");
  const reply=await modelPattern([{retry:8,token:"hidden"}],target,async(url,init)=>{
   expect(String(url)).toBe("http://127.0.0.1:8088/v1/chat/completions");
   expect(init?.redirect).toBe("error");
   const body=JSON.parse(String(init?.body));
   expect(body.model).toBe(id);
   expect(body.messages[1].content).not.toContain("hidden");
   expect(body.chat_template_kwargs.enable_thinking).toBe(false);
   expect(body.response_format.json_schema.schema.additionalProperties).toBe(false);
   return Response.json({choices:[{message:{content:'{"assessment":"AMBIGUOUS"}'}}]});
  });
  expect(reply).toBe("AMBIGUOUS");
 });
 it("ignores unloaded, cloud, unrelated and ambiguous model listings",async()=>{
  const probe=await probeLlama(async()=>Response.json({data:[
   {...item,status:{value:"unloaded"}},{...item,meta:null},{...item,id:"qwen-cloud"},
   {...item,id:"unrelated"},{...item,remote_host:"outside"},
   {...item,id:"qwen",status:{value:"loaded"}},{...item,id:"qwen-35b"}
  ]}));
  expect(probe.targets).toHaveLength(2);
  expect(()=>chooseQwen(probe.targets)).toThrow();
  expect(chooseQwen(probe.targets,"qwen").is35B).toBe(true);
 });
 it("rejects invalid ports and shows actionable server diagnostics",async()=>{
  const never=vi.fn();
  for(const value of ["0","8080/anything","65536","www.example.com"]){
   vi.stubEnv("HUMANLAND_LLAMA_PORT",value);
   await expect(probeLlama(never)).rejects.toThrow("PORT");
  }
  expect(never).not.toHaveBeenCalled();
  vi.stubEnv("HUMANLAND_LLAMA_PORT","8080");
  expect((await probeLlama(async()=>new Response(null,{status:401}))).message).toMatch(/authorization/);
  expect((await probeLlama(async()=>new Response(null,{status:503}))).message).toMatch(/loading/);
 });
 it("rejects tool calls, truncated answers, extra actions and fabricated targets",async()=>{
  const target=chooseQwen((await probeLlama(async()=>Response.json({data:[item]}))).targets);
  const content='{"assessment":"INSUFFICIENT"}';
  for(const choice of [{message:{content,tool_calls:[{}]}},{message:{content},finish_reason:"length"},{message:{content:'{"assessment":"AMBIGUOUS","action":"block"}'}}]){
   await expect(modelPattern([],target,async()=>Response.json({choices:[choice]}))).rejects.toThrow();
  }
  const never=vi.fn();
  await expect(modelPattern([],{...target},never)).rejects.toThrow();
  expect(never).not.toHaveBeenCalled();
 });
 it("runs the CLI against an isolated HTTP fixture and reports disagreements separately from missing answers",async()=>{
  let calls=0;
  const server=createServer(async(req,res)=>{
   res.setHeader("Content-Type","application/json");
   if(req.method==="GET"&&req.url==="/v1/models")return res.end(JSON.stringify({data:[item]}));
   if(req.method!=="POST"||req.url!=="/v1/chat/completions"){res.writeHead(404);return res.end()}
   let body="";for await(const chunk of req)body+=chunk;
   const request=JSON.parse(body);
   if(request.model!==id||JSON.parse(request.messages[1].content).windows.length!==5){res.writeHead(400);return res.end()}
   calls++;
   res.end(JSON.stringify({choices:[{message:{content:'{"assessment":"INSUFFICIENT"}'}}]}));
  });
  await new Promise<void>((resolve,reject)=>server.once("error",reject).listen(0,"127.0.0.1",resolve));
  try{
   const addr=server.address();if(!addr||typeof addr==="string")throw Error("No fixture port");
   const env={...process.env,HUMANLAND_LLAMA_PORT:String(addr.port),HUMANLAND_SENTINEL_MODEL:""};
   const run=promisify(execFile)(process.execPath,["scripts/sentinel-llama.mjs"],{env});
   await expect(run).rejects.toMatchObject({code:1,stdout:expect.stringContaining("Valid model answers 19 of 19")});
   await expect(run).rejects.toMatchObject({stdout:expect.not.stringContaining("private-user")});
   expect(calls).toBe(19);
  }finally{server.close()}
 });
});
