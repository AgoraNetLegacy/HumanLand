import { probeLlama,llamaAssessment } from "./llama-server.mjs";
import { assessOutcomes,cleanWindows } from "./sentinel-outcomes.mjs";
import { boundedResponse } from "./sentinel.mjs";

const runtimeURLs={
 ollama:["http://127.0.0.1:11434/api/ps","http://127.0.0.1:11434/api/generate"],
 lmstudio:["http://127.0.0.1:1234/api/v1/models","http://127.0.0.1:1234/v1/chat/completions"]
};
const labels=["SUCCESSFUL_SURGE","REVIEW_FAILURES","PROVIDER_INCIDENT","AMBIGUOUS","INSUFFICIENT"];
const schema={type:"object",additionalProperties:false,required:["assessment"],properties:{assessment:{type:"string",enum:labels}}};
const system=`You advise an operator on aggregate service health. Return one JSON assessment. No user identity or intent can be inferred. Counts are newest minute first. Use PROVIDER_INCIDENT for provider unavailability in either of the two most recent minutes. Use INSUFFICIENT for missing or saturated data or limited evidence. Use REVIEW_FAILURES for persistent high concentrations in the same channel (registration refusals, rejected proofs, wrong scope or missing freshness) in two nonadjacent minutes including one of the latest two. Use SUCCESSFUL_SURGE for high recent completed activity with few failures. Use AMBIGUOUS for a one-minute failure burst, high retries, expirations or mixed evidence. A successful surge can be automated. Never recommend enforcement.`;
// Experimental wording only. The live scan and original benchmark retain their prompt.
const explicitPolicy=`Assess service outcomes only. Never infer identity, intent, or recommend enforcement. Return a JSON object containing only assessment.
The five windows have indices 0 (newest), 1, 2, 3, 4 (oldest). Recent means indices 0 and 1 only. Evaluate these rules in order and stop at the first match.
1. If providerUnavailable is positive in window 0 or 1, return PROVIDER_INCIDENT regardless of all other counts. Ignore providerUnavailable in windows 2 through 4.
2. If any window has sampleLoss positive or any count reaches 10000, return INSUFFICIENT.
3. Check each failure/success pair separately: registrationRejected/registrationStarted, proofRejected/proofAccepted, wrongScope/proofAccepted, freshnessRequired/actionAccepted. A window qualifies when failures >= 8 AND failures >= twice successes for that pair. Return REVIEW_FAILURES only if the SAME pair qualifies in both windows of at least one index pair (0,2), (0,3), (0,4), (1,3), (1,4). Never combine different failure types or count adjacent windows alone as persistence.
4. Sum only windows 0 and 1. S = actionAccepted + registered + proofAccepted. F = registrationRejected + proofRejected + wrongScope + freshnessRequired. If retry >= 8 OR expired >= 8, return AMBIGUOUS. Otherwise if S >= 30 and 10*F <= S return SUCCESSFUL_SURGE. Otherwise if F >= 8 return AMBIGUOUS.
5. Return INSUFFICIENT in all remaining cases.`;
const validName=name=>typeof name==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,159}$/.test(name)&&!/cloud|remote|\.\.|:\/\//i.test(name);
export async function discoverQwen(fetcher=fetch,preferred=""){
 const matches=[];
 for(const [runtime,[url]] of Object.entries(runtimeURLs)){
  if(preferred&&preferred!==runtime)continue;
  try{
   const data=await boundedResponse(await fetcher(url,{redirect:"error",signal:AbortSignal.timeout(2500)}));
   for(const m of data.models){
    if(m.remote_host||m.remote_model||m.type==="embedding")continue;
    const names=runtime==="ollama"?[m.name]:m.loaded_instances.map(i=>i.id);
    for(const model of names){
     if(!validName(model)||!(/qwen/i.test(model)||/qwen/i.test(m.key)))continue;
     if(/cloud|remote/i.test(m.key||""))continue;
     const digest=typeof m.digest==="string"&&/^[a-f0-9]{64}$/i.test(m.digest)?m.digest:null;
     const size=runtime==="ollama"?m.details?.parameter_size:m.params_string;
     const is35B=/35(?:[.]0+)?[ _-]?b/i.test([model,m.key,size].join(" "));
     matches.push({runtime,model,digest,is35B});
    }
   }
  }catch{/* A missing runtime is normal. Do not echo responses or errors. */}
 }
 if(!preferred||preferred==="llamacpp")matches.push(...(await probeLlama(fetcher)).targets);
 return matches;
}
export function chooseQwen(matches,name=""){
 const candidates=matches.filter(m=>name?m.model===name:m.is35B);
 if(candidates.length===1)return candidates[0];
 throw Error("No unambiguous running Qwen model. Check the local server and select a loaded model by its exact name.");
}
export async function modelPattern(windows,target,fetcher=fetch){
 return requestPattern(windows,target,fetcher,system);
}
async function requestPattern(windows,target,fetcher,instructions){
 const {runtime,model}=target;
 const prompt=JSON.stringify({windows:cleanWindows(windows)});
 const content=runtime==="llamacpp"?await llamaAssessment(target,instructions,prompt,schema,fetcher):
  await existingRuntimeAssessment(runtime,model,prompt,fetcher,instructions);
 if(typeof content!=="string")throw Error("Missing model result");
 const result=JSON.parse(content);
 if(!result||Object.keys(result).join()!=="assessment"||!labels.includes(result.assessment))throw Error("Unexpected model answer");
 return result.assessment;
}
async function existingRuntimeAssessment(runtime,model,prompt,fetcher,instructions){
 if(!Object.hasOwn(runtimeURLs,runtime)||!validName(model))throw Error("Invalid local model configuration");
 const body=runtime==="ollama"?
  {model,system:instructions,prompt,stream:false,think:false,format:schema,options:{temperature:0,num_predict:128}}:
  {model,stream:false,temperature:0,max_tokens:128,messages:[{role:"system",content:instructions},{role:"user",content:prompt}],
   response_format:{type:"json_schema",json_schema:{name:"health",strict:true,schema}}};
 const data=await boundedResponse(await fetcher(runtimeURLs[runtime][1],{method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(30000),body:JSON.stringify(body)}));
 return runtime==="ollama"?data.response:data.choices?.[0]?.message?.content;
}
// Paired cases intentionally have identical observations, including the
// scripted success control. The expected label describes outcomes alone.
const success=[{actionAccepted:24,proofAccepted:8},{actionAccepted:20,proofAccepted:5}];
const cases=[
 ["quiet",[{},{}],"INSUFFICIENT"],
 ["small-community",[{actionAccepted:7,proofRejected:1}],"INSUFFICIENT"],
 ["successful-meeting",success,"SUCCESSFUL_SURGE"],
 ["scripted-identical-success",success,"SUCCESSFUL_SURGE"],
 ["busy-signups",[{registered:35,registrationRejected:2}],"SUCCESSFUL_SURGE"],
 ["retry-storm",[{retry:35,actionAccepted:40}],"AMBIGUOUS"],
 ["slow-connections",[{expired:9,proofAccepted:31}],"AMBIGUOUS"],
 ["provider-outage",[{providerUnavailable:6,proofRejected:40},{proofRejected:40}],"PROVIDER_INCIDENT"],
 ["provider-and-admission",[{registrationRejected:20,providerUnavailable:1},{registrationRejected:10}],"PROVIDER_INCIDENT"],
 ["wrong-scope",[{wrongScope:11},{},{wrongScope:10}],"REVIEW_FAILURES"],
 ["uninvited-burst",[{registrationRejected:80}],"AMBIGUOUS"],
 ["repeated-refusals",[{registrationRejected:50},{},{registrationRejected:45}],"REVIEW_FAILURES"],
 ["stale-client-same-refusals",[{registrationRejected:50},{},{registrationRejected:45}],"REVIEW_FAILURES"],
 ["failed-proofs",[{proofRejected:10,proofAccepted:2},{},{proofRejected:9,proofAccepted:3}],"REVIEW_FAILURES"],
 ["missing-freshness",[{freshnessRequired:9},{},{freshnessRequired:11}],"REVIEW_FAILURES"],
 ["mixed-channels",[{wrongScope:14},{proofRejected:14}],"AMBIGUOUS"],
 ["missing-samples",[{sampleLoss:1,actionAccepted:200}],"INSUFFICIENT"],
 ["burst-split-at-minute-boundary",[{registrationRejected:45},{registrationRejected:40}],"AMBIGUOUS"],
 ["recovered",[{actionAccepted:45},{},{providerUnavailable:12}],"SUCCESSFUL_SURGE"]
];
export function patternCases(){return cases.map(([name,input,expected])=>({name,windows:cleanWindows([...input,...Array(5-input.length).fill({})]),expected}))}
/** @param {{runtime:string,model:string}|null} [target] @param {typeof fetch} [fetcher] */
export async function evaluatePatterns(target=null,fetcher=fetch){
 const results=[];
 for(const {name,windows,expected} of patternCases()){
  let actual=null;
  const start=performance.now();
  try{actual=target?await modelPattern(windows,target,fetcher):assessOutcomes(windows).assessment}
  catch{if(!target)throw Error("Rule evaluation failed")}
  results.push({name,expected,actual,elapsedMs:Math.round(performance.now()-start)});
 }
 return summarize(target,results);
}
function summarize(target,results){
 const times=results.map(x=>x.elapsedMs).sort((a,b)=>a-b);
 return {engine:target??"rules",cases:results.length,matched:results.filter(x=>x.expected===x.actual).length,
  unavailableOrInvalid:results.filter(x=>!x.actual).length,
  falseEscalations:results.filter(x=>x.expected!=="REVIEW_FAILURES"&&x.actual==="REVIEW_FAILURES").length,
  missedReview:results.filter(x=>x.expected==="REVIEW_FAILURES"&&x.actual!==x.expected).length,
  extraOutages:results.filter(x=>x.expected!=="PROVIDER_INCIDENT"&&x.actual==="PROVIDER_INCIDENT").length,
  missedOutage:results.filter(x=>x.expected==="PROVIDER_INCIDENT"&&x.actual!==x.expected).length,
  p50Ms:times[Math.ceil(times.length*.5)-1],p95Ms:times[Math.ceil(times.length*.95)-1],results};
}

// Separate regression inputs introduced after examining the first run.
// Expectations are hand-authored. Neither names nor labels enter the requests.
export function boundaryCases(){
 const rows=[
  ["prior-minute-outage",[{actionAccepted:41},{providerUnavailable:1}],"PROVIDER_INCIDENT"],
  ["outage-and-loss",[{sampleLoss:1},{providerUnavailable:1}],"PROVIDER_INCIDENT"],
  ["older-outage-low-volume",[{registered:4},{},{providerUnavailable:7}],"INSUFFICIENT"],
  ["adjacent-only",[{}, {proofRejected:16},{proofRejected:20}],"AMBIGUOUS"],
  ["nonadjacent-equality",[{}, {wrongScope:8,proofAccepted:4},{},{},{wrongScope:8,proofAccepted:4}],"REVIEW_FAILURES"],
  ["below-ratio",[{proofRejected:9,proofAccepted:5},{},{proofRejected:12}],"AMBIGUOUS"],
  ["surge-at-threshold",[{registered:15,registrationRejected:3},{registered:15}],"SUCCESSFUL_SURGE"],
  ["loss-and-failures",[{freshnessRequired:10},{sampleLoss:1},{freshnessRequired:10}],"INSUFFICIENT"]
 ];
 return rows.map(([name,input,expected])=>({name,expected,windows:cleanWindows([...input,...Array(5-input.length).fill({})])}));
}

export async function compareInstructions(target,fetcher=fetch){
 const suites=[];
 let index=0;
 for(const [suite,inputs] of [["original",patternCases()],["additional",boundaryCases()]]){
  const results=[[],[]];
  for(const {name,windows,expected} of inputs){
   // Alternate which prompt goes first to distribute warm-up effects.
   for(const arm of index++%2?[1,0]:[0,1]){
    const start=performance.now();
    let actual=null;
    try{actual=await requestPattern(windows,target,fetcher,arm?explicitPolicy:system)}
    catch{/* Keep failed model calls in the denominator. */}
    results[arm].push({name,expected,actual,elapsedMs:Math.round(performance.now()-start)});
   }
  }
  const [original,explicit]=results.map(rows=>summarize(target,rows));
  const changes=original.results.flatMap((row,i)=>{
   const next=explicit.results[i].actual;
   if(row.actual===next)return [];
   const change=next===row.expected?"fixed":row.actual===row.expected?"regressed":"changed";
   return [{name:row.name,change,expected:row.expected,before:row.actual,after:next}];
  });
  suites.push({suite,original,explicit,changes});
 }
 return suites;
}
