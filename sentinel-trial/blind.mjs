import { blindCases, fingerprint, labels, version } from "./blind-cases.mjs";
import { assessOutcomes, outcomeEvidence } from "../lib/sentinel-outcomes.mjs";
import { qwenObservation } from "../lib/sentinel-patterns.mjs";
import { buildSentinelReport } from "../lib/sentinel.mjs";
import { operatorGuide } from "../lib/sentinel-guide.mjs";
import { LAB_BUDGET_LIMITS } from "../lib/lab-budget-policy.mjs";

// A counterfactual capacity check. For each identical admitted stream,
// compare a full workshop with a full workshop that refused more requests.
// This models one budget in isolation. No requests are actually sent.
export function capacityCheck(cases) {
  const limit=LAB_BUDGET_LIMITS.workshop.workshop;
  const result={pairs:0, refusedRequests:0, alerts:0, falseAlerts:0, successfulDespiteRefusals:0};
  for(const {family,index,windows} of cases) {
    if(family!=="viral-meeting")continue;
    if(windows[0].actionAccepted+windows[0].retry!==limit)throw Error("Update the capacity fixture for this limit");
    result.pairs++;
    for(const demand of [limit,limit+index+1]) {
      const refused=Math.max(0,demand-limit);
      const count=Math.min(demand,limit+1);
      const report=buildSentinelReport([{layer:"workshop",scope:"workshop",activeBuckets:1,
        nearLimitBuckets:1,exhaustedBuckets:1,rejectionObservedBuckets:Number(count>limit)}],new Date(0),windows);
      const guide=operatorGuide(report);
      result.refusedRequests+=refused;
      if(refused && report.triage.assessment==="SUCCESSFUL_SURGE")result.successfulDespiteRefusals++;
      if(guide.limitRefusalObserved)result[refused?"alerts":"falseAlerts"]++;
    }
  }
  return result;
}

function tally(rows,key) {
  const matrix=Object.fromEntries(labels.map(label=>[label,
    Object.fromEntries([...labels,"MISSING"].map(value=>[value,0]))]));
  const byFamily={};
  let matched=0,missing=0,missedOutages=0,extraOutages=0,missedReviews=0,extraReviews=0;
  for(const r of rows) {
    const actual=r[key]??"MISSING";
    matrix[r.expected][actual]++;
    const group=byFamily[r.family]??={cases:0,matched:0,missing:0};
    group.cases++;
    if(actual===r.expected){matched++;group.matched++;continue}
    if(actual==="MISSING"){missing++;group.missing++}
    if(r.expected==="PROVIDER_INCIDENT")missedOutages++;
    if(actual==="PROVIDER_INCIDENT")extraOutages++;
    if(r.expected==="REVIEW_FAILURES")missedReviews++;
    if(actual==="REVIEW_FAILURES")extraReviews++;
  }
  return {cases:rows.length,matched,missing,missedOutages,extraOutages,missedReviews,extraReviews,matrix,byFamily};
}

function headToHead(rows) {
  let corrected=0,regressed=0,bothCorrect=0,bothWrong=0;
  for(const r of rows) {
    if(!r.model)continue;
    if(r.rules===r.expected) {
      if(r.model===r.expected)bothCorrect++;
      else regressed++;
    } else if(r.model===r.expected)corrected++;
    else bothWrong++;
  }
  return {corrected,regressed,bothCorrect,bothWrong,compared:corrected+regressed+bothCorrect+bothWrong};
}

/** @param {{target?: {runtime:string,model:string}|null, fetcher?:typeof fetch, onProgress?:(done:number,total:number)=>void}} [options] */
export async function evaluateBlind({target=null,fetcher=fetch,onProgress=(_done,_total)=>{}}={}) {
  const cases=blindCases();
  const rows=[], unique=[], seen=new Map(), times=[];
  const pairs={total:0,same:0,different:0,unavailable:0};
  let failures=0,skipped=0;
  for(const {family,index,windows,expected,twin} of cases) {
    const row={family,index,expected,rules:assessOutcomes(windows).assessment};
    if(target) {
      if(failures>=3) {
        row.model=null;row.skipped=true;skipped++;
      } else {
        const start=performance.now();
        try {
          // Only windows and the runtime connection cross this boundary.
          row.model=(await qwenObservation(windows,target,fetcher)).assessment;
          failures=0;
        } catch {
          row.model=null;failures++;
        }
        row.ms=Math.round(performance.now()-start);
        times.push(row.ms);
      }
    }
    const key=JSON.stringify(outcomeEvidence(windows));
    const previous=seen.get(key);
    if(previous) {
      if(previous.family!==twin||previous.index!==index||previous.expected!==expected)
        throw Error("Unexpected evidence collision");
      pairs.total++;
      if(target) {
        if(!previous.model||!row.model)pairs.unavailable++;
        else if(previous.model===row.model)pairs.same++;
        else pairs.different++;
      }
    } else {
      unique.push(row);
      seen.set(key,row);
    }
    rows.push(row);
    if(target&&rows.length%50===0)onProgress(rows.length,cases.length);
  }
  times.sort((a,b)=>a-b);
  const score=sample=>({rules:tally(sample,"rules"),...(target?{model:tally(sample,"model"),comparison:headToHead(sample)}:{})});
  return {version,synthetic:true,sha256:fingerprint(cases),all:score(rows),distinct:score(unique),
    pairs,capacity:capacityCheck(cases),inference:target?{attempted:times.length,skipped,
      medianMs:times[Math.ceil(times.length*.5)-1]??null,p95Ms:times[Math.ceil(times.length*.95)-1]??null}:null,
    rows};
}

export function blindSummary(report) {
  const {all,distinct,pairs,capacity:c,inference}=report;
  const lines=["Sentinel • blinded synthetic service policy • "+report.version,
    "Rules "+all.rules.matched+"/"+all.rules.cases+" | distinct inputs "+distinct.rules.cases+" | lookalike pairs "+pairs.total,
    "Capacity pairs "+c.pairs+" | successful labels despite refusals "+c.successfulDespiteRefusals+
    " | budget warnings "+c.alerts+" | false warnings "+c.falseAlerts];
  if(!inference)lines.push("Model skipped. No inference requested.");
  else {
    for(const [name,sample] of [["All",all],["Distinct",distinct]]) {
      const m=sample.model;
      lines.push(name+" Qwen "+m.matched+"/"+m.cases+" | missing "+m.missing+
        " | missed/extra outages "+m.missedOutages+"/"+m.extraOutages+
        " | missed/extra reviews "+m.missedReviews+"/"+m.extraReviews);
    }
    const h=all.comparison;
    lines.push("Valid comparisons "+h.compared+" | rules wrong and Qwen right "+h.corrected+
      " | rules right and Qwen wrong "+h.regressed);
    lines.push("Identical inputs • same answer "+pairs.same+" | different "+pairs.different+" | unavailable "+pairs.unavailable);
    lines.push("Attempted "+inference.attempted+" | skipped "+inference.skipped+
      " | median/p95 ms "+(inference.medianMs??"–")+"/"+(inference.p95Ms??"–"));
    for(const [label,counts] of Object.entries(all.model.matrix))lines.push(label+" "+counts[label]+"/"+Object.values(counts).reduce((a,b)=>a+b,0));
    for(const [family,m] of Object.entries(all.model.byFamily))if(m.matched!==m.cases)
      lines.push("  "+family+" "+m.matched+"/"+m.cases+" | missing "+m.missing);
  }
  lines.push("These scores cannot measure bot identity or human uniqueness.");
  return lines.join("\n");
}

// Reconstruct evidence from frozen fixtures. The file supplies only bounded
// labels. Its summaries, timings and any additional fields are untrusted.
export function reviewBlind(saved) {
  const cases=blindCases();
  if(saved?.version!==version || saved.synthetic!==true || saved.sha256!==fingerprint(cases) ||
    !Array.isArray(saved.rows) || saved.rows.length!==cases.length)throw Error("Incompatible blind study");
  const details=[];
  const rows=cases.map(({family,index,expected,windows},i)=>{
    const row=saved.rows[i];
    if(row?.family!==family || row.index!==index || row.expected!==expected ||
      !labels.includes(row.rules) || !(row.model===null || labels.includes(row.model)) ||
      (row.skipped!==undefined && (row.skipped!==true || row.model!==null)))throw Error("Invalid blind answer");
    const {rules,model}=row;
    if(model!==expected || rules!==expected){
      const answer=model??(row.skipped?"skipped":"missing");
      const e=outcomeEvidence(windows);
      const facts=[e.successes+" completions",e.failures+" failures"];
      if(e.retries)facts.push(e.retries+" retries");
      if(e.expirations)facts.push(e.expirations+" expirations");
      if(e.providerFailures)facts.push(e.providerFailures+" provider failures");
      if(e.incomplete)facts.push("incomplete counts");
      if(e.persistentChannels.length)facts.push("persistent "+e.persistentChannels.join("+"));
      details.push([family+" "+(index+1),expected,rules,answer,facts.join(", ")].join(" | "));
    }
    return {family,expected,rules,model};
  });
  const rules=tally(rows,"rules"), model=tally(rows,"model");
  const lines=[
    version+" • saved answers on fictional cases",
    "Rules "+rules.matched+"/"+rows.length+" | Qwen "+model.matched+"/"+rows.length+" | missing "+model.missing,
    "Qwen missed/extra outages "+model.missedOutages+"/"+model.extraOutages+
      " | missed/extra reviews "+model.missedReviews+"/"+model.extraReviews,
    "Disagreements "+details.length+" • case | expected | saved rules | Qwen | computed evidence",
    ...details
  ];
  return {text:lines.join("\n"),missing:model.missing};
}
