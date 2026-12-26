import { probeLlama,llamaAssessment } from "./llama-server.mjs";
import { assessOutcomes,cleanWindows,outcomeEvidence } from "./sentinel-outcomes.mjs";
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
async function requestPattern(windows,target,fetcher,instructions,computed=false){
 const {runtime,model}=target;
 const prompt=JSON.stringify(computed?outcomeEvidence(windows):{windows:cleanWindows(windows)});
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
 const times=results.filter(x=>!x.skipped).map(x=>x.elapsedMs).sort((a,b)=>a-b);
 return {engine:target??"rules",cases:results.length,matched:results.filter(x=>x.expected===x.actual).length,
  unavailableOrInvalid:results.filter(x=>!x.actual).length,
  falseEscalations:results.filter(x=>x.expected!=="REVIEW_FAILURES"&&x.actual==="REVIEW_FAILURES").length,
  missedReview:results.filter(x=>x.expected==="REVIEW_FAILURES"&&x.actual!==x.expected).length,
  extraOutages:results.filter(x=>x.expected!=="PROVIDER_INCIDENT"&&x.actual==="PROVIDER_INCIDENT").length,
  missedOutage:results.filter(x=>x.expected==="PROVIDER_INCIDENT"&&x.actual!==x.expected).length,
  skipped:results.filter(x=>x.skipped).length,p50Ms:times[Math.ceil(times.length*.5)-1]??null,p95Ms:times[Math.ceil(times.length*.95)-1]??null,results};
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

// Independent of any runtime response. Examples use sparse notation with
// omitted counts equal to zero and differ from every scored fixture.
const workedExamples = explicitPolicy + `
Examples (w0 newest, omitted fields zero). Apply this procedure to the actual input.
- w1 providerUnavailable 2 and w0 retry 10: PROVIDER_INCIDENT. An old w4 alert alone does not qualify.
- w0 actionAccepted 33 and w3 providerUnavailable 2: SUCCESSFUL_SURGE. Only recent outages count.
- w1 and w3 each freshnessRequired 12, actionAccepted 6: REVIEW_FAILURES. Both pass the inclusive ratio.
- w0 wrongScope 12, w2 proofRejected 14: AMBIGUOUS. These are different channels.
- w0 and w1 registrationRejected 12 each: AMBIGUOUS. Adjacent windows do not establish persistence.
- w1 registered 27 and w0 proofAccepted 13, wrongScope 4: SUCCESSFUL_SURGE. S is 40, F is 4.
- w0 proofAccepted 39, w4 sampleLoss 1: INSUFFICIENT. Loss anywhere invalidates the evidence.`;

export function transferCases(){
 const rows=[
  ["recovery-and-retries",[{actionAccepted:50,retry:6},{retry:3},{},{providerUnavailable:4}],"AMBIGUOUS"],
  ["loss-behind-surge",[{registered:54},{},{sampleLoss:2}],"INSUFFICIENT"],
  ["outage-during-registration",[{registrationRejected:34},{providerUnavailable:3},{registrationRejected:33}],"PROVIDER_INCIDENT"],
  ["healthy-after-outage",[{registered:22},{actionAccepted:9},{providerUnavailable:1}],"SUCCESSFUL_SURGE"],
  ["persistent-stale-actions",[{freshnessRequired:14,actionAccepted:7},{retry:13},{},{},{freshnessRequired:8,actionAccepted:1}],"REVIEW_FAILURES"],
  ["two-bad-channels",[{registrationRejected:7},{wrongScope:7},{registrationRejected:13}],"AMBIGUOUS"],
  ["small-failed-check",[{proofRejected:7,proofAccepted:1},{},{proofRejected:10}],"INSUFFICIENT"],
  ["recent-thin-outage",[{providerUnavailable:1,proofAccepted:112},{sampleLoss:1}],"PROVIDER_INCIDENT"],
  ["rejected-despite-completions",[{proofRejected:18,proofAccepted:6,registered:95},{},{proofRejected:11,proofAccepted:4}],"REVIEW_FAILURES"],
  ["mixed-accepted",[{registered:13,proofAccepted:7},{actionAccepted:22,registrationRejected:3}],"SUCCESSFUL_SURGE"],
  ["saturated-history",[{actionAccepted:90},{},{},{retry:10000}],"INSUFFICIENT"],
  ["outage-with-expiry",[{expired:14},{providerUnavailable:5,proofRejected:20}],"PROVIDER_INCIDENT"],
  ["older-only",[{registered:12},{},{registrationRejected:23},{},{registrationRejected:42}],"INSUFFICIENT"],
  ["adjacent-with-old-mismatch",[{wrongScope:13},{wrongScope:17},{},{proofRejected:11}],"AMBIGUOUS"],
  ["ratio-equality-admission",[{}, {registrationRejected:12,registrationStarted:6},{},{registrationRejected:16,registrationStarted:8}],"REVIEW_FAILURES"]
 ];
 return rows.map(([name,input,expected])=>({name,expected,windows:cleanWindows([...input,...Array(5-input.length).fill({})])}));
}

// Shared by the paired comparison and the opt-in fictional scan.
// No case names, reference decisions or recorded model answers enter either arm.
const briefPolicy=`Choose one aggregate service label. Never infer identity, intent or enforcement. Return only JSON with assessment.
Counts cover the last two minutes. persistentChannels lists failure types already verified in two nonadjacent windows including a recent one. incomplete covers all five minutes. Apply the FIRST matching rule.
1. providerFailures > 0 means PROVIDER_INCIDENT, even with incomplete data or persistent failures.
2. incomplete true means INSUFFICIENT.
3. A nonempty persistentChannels list means REVIEW_FAILURES, even with retries.
4. retries >= 8 or expirations >= 8 means AMBIGUOUS.
5. successes >= 30 and 10 times failures <= successes means SUCCESSFUL_SURGE.
6. failures >= 8 means AMBIGUOUS. Otherwise INSUFFICIENT.
Examples with other fields clear: 72 failures and an empty persistentChannels list means AMBIGUOUS. 40 successes with 4 failures means SUCCESSFUL_SURGE. 1 provider failure with persistent admission failures means PROVIDER_INCIDENT.`;

// Keep model mistakes observable without letting them select operator steps.
export async function qwenObservation(windows,target,fetcher=fetch){
 const snapshot=cleanWindows(windows);
 const ruleAssessment=assessOutcomes(snapshot).assessment;
 const assessment=await requestPattern(snapshot,target,fetcher,briefPolicy,true);
 return {status:"advisory-only",input:"computed-evidence-v1",assessment,ruleAssessment,
  agreesWithRules:assessment===ruleAssessment};
}

export function briefCases(){
 /** @type {Array<[string,object[],string]>} */
 const rows=[
  ["outage-and-scope",[{wrongScope:19},{providerUnavailable:2},{wrongScope:15}],"PROVIDER_INCIDENT"],
  ["paired-retries",[{retry:4,actionAccepted:35},{retry:4,registered:5}],"AMBIGUOUS"],
  ["minimum-activity",[{registered:17},{proofAccepted:12}],"INSUFFICIENT"],
  ["distant-freshness",[{freshnessRequired:10,actionAccepted:5},{expired:9},{},{},{freshnessRequired:12,actionAccepted:6}],"REVIEW_FAILURES"],
  ["at-failure-ceiling",[{actionAccepted:16,proofRejected:1},{registered:14,wrongScope:2}],"SUCCESSFUL_SURGE"],
  ["split-plus-old-outage",[{registrationRejected:26},{registrationRejected:31},{providerUnavailable:2}],"AMBIGUOUS"],
  ["minor-loss-and-outage",[{providerUnavailable:1,registered:83},{},{sampleLoss:1}],"PROVIDER_INCIDENT"],
  ["nearly-sustained",[{wrongScope:7},{},{wrongScope:25}],"INSUFFICIENT"],
  ["spaced-checks",[{retry:12},{proofRejected:12,proofAccepted:6},{},{proofRejected:9,proofAccepted:4}],"REVIEW_FAILURES"],
  ["recovery-under-retry-limit",[{proofAccepted:19,retry:5},{registered:13,retry:2},{providerUnavailable:4}],"SUCCESSFUL_SURGE"],
  ["cross-channel-only",[{proofRejected:4},{wrongScope:4},{proofRejected:16},{wrongScope:12}],"AMBIGUOUS"],
  ["loss-with-persistence",[{registrationRejected:16},{},{registrationRejected:12},{sampleLoss:1}],"INSUFFICIENT"],
  ["prior-outage-and-expiry",[{expired:11,retry:9},{providerUnavailable:1,expired:3}],"PROVIDER_INCIDENT"],
  ["large-healthy-mix",[{actionAccepted:56,wrongScope:4},{registered:44,proofRejected:5}],"SUCCESSFUL_SURGE"],
  ["admission-amid-demand",[{registered:70,registrationRejected:8,registrationStarted:4},{},{registrationRejected:10,registrationStarted:5}],"REVIEW_FAILURES"]
 ];
 return rows.map(([name,input,expected])=>({name,expected,windows:cleanWindows([...input,...Array(5-input.length).fill({})])}));
}

function differences(original,candidate){
 return original.results.flatMap((row,i)=>{
  const next=candidate.results[i].actual;
  if(row.actual===next)return [];
  const change=next===row.expected?"fixed":row.actual===row.expected?"regressed":"changed";
  return [{name:row.name,change,expected:row.expected,before:row.actual,after:next}];
 });
}

async function pairedStudy(target,fetcher,mode){
 const extended=mode==="study",brief=mode==="brief";
 const suites=[];
 const prompts=brief?[workedExamples,briefPolicy]:extended?[system,explicitPolicy,workedExamples]:[system,explicitPolicy];
 const groups=brief?[["brief",briefCases()]]:[["original",patternCases()],["additional",boundaryCases()]];
 if(extended)groups.push(["transfer",transferCases()]);
 let index=0, failures=0;
 for(const [suite,inputs] of groups){
  const results=prompts.map(()=>[]);
  for(const {name,windows,expected} of inputs){
   // Rotate the first prompt to distribute warm-up effects. Stop sending
   // requests after three consecutive failures in the long exercise.
   for(let j=0;j<prompts.length;j++){
    const arm=(index+j)%prompts.length;
    if((extended||brief)&&failures>=3){
     results[arm].push({name,expected,actual:null,elapsedMs:null,skipped:true});
     continue;
    }
    const start=performance.now();
    let actual=null;
    try{actual=await requestPattern(windows,target,fetcher,prompts[arm],brief&&arm===1);failures=0}
    catch{failures++}
    results[arm].push({name,expected,actual,elapsedMs:Math.round(performance.now()-start)});
   }
   index++;
  }
  const [original,explicit,examples]=results.map(rows=>summarize(target,rows));
  suites.push({suite,original,explicit,changes:differences(original,explicit),
   ...(extended?{examples,exampleChanges:differences(explicit,examples)}:{})});
 }
 return suites;
}
export function compareInstructions(target,fetcher=fetch){return pairedStudy(target,fetcher,"compare")}
export function studyInstructions(target,fetcher=fetch){return pairedStudy(target,fetcher,"study")}

export async function compareBrief(target,fetcher=fetch){
 const [s]=await pairedStudy(target,fetcher,"brief");
 return {rawExamples:s.original,computedEvidence:s.explicit,changes:s.changes};
}

// Same scoring path for new runs and results.json from the original v1 study.
// Rebuild from fixed fixtures. Ignore saved totals, model metadata and free text.
export function reviewInstructions(qwen){
 const groups=[["original",patternCases()],["additional",boundaryCases()],["transfer",transferCases()]];
 const arms=["original","explicit","examples"];
 const answers=Object.fromEntries(arms.map(arm=>[arm,[]]));
 const disagreements=[];
 const reject=()=>{throw Error("Expected the three-prompt v1 Sentinel study.")};
 if(qwen?.version!=="triage-instructions-v1"||!Array.isArray(qwen.suites)||qwen.suites.length!==groups.length)reject();
 let outages=0,reviews=0;
 for(const [i,[suite,fixtures]] of groups.entries()){
  const saved=qwen.suites[i];
  if(saved?.suite!==suite)reject();
  for(const arm of arms){
   const rows=saved[arm]?.results;
   if(!Array.isArray(rows)||rows.length!==fixtures.length)reject();
  }
  for(const [j,{name,expected}] of fixtures.entries()){
   if(expected==="PROVIDER_INCIDENT")outages++;
   if(expected==="REVIEW_FAILURES")reviews++;
   const returned={};
   for(const arm of arms){
    const row=saved[arm].results[j];
    if(row?.name!==name||row.expected!==expected||!(row.actual===null||labels.includes(row.actual)))reject();
    if(row.skipped!==undefined&&row.skipped!==true)reject();
    if(row.skipped?(row.actual!==null||row.elapsedMs!==null):(!Number.isSafeInteger(row.elapsedMs)||row.elapsedMs<0))reject();
    const {actual,elapsedMs}=row;
    answers[arm].push({name,expected,actual,elapsedMs,skipped:!!row.skipped});
    returned[arm]=actual??(row.skipped?"skipped":"invalid");
   }
   if(arms.some(arm=>returned[arm]!==expected))disagreements.push({suite,name,expected,returned});
  }
 }
 const totals=arms.map(arm=>{
  const {results,engine,...counts}=summarize(arm,answers[arm]);
  return {arm,...counts};
 });
 return {outages,reviews,totals,disagreements};
}

export function formatReview({outages,reviews,totals,disagreements}){
 const lines=["All scenarios • policy agreement on fictional cases"];
 for(const t of totals){
  lines.push(t.arm+" | matched "+t.matched+"/"+t.cases+
   " | missed outages "+t.missedOutage+"/"+outages+" | extra outages "+t.extraOutages+
   " | missed reviews "+t.missedReview+"/"+reviews+" | extra reviews "+t.falseEscalations+
   " | missing "+t.unavailableOrInvalid);
 }
 if(disagreements.length)lines.push("Disagreements • case | expected | original | explicit | examples");
 for(const {suite,name,expected,returned:r} of disagreements){
  lines.push([suite+"/"+name,expected,r.original,r.explicit,r.examples].join(" | "));
 }
 return lines.join("\n");
}
