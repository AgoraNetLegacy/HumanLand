import {describe,expect,it,vi} from "vitest";
import {blindCases,fingerprint,labels} from "../sentinel-trial/blind-cases.mjs";
import {blindSummary,evaluateBlind,reviewBlind} from "../sentinel-trial/blind.mjs";
import {outcomeEvidence} from "../lib/sentinel-outcomes.mjs";
import {patternCases,boundaryCases,transferCases,briefCases,qwenObservation} from "../lib/sentinel-patterns.mjs";
import {blindHtml} from "../sentinel-trial/report.mjs";
import {operatorGuide} from "../lib/sentinel-guide.mjs";
import {buildSentinelReport} from "../lib/sentinel.mjs";

const target={runtime:"ollama",model:"qwen"};
const rows=blindCases();
const key=(c:{windows:object[]})=>JSON.stringify(outcomeEvidence(c.windows));
const reply=(assessment:string)=>Response.json({response:JSON.stringify({assessment})});

describe("blinded synthetic comparison",()=>{
 it("freezes the deck, disallows earlier evidence and isolates intended pairs",()=>{
  expect(fingerprint(rows)).toBe("167f910d9a1875625dbbc443bdc0f6860b9556ba3a87e821bffafb7239f11c1e");
  const previous=new Set([...patternCases(),...boundaryCases(),...transferCases(),...briefCases()].map(key));
  const grouped=new Map<string,typeof rows>();
  for(const row of rows){
   expect(previous.has(key(row))).toBe(false);
   const group=grouped.get(key(row))??[];
   group.push(row);grouped.set(key(row),group);
  }
  expect(grouped.size).toBe(320);
  for(const group of grouped.values()){
   const [a,b]=group;
   expect(group.length).toBe(a.twin?2:1);
   if(a.twin){
    expect(a.twin).toBe(b.family);expect(b.twin).toBe(a.family);
    expect(a.windows).toEqual(b.windows);
    expect(a.expected).toBe(b.expected);
   }
  }
 });
 it("runs offline with balanced coverage and a separate capacity comparison",async()=>{
  const fetcher=vi.fn();
  const r=await evaluateBlind({fetcher});
  expect(fetcher).not.toHaveBeenCalled();
  expect(r.inference).toBeNull();
  expect(r.all.rules).toMatchObject({cases:400,matched:400,missing:0});
  expect(r.distinct.rules).toMatchObject({cases:320,matched:320});
  expect(r.pairs.total).toBe(80);
  expect(Object.keys(r.all.rules.byFamily)).toHaveLength(20);
  for(const label of new Set(rows.map(row=>row.expected)))expect(rows.filter(r=>r.expected===label)).toHaveLength(80);
  expect(r.capacity).toEqual({pairs:20,alerts:20,falseAlerts:0,refusedRequests:210,successfulDespiteRefusals:20});
  expect(blindSummary(r)).toContain("Model skipped");
  expect(()=>reviewBlind(r)).toThrow();
  expect(blindHtml(r)).toContain("Rules only.");
  expect(blindHtml(r)).not.toMatch(/<script|https?:|<form|<iframe/i);
 });
 it("keeps operator steps intact for every model answer on retry, expiry and lost sample cases",async()=>{
  const affected=rows.filter(r=>["split-retries-or-expiries","lost-samples"].includes(r.family));
  expect(affected).toHaveLength(40);
  for(const {family,windows,expected} of affected){
   const report=buildSentinelReport([],new Date(0),windows);
   const guide=operatorGuide(report);
   const e=outcomeEvidence(windows);
   expect(report.triage.assessment).toBe(expected);
   if(family==="lost-samples"){
    expect(e).toMatchObject({incomplete:true,persistentChannels:["ADMISSION"]});
    expect(guide.steps.join(" ")).toContain("Verify counter delivery");
   }else{
    expect([e.retries,e.expirations].sort()).toEqual([0,8]);
    expect(guide.steps.join(" ")).toContain(e.retries?"8 retries":"8 expirations");
   }
   for(const label of labels){
    const modelAdvice=await qwenObservation(windows,target,async()=>reply(label));
    expect(modelAdvice).toMatchObject({ruleAssessment:expected,assessment:label,agreesWithRules:label===expected});
    const scan={...report,modelAdvice};
    expect(operatorGuide(scan)).toEqual(guide);
   }
  }
 });
 it("reviews only aligned saved answers, recomputing counts and evidence from the frozen cases",async()=>{
  const r=await evaluateBlind();
  const answers=r.rows.map(row=>({...row,model:row.expected}));
  const retry=rows.findIndex(c=>c.family==="split-retries-or-expiries"&&outcomeEvidence(c.windows).retries===8);
  const expiry=rows.findIndex(c=>c.family==="split-retries-or-expiries"&&outcomeEvidence(c.windows).expirations===8);
  answers[retry].model="SUCCESSFUL_SURGE";
  answers[expiry].model="REVIEW_FAILURES";
  const saved={...r,rows:answers,all:"ignored-private-text"};
  const result=reviewBlind(saved);
  expect(result.text).toContain("Rules 400/400 | Qwen 398/400 | missing 0");
  expect(result.text).toContain("missed/extra reviews 0/1");
  expect(result.text).toMatch(/AMBIGUOUS [|] AMBIGUOUS [|] SUCCESSFUL_SURGE [|] .*8 retries/);
  expect(result.text).toMatch(/AMBIGUOUS [|] AMBIGUOUS [|] REVIEW_FAILURES [|] .*8 expirations/);
  expect(result.text).not.toContain("ignored-private-text");
  for(const bad of [{version:"other"},{synthetic:false},{sha256:"wrong"},{rows:answers.slice(1)},
   {rows:answers.slice().reverse()}])expect(()=>reviewBlind({...saved,...bad})).toThrow();
  for(const bad of [{model:"unknown"},{rules:"unknown"},{expected:"bad"},{model:undefined},{skipped:true}]){
   expect(()=>reviewBlind({...saved,rows:[{...answers[0],...bad},...answers.slice(1)]})).toThrow();
  }
 });
 it("shows observed refusals first during successful activity, without overriding outages",()=>{
  const demand={scope:"workshop",layer:"workshop",activeBuckets:1,nearLimitBuckets:1,exhaustedBuckets:1};
  for(const n of [0,1]){
   const report=buildSentinelReport([{...demand,rejectionObservedBuckets:n}],new Date(0),[{actionAccepted:120}]);
   const guide=operatorGuide(report);
   expect(guide.limitRefusalObserved).toBe(!!n);
   expect(guide.steps[0]).toMatch(n?/refused traffic/:/Watch capacity/);
  }
  const outage=buildSentinelReport([{...demand,rejectionObservedBuckets:1}],new Date(0),[{providerUnavailable:1}]);
  expect(operatorGuide(outage).steps[0]).toMatch(/provider/);
 });
 it("sends only the computed evidence, tracks repeated answers and never fixes wrong answers",async()=>{
  const questions:string[]=[];
  const seen=new Set<string>();
  const r=await evaluateBlind({target,fetcher:async(_url:unknown,init?:RequestInit)=>{
   const q=JSON.parse(String(init?.body)).prompt;
   questions.push(q);
   const repeated=seen.has(q);seen.add(q);
   return reply(repeated?"AMBIGUOUS":"INSUFFICIENT");
  }});
  expect(questions).toEqual(rows.map(key));
  expect(r.pairs).toEqual({total:80,same:0,different:80,unavailable:0});
  expect(r.all.model).toMatchObject({matched:80,missedOutages:80,missedReviews:80});
  expect(r.all.comparison).toEqual({corrected:0,regressed:320,bothCorrect:80,bothWrong:0,compared:400});
  expect(r.distinct.model).toMatchObject({cases:320,matched:60});
  expect(blindHtml(r)).toContain("Inspect 320 mismatches");
  expect(blindSummary(r)).toContain("Valid comparisons 400");
 });
 it("keeps skipped answers visible, excludes failed responses from head-to-head and strips error text",async()=>{
  const fetcher=vi.fn(async()=>{throw Error("private-test-path")});
  const r=await evaluateBlind({target,fetcher});
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(r.inference).toMatchObject({attempted:3,skipped:397});
  expect(r.all.model).toMatchObject({cases:400,matched:0,missing:400,missedOutages:80,missedReviews:80});
  expect(r.all.comparison?.compared).toBe(0);
  expect(r.pairs.unavailable).toBe(80);
  const saved=reviewBlind(r);
  expect(saved.missing).toBe(400);
  expect(saved.text.match(/ [|] skipped [|] /g)).toHaveLength(397);
  expect(saved.text.match(/ [|] missing [|] /g)).toHaveLength(3);
  expect(JSON.stringify(r)).not.toContain("private-test-path");
 });
});
