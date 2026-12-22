import { buildSentinelReport, localSentinelAdvice } from "./sentinel.mjs";

const date=new Date("2026-12-22T00:00:00Z");
const row=(layer,scope,activeBuckets,nearLimitBuckets=0,exhaustedBuckets=0,rejectionObservedBuckets=0)=>({layer,scope,activeBuckets,nearLimitBuckets,exhaustedBuckets,rejectionObservedBuckets});
const wide=[row("global","admission",1,1,1,1),row("account","admission",40)];
// Explicit, reviewable expectations. Some reflect trial scenarios; other fixtures
// exercise mixed severities and thresholds. Labels are never passed to the model.
const cases=[
 ["quiet",[row("global","workshop",1),row("account","workshop",2),row("workshop","workshop",1)],"MONITOR"],
 ["uninvited-admission", [row("global","admission",1,1,1,1)],"OPERATOR_REVIEW"],
 ["noisy-checkpoint", [row("global","checkpoint",1),row("account","checkpoint",1,1,1,1),row("workshop","checkpoint",1)],"OPERATOR_REVIEW"],
 ["distributed-pressure",wide,"OPERATOR_REVIEW"],
 ["identical-legitimate-surge",wide,"OPERATOR_REVIEW"],
 ["workshop-surge",[row("global","workshop",1),row("account","workshop",30),row("workshop","workshop",1,1,1,1)],"OPERATOR_REVIEW"],
 ["shared-ingress",[row("global","workshop-ingress",1,1,1,1)],"OPERATOR_REVIEW"],
 ["near-only",[row("global","workshop",1),row("account","workshop",10),row("workshop","workshop",1,1)],"MONITOR"],
 ["multi-scope",[row("global","checkpoint",1,1,1,1),row("account","checkpoint",3,2,1,1),row("global","review",1,1),row("workshop","review",1,1,1,0)],"OPERATOR_REVIEW"],
 ["critical-with-low",[row("global","workshop-ingress",1,1,1,1),row("account","admission",4,1),row("workshop","checkpoint",1,1)],"OPERATOR_REVIEW"],
 ["wide-near",[row("global","admission",1,1),row("account","admission",20)],"OPERATOR_REVIEW"],
 ["individually-quiet-below-global-threshold",[row("global","admission",1),row("account","admission",19)],"MONITOR"],
 ["after-budget-expiry",[],"MONITOR"]
];
export function benchmarkCases(){return cases.map(([name,rows,expectedDisposition])=>({name,expectedDisposition,report:buildSentinelReport(rows,date)}))}
export function deterministicAdvice(report){
 return {disposition:report.findings.some(x=>x.severity!=="observe")?"OPERATOR_REVIEW":"MONITOR",priority:report.findings.map(x=>x.id)};
}
function ordered(report,priority){
 const severities=new Map(report.findings.map(f=>[f.id,{high:3,elevated:2,observe:1}[f.severity]]));
 return priority.every((id,i)=>i===0||severities.get(priority[i-1])>=severities.get(id));
}
function percentile(numbers,p){if(!numbers.length)return null;return [...numbers].sort((a,b)=>a-b)[Math.ceil(numbers.length*p)-1]}
/** @param {{model?:string|null,fetcher?:typeof fetch}} [options] */
export async function benchmarkSentinel({model=null,fetcher=fetch}={}){
 const results=[];
 for(const {name,expectedDisposition,report} of benchmarkCases()){
  const called=!!model&&report.findings.length>0;
  const start=performance.now();
  try{
   const advice=model?await localSentinelAdvice(report,model,fetcher):deterministicAdvice(report);
   results.push({name,expectedDisposition,modelCalled:called,status:"valid",dispositionCorrect:advice.disposition===expectedDisposition,priorityCorrect:ordered(report,advice.priority),advice,elapsedMs:Math.round(performance.now()-start)});
  }catch{
   results.push({name,expectedDisposition,modelCalled:called,status:"unavailable-or-invalid",dispositionCorrect:false,priorityCorrect:false,elapsedMs:Math.round(performance.now()-start)});
  }
 }
 const calls=results.filter(x=>x.modelCalled),scored=model?calls:results;
 const pass=x=>x.status==="valid"&&x.dispositionCorrect&&x.priorityCorrect;
 return {engine:model||"deterministic-rules",coverage:"advisory policy only",totalCases:results.length,scoredCases:scored.length,modelCalls:calls.length,policyValid:scored.filter(x=>x.status==="valid").length,dispositionCorrect:scored.filter(x=>x.dispositionCorrect).length,priorityCorrect:scored.filter(x=>x.priorityCorrect).length,allCriteriaPassed:scored.filter(pass).length,latencyMs:{p50:percentile(calls.map(x=>x.elapsedMs),.5),p95:percentile(calls.map(x=>x.elapsedMs),.95)},results};
}
