import {describe,it,expect,vi} from "vitest";
import { assessOutcomes,cleanWindows,countOutcome,flushOutcomes } from "../lib/sentinel-outcomes.mjs";
import { discoverQwen,chooseQwen,modelPattern,evaluatePatterns,patternCases } from "../lib/sentinel-patterns.mjs";
import { buildSentinelReport } from "../lib/sentinel.mjs";
import { verifyTurnstile } from "../lib/participation-checkpoints";
import { CheckpointCooldown } from "../lib/observe-lab";
import { errorResponse } from "../lib/http";
describe("aggregate outcome triage",()=>{
 it("recognizes the fixture policy while refusing to infer motives from successful or failed requests",async()=>{
  expect(await evaluatePatterns()).toMatchObject({cases:19,matched:19,missedReview:0,missedOutage:0,falseEscalations:0});
  const rows=patternCases();
  for(const [a,b] of [[2,3],[11,12]]){
   expect(rows[a].windows).toEqual(rows[b].windows);
   expect(assessOutcomes(rows[a].windows)).toEqual(assessOutcomes(rows[b].windows));
  }
 });
 it("keeps outcomes from unrelated channels separate and allows old alerts to expire",()=>{
  const bad={proofRejected:9},good={proofAccepted:45};
  expect(assessOutcomes([bad,{},bad]).assessment).toBe("REVIEW_FAILURES");
  expect(assessOutcomes([good,{},bad,bad]).assessment).toBe("SUCCESSFUL_SURGE");
  expect(assessOutcomes([{...bad,sampleLoss:1},bad]).assessment).toBe("INSUFFICIENT");
  expect(assessOutcomes([{...bad,providerUnavailable:1},bad]).flags).toEqual(["PROVIDER_HEALTH"]);
  expect(assessOutcomes([{...bad,proofAccepted:5},bad]).assessment).toBe("AMBIGUOUS");
 });
 it("bounds input and strips unapproved fields",()=>{
  expect(()=>cleanWindows(Array(6).fill({}))).toThrow();
  for(const retry of [1.2,-1,10001,NaN,"10"])expect(()=>cleanWindows([{retry}])).toThrow();
  const r=buildSentinelReport([],new Date(),[{handle:"private-value",wrongScope:8},{},{wrongScope:8}]);
  expect(JSON.stringify(r)).not.toContain("private-value");
  expect(r.findings.map(f=>f.id)).toContain("outcome-SCOPE");
 });
 it("bounds batches and suppresses database write errors",async()=>{
  const writer=vi.fn().mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(1);
  const db={$executeRaw:writer};
  countOutcome(db,"user:fake");await flushOutcomes(db);expect(writer).not.toHaveBeenCalled();
  for(let i=0;i<20000;i++)countOutcome(db,"retry");
  await flushOutcomes(db);expect(writer).toHaveBeenCalledTimes(1);
  countOutcome(db,"registered");await flushOutcomes(db);
  expect(writer).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(writer.mock.calls[1])).toContain("sampleLoss");
 });
 it("returns a retry header scoped to the rejected checkpoint",()=>{
  const response=errorResponse(new CheckpointCooldown(9));
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("9");
  expect(response.headers.get("cache-control")).toBe("no-store");
 });
 it("attributes Turnstile configuration or service errors to service health",async()=>{
  vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","fictional");
  vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","fictional");
  try{
   for(const code of ["internal-error","invalid-input-secret","missing-input-secret","bad-request"]){
    await expect(verifyTurnstile("fictional","nonce",async()=>Response.json({success:false,"error-codes":[code]}))).rejects.toMatchObject({status:503,signal:"providerUnavailable"});
   }
  }finally{vi.unstubAllEnvs()}
 });
});
describe("local Qwen shadow evaluation",()=>{
 it("discovers only running models and requires an unambiguous choice",async()=>{
  const found=await discoverQwen(async url=>Response.json({models:String(url).endsWith("/ps")?
   [{name:"qwen-local:35b"},{name:"qwen:cloud"},{name:"qwen-other",remote_host:"external"},{name:"other:35b"}]:
   [{key:"qwen/small",loaded_instances:[{id:"qwen/small"}]},{key:"qwen/unloaded",loaded_instances:[]}]}));
  expect(found.map(x=>x.model)).toEqual(["qwen-local:35b","qwen/small"]);
  expect(chooseQwen(found).runtime).toBe("ollama");
  expect(chooseQwen(found,"qwen/small").runtime).toBe("lmstudio");
  expect(()=>chooseQwen([...found,...found])).toThrow();
  expect(()=>chooseQwen([])).toThrow();
 });
 it("keeps prompts on loopback and excludes raw data, scenario labels and baseline decisions",async()=>{
  for(const runtime of ["ollama","lmstudio"]){
   const answer=JSON.stringify({assessment:"INSUFFICIENT"});
   const fetcher:typeof fetch=async(url,init)=>{
    expect(String(url)).toBe(runtime==="ollama"?"http://127.0.0.1:11434/api/generate":"http://127.0.0.1:1234/v1/chat/completions");
    expect(init?.redirect).toBe("error");
    const body=JSON.parse(String(init?.body));
    expect(body.keep_alive).toBeUndefined();
    const payload=JSON.parse(body.prompt??body.messages[1].content);
    expect(payload).toEqual({windows:cleanWindows([{retry:4}])});
    return Response.json(runtime==="ollama"?{response:answer}:{choices:[{message:{content:answer}}]});
   };
   expect(await modelPattern([{retry:4,body:"sensitive",vote:"secret",expected:"AMBIGUOUS"}],{runtime,model:"qwen:35b"},fetcher)).toBe("INSUFFICIENT");
  }
 });
 it("rejects arbitrary actions, cloud tags, redirect targets and malformed model labels",async()=>{
  for(const payload of [{assessment:"BAN"},{assessment:"AMBIGUOUS",action:"ban"}]){
   await expect(modelPattern([],{runtime:"ollama",model:"qwen"},async()=>Response.json({response:JSON.stringify(payload)}))).rejects.toThrow();
  }
  const never=vi.fn();
  for(const target of [{runtime:"http://example.test",model:"qwen"},{runtime:"ollama",model:"qwen-cloud"}])await expect(modelPattern([],target,never)).rejects.toThrow();
  expect(never).not.toHaveBeenCalled();
 });
});
