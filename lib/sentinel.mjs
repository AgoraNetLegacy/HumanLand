import { breadth,repeatFloor,pressureSnapshot } from "./sentinel-pressure.mjs";
import { readOutcomes,assessOutcomes,cleanWindows } from "./sentinel-outcomes.mjs";
import { Prisma } from "@prisma/client";
import { LAB_BUDGET_LIMITS } from "./lab-budget-policy.mjs";

const version="humanland-sentinel-v2";
const categories=Object.freeze(Object.entries(LAB_BUDGET_LIMITS).flatMap(([layer,scopes])=>Object.entries(scopes).map(([scope,limit])=>Object.freeze({layer,scope,limit}))));
const actions=Object.freeze({
 acknowledge:"Review acknowledgement traffic separately from speaking turns.",
 admission:"Review admission traffic and passkey/invitation capacity.",
 checkpoint:"Review participation challenge capacity and provider availability; preserve voting rights.",
 review:"Review the moderation and appeals service load.",
 workshop:"Review workshop traffic and pacing.",
 "workshop-ingress":"Investigate shared ingress pressure and service availability."
});
function nonnegative(value){if(!Number.isSafeInteger(value)||value<0)throw Error("Invalid Sentinel counter aggregate.");return value}
function cleanGroup(row,category){
 const activeBuckets=nonnegative(row?.activeBuckets??0),nearLimitBuckets=nonnegative(row?.nearLimitBuckets??0),
  exhaustedBuckets=nonnegative(row?.exhaustedBuckets??0),rejectionObservedBuckets=nonnegative(row?.rejectionObservedBuckets??0);
 if(nearLimitBuckets>activeBuckets||exhaustedBuckets>nearLimitBuckets||rejectionObservedBuckets>exhaustedBuckets||category.layer==="global"&&activeBuckets>1)throw Error("Inconsistent Sentinel counter aggregate.");
 return {...category,activeBuckets,nearLimitBuckets,exhaustedBuckets,rejectionObservedBuckets};
}
/** Input is already aggregated; identifiers, message text and raw tokens never enter the report. */
/** @param {any[]} rows @param {Date} [asOf] @param {object[]} [outcomes] */
export function buildSentinelReport(rows,asOf=new Date(),outcomes=[]){
 const windows=cleanWindows(outcomes),triage=assessOutcomes(windows);
 const groups=categories.map(c=>cleanGroup(rows.find(r=>r.layer===c.layer&&r.scope===c.scope),c));
 // Reveal one threshold bit per scope. The model adapters rebuild groups
 // without this signal. Unknown rows and arbitrary keys cannot enter the list.
 const repeatScopes=groups.filter(g=>g.layer==="account" && g.activeBuckets>=breadth &&
  rows.some(r=>r.layer===g.layer && r.scope===g.scope && r.repeated===true)).map(g=>g.scope);
 const findings=[];
 for(const g of groups){
  if(g.exhaustedBuckets){
   findings.push({id:g.layer+"-"+g.scope+"-exhausted",type:"LIMIT_EXHAUSTED",severity:g.layer==="global"?"high":"elevated",layer:g.layer,scope:g.scope,affectedBuckets:g.exhaustedBuckets,rejectionObservedBuckets:g.rejectionObservedBuckets,recommendation:actions[g.scope]});
  }else if(g.nearLimitBuckets){
   findings.push({id:g.layer+"-"+g.scope+"-pressure",type:"NEAR_LIMIT",severity:"observe",layer:g.layer,scope:g.scope,affectedBuckets:g.nearLimitBuckets,rejectionObservedBuckets:0,recommendation:actions[g.scope]});
  }
 }
 // Many individually quiet accounts can still collectively exhaust a global
 // allowance. These are candidate patterns, NOT measured coordination or bot identity.
 for(const scope of pressureSnapshot({groups,repeatScopes}).wide){
  const accounts=groups.find(g=>g.layer==="account"&&g.scope===scope);
  const global=groups.find(g=>g.layer==="global"&&g.scope===scope);
  findings.push({id:"wide-"+scope,type:"WIDE_ACTIVITY_UNDER_PRESSURE",severity:"elevated",layer:"global",scope,affectedBuckets:accounts.activeBuckets,rejectionObservedBuckets:global.rejectionObservedBuckets,recommendation:"Inspect aggregate demand and capacity; do not infer that these accounts belong to bots."});
 }
 const explanations={
  PROVIDER_HEALTH:"Check provider availability. Preserve affected voting and participation deadlines.",
  INCOMPLETE:"Some counters were lost or saturated. Avoid drawing conclusions from missing data.",
  ADMISSION:"Inspect repeated registration refusals and invitation availability.",
  CHECKPOINT:"Review sustained verification failures and accessibility.",
  SCOPE:"Check stale clients and repeated action or nonce mismatches.",
  FRESHNESS:"Review missing freshness checks and the client flow.",
  RETRIES:"Check connectivity and client retries. Repeated receipts are idempotent.",
  EXPIRATIONS:"Check challenge duration and accessibility."
 };
 for(const flag of triage.flags){
  const severity=flag==="PROVIDER_HEALTH"?"high":["RETRIES","EXPIRATIONS","INCOMPLETE"].includes(flag)?"observe":"elevated";
  findings.push({id:"outcome-"+flag,type:flag,severity,layer:"outcome",scope:"aggregate",recommendation:explanations[flag]});
 }
 const weight={high:3,elevated:2,observe:1};
 findings.sort((a,b)=>weight[b.severity]-weight[a.severity]||a.id.localeCompare(b.id));
 return {version,asOf:asOf.toISOString(),mode:"read-only-local-lab",groups,findings,windows,triage,repeatScopes,
  limitations:["Counters are live fixed-window request budgets, not precise request totals or unique users.","Exhausted counters saturate; they do not count every rejected request.","A quiet or busy pattern is not proof of humanity or bot activity.","No raw identifiers, content, device signals or credentials are included."]};
}
/** One aggregate SQL query. Account/workshop identifiers never leave the database. */
export async function collectSentinelReport(db){
 const limits=Prisma.join(categories.map(c=>Prisma.sql`(${c.layer}::text,${c.scope}::text,${c.limit}::integer)`));
 const rows=await db.$queryRaw`
  WITH limits(layer,scope,capacity) AS (VALUES ${limits}),
  active AS (
   SELECT split_part(id,':',2) AS layer,split_part(id,':',3) AS scope,count
   FROM "LabRequestBudget"
   WHERE id LIKE 'lab:%' AND "expiresAt">(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AND count>0 AND
   ((split_part(id,':',2)='global' AND split_part(id,':',4)='') OR
    (split_part(id,':',2) IN ('account','workshop') AND split_part(id,':',4)<>'' AND split_part(id,':',5)=''))
  )
  SELECT l.layer,l.scope,
   COUNT(a.count)::int AS "activeBuckets",
   (COUNT(a.count) FILTER(WHERE a.count*5>=l.capacity*4))::int AS "nearLimitBuckets",
   (COUNT(a.count) FILTER(WHERE a.count>=l.capacity))::int AS "exhaustedBuckets",
   (COUNT(a.count) FILTER(WHERE a.count>l.capacity))::int AS "rejectionObservedBuckets",
   COUNT(a.count) FILTER(WHERE l.layer='account' AND a.count>=${repeatFloor})>=${breadth} AS repeated
  FROM limits l LEFT JOIN active a ON l.layer=a.layer AND l.scope=a.scope
  GROUP BY l.layer,l.scope,l.capacity`;
 return buildSentinelReport(rows,new Date(),await readOutcomes(db));
}
/** Fictional examples: no network traffic, database writes or generated accounts. */
export function simulateSentinel(){
 const group=(layer,scope,activeBuckets,nearLimitBuckets=0,exhaustedBuckets=0,rejectionObservedBuckets=0)=>({layer,scope,activeBuckets,nearLimitBuckets,exhaustedBuckets,rejectionObservedBuckets});
 return [
  {scenario:"quiet-ordinary-traffic",report:buildSentinelReport([group("global","workshop",1),group("account","workshop",8),group("workshop","workshop",2)])},
  {scenario:"one-exhausted-checkpoint-account",report:buildSentinelReport([group("global","checkpoint",1),group("account","checkpoint",1,1,1,1)])},
  {scenario:"many-accounts-global-admission-pressure",report:buildSentinelReport([group("global","admission",1,1,1,1),group("account","admission",250)])},
  {scenario:"popular-workshop-near-capacity",report:buildSentinelReport([group("global","workshop",1),group("account","workshop",40),group("workshop","workshop",1,1)])}
 ];
}
const dispositions=["MONITOR","OPERATOR_REVIEW"];
function validatedAdvice(report,value){
 if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).sort().join(",")!=="disposition,priority")throw Error("Invalid local model response.");
 if(!dispositions.includes(value.disposition)||!Array.isArray(value.priority)||value.priority.length!==report.findings.length)throw Error("Invalid local model advice.");
 const ids=new Set(report.findings.map(x=>x.id));
 for(const id of value.priority)if(typeof id!=="string"||!ids.delete(id))throw Error("Invalid local model finding reference.");
 if(ids.size||value.disposition==="MONITOR"&&report.findings.some(x=>x.severity==="high"))throw Error("Local model advice contradicts the safety policy.");
 return {disposition:value.disposition,priority:value.priority};
}
export async function boundedResponse(response){
 if(!response.ok||!response.body)throw Error("Local AI unavailable.");
 const reader=response.body.getReader();let bytes=0;const chunks=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536)throw Error("Local AI response too large.");chunks.push(value)}
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
 }finally{await reader.cancel().catch(()=>undefined);reader.releaseLock()}
}
/** Explicit opt-in, fixed loopback Ollama endpoint. No tools, external URLs, freeform
 * instructions, actor identifiers, destructive actions or authorization decisions. */
export async function localSentinelAdvice(report,model,fetcher=fetch){
 if(typeof model!=="string"||! /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(model)||/cloud/i.test(model))throw Error("Choose an installed local model (not a cloud model).");
 // Rebuild the safe report from allowlisted aggregate fields, never pass arbitrary object data to a model.
 const safe=buildSentinelReport(report.groups,new Date(report.asOf),report.windows);
 if(!safe.findings.length)return {disposition:"MONITOR",priority:[]};
 const ids=safe.findings.map(f=>f.id);
 const schema={type:"object",additionalProperties:false,required:["disposition","priority"],properties:{disposition:{type:"string",enum:dispositions},priority:{type:"array",minItems:ids.length,maxItems:ids.length,items:{type:"string",enum:ids}}}};
 const response=await fetcher("http://127.0.0.1:11434/api/generate",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(30000),body:JSON.stringify({model,stream:false,think:false,format:schema,system:"You are the read-only HumanLand security analyst. Prioritize the supplied aggregate findings for operator review. These are traffic patterns, not bot or personhood verdicts. Return only the schema. Never suppress a high severity finding or invent a finding. You have no tools and cannot enforce anything.",prompt:JSON.stringify({groups:safe.groups,findings:safe.findings,windows:safe.windows}),options:{temperature:0,num_predict:512,num_ctx:4096},keep_alive:0})});
 const payload=await boundedResponse(response);
 if(typeof payload.response!=="string")throw Error("Invalid local model response.");
 return validatedAdvice(safe,JSON.parse(payload.response));
}
