import { Prisma } from "@prisma/client";

// Five minute slots per category. No user-supplied keys or timestamps.
export const events=Object.freeze(["registrationStarted","registrationRejected","registered",
 "actionAccepted","retry","freshnessRequired","proofAccepted","proofRejected",
 "wrongScope","expired","providerUnavailable","cooldown","sampleLoss"]);
// Keep the frozen study and advisory model inputs unchanged. These subsets
// are visible only to the local assurance readout, never scored twice.
const counters=[...events,"combinedAccepted","turnstileAccepted"];
const emptyBatch=()=>Object.fromEntries(counters.map(key=>[key,0]));
const slots=5, cap=10000;
export function windowCounts(input={}){
 return Object.fromEntries(events.map(key=>{
  const n=input[key]??0;
  if(!Number.isSafeInteger(n)||n<0||n>cap)throw Error("Invalid outcome count");
  return [key,n];
 }));
}
export function cleanWindows(windows){
 if(!Array.isArray(windows)||windows.length>slots)throw Error("Invalid observation windows");
 return windows.map(w=>windowCounts(w));
}
// Detached, bounded batches. One write at a time per client. No unbounded
// queue, raw errors, retry loop, or application transaction dependency.
const buffers=new WeakMap();
export function countOutcome(db,event){
 if(!counters.includes(event))return;
 let state=buffers.get(db);
 if(!state){state={counts:emptyBatch(),timer:null,writing:null};buffers.set(db,state)}
 if(state.counts[event]<cap)state.counts[event]++;
 else state.counts.sampleLoss=1;
 if(!state.timer&&!state.writing){
  state.timer=setTimeout(()=>{void flushOutcomes(db)},750);
  state.timer.unref?.();
 }
}
export async function flushOutcomes(db){
 const state=buffers.get(db);
 if(!state)return;
 if(state.timer){clearTimeout(state.timer);state.timer=null}
 if(state.writing){await state.writing;return flushOutcomes(db)}
 const entries=Object.entries(state.counts).filter(([,n])=>n>0);
 if(!entries.length)return;
 state.counts=emptyBatch();
 state.writing=(async()=>{
  try{
   const values=Prisma.join(entries.map(([k,n])=>Prisma.sql`(${k}::text,${n}::int)`));
   await db.$executeRaw`
    WITH batch(event,n) AS (VALUES ${values}),
    tick AS (SELECT date_trunc('minute',CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AS t)
    INSERT INTO "LabRequestBudget" AS b ("id","count","expiresAt")
    SELECT 'signal:v2:'||event||':'||mod(floor(extract(epoch FROM t)/60)::bigint,5),
      n,t+interval '5 minutes' FROM batch CROSS JOIN tick ORDER BY event
    ON CONFLICT ("id") DO UPDATE SET "count"=CASE
      WHEN b."expiresAt"=excluded."expiresAt" THEN LEAST(10000,b."count"+excluded."count")
      ELSE excluded."count" END, "expiresAt"=excluded."expiresAt"
    WHERE b."expiresAt"<=excluded."expiresAt"`;
  }catch{state.counts.sampleLoss=1}
 })();
 try{await state.writing}finally{
  state.writing=null;
  if(Object.entries(state.counts).some(([k,n])=>k!=="sampleLoss"&&n>0)){
   state.timer=setTimeout(()=>{void flushOutcomes(db)},750);
   state.timer.unref?.();
  }
 }
}
export async function readOutcomes(db){
 return cleanWindows(await readAssuranceWindows(db));
}

export async function readAssuranceWindows(db){
 const rows=await db.$queryRaw`
  WITH tick AS (SELECT date_trunc('minute',CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AS t)
  SELECT split_part(id,':',3) AS event, "count" AS n,
    (extract(epoch FROM (t+interval '5 minutes'-"expiresAt"))/60)::int AS age
  FROM "LabRequestBudget" CROSS JOIN tick
  WHERE id LIKE 'signal:v2:%' AND "expiresAt">t AND "expiresAt"<=t+interval '5 minutes'`;
 const windows=Array.from({length:slots},emptyBatch);
 for(const {age,event,n} of rows)if(windows[age]&&counters.includes(event)){
  if(!Number.isSafeInteger(n)||n<0||n>cap)throw Error("Invalid outcome count");
  windows[age][event]=n;
 }
 return windows;
}

const channels=[
 ["ADMISSION","registrationRejected","registrationStarted"],
 ["CHECKPOINT","proofRejected","proofAccepted"],
 ["SCOPE","wrongScope","proofAccepted"],
 ["FRESHNESS","freshnessRequired","actionAccepted"]
];

// Facts only. Keep all channels visible even when outage or sample loss
// takes precedence over a persistent failure in the final assessment.
export function outcomeEvidence(input){
 const windows=cleanWindows(input);
 const recent=windows.slice(0,2);
 const total=key=>recent.reduce((n,w)=>n+w[key],0);
 const persistentChannels=[];
 for(const [name,bad,good] of channels){
  const concentrated=w=>w[bad]>=8&&w[bad]>=2*w[good];
  // A single burst can straddle two adjacent UTC slots.
  if(recent.some((w,i)=>concentrated(w)&&windows.slice(i+2).some(concentrated)))persistentChannels.push(name);
 }
 return {
  providerFailures:total("providerUnavailable"),
  incomplete:windows.some(w=>w.sampleLoss||Object.values(w).some(n=>n>=cap)),
  persistentChannels,
  successes:total("actionAccepted")+total("registered")+total("proofAccepted"),
  failures:channels.reduce((n,[,key])=>n+total(key),0),
  retries:total("retry"),expirations:total("expired")
 };
}

export function assessOutcomes(input){
 const e=outcomeEvidence(input);
 const flags=[];
 const outage=e.providerFailures>0;
 if(outage)flags.push("PROVIDER_HEALTH");
 if(e.incomplete)flags.push("INCOMPLETE");
 else flags.push(...e.persistentChannels.filter(name=>!outage||name==="ADMISSION"));
 if(e.retries>=8)flags.push("RETRIES");
 if(e.expirations>=8)flags.push("EXPIRATIONS");
 let assessment="INSUFFICIENT";
 if(outage)assessment="PROVIDER_INCIDENT";
 else if(!e.incomplete&&e.persistentChannels.length)assessment="REVIEW_FAILURES";
 else if(!e.incomplete&&!flags.length&&e.successes>=30&&e.failures*10<=e.successes)assessment="SUCCESSFUL_SURGE";
 else if(!e.incomplete&&(e.failures>=8||flags.length))assessment="AMBIGUOUS";
 return {assessment,flags};
}
