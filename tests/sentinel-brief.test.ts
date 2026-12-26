import {operatorGuide} from "../lib/sentinel-guide.mjs";
import {buildSentinelReport} from "../lib/sentinel.mjs";
import {describe,it,expect,vi} from "vitest";
import {replay,replayBrief} from "../sentinel-trial/replay.mjs";
import {patternCases,boundaryCases,transferCases,briefCases,compareBrief,qwenObservation} from "../lib/sentinel-patterns.mjs";
import {assessOutcomes,outcomeEvidence} from "../lib/sentinel-outcomes.mjs";

describe("recorded policy comparison",()=>{
 it("reproduces host totals and separates model, vote and rule scores",()=>{
  const r=replay();
  expect(r.cases).toBe(42);
  expect(r.scores.original).toMatchObject({matched:19,missedOutages:6,extraOutages:2,missedReviews:2,extraReviews:9});
  expect(r.scores.explicit).toMatchObject({matched:21,missedOutages:1,extraOutages:0,missedReviews:8,extraReviews:2});
  expect(r.scores.examples).toMatchObject({matched:30,missedOutages:2,extraOutages:0,missedReviews:2,extraReviews:4,
   byLabel:{AMBIGUOUS:{total:10,matched:3}}});
  expect(r.scores.majority).toMatchObject({matched:26,abstentions:2});
  expect(r.scores.priority).toMatchObject({matched:34,missedReviews:0,missedOutages:0,extraReviews:3});
  expect(r.scores.rules.matched).toBe(42);
  expect(r.unanimous).toBe(14);
  expect(r.unanimousErrors).toEqual(["burst-split-at-minute-boundary","surge-at-threshold","outage-during-registration","persistent-stale-actions"]);
  expect(r.missedByAll).toHaveLength(8);
 });
});
describe("computed service evidence",()=>{
 it("keeps priorities distinct from observed counts and strips arbitrary input",()=>{
  const input=[{wrongScope:12,proofAccepted:6,token:"private"},{providerUnavailable:1},{wrongScope:18,proofAccepted:8},{sampleLoss:1}];
  expect(outcomeEvidence(input)).toEqual({providerFailures:1,incomplete:true,persistentChannels:["SCOPE"],
   successes:6,failures:12,retries:0,expirations:0});
  expect(assessOutcomes(input)).toEqual({assessment:"PROVIDER_INCIDENT",flags:["PROVIDER_HEALTH","INCOMPLETE"]});
  expect(outcomeEvidence([{wrongScope:11},{wrongScope:9}]).persistentChannels).toEqual([]);
  expect(outcomeEvidence([{expired:4},{expired:5},{providerUnavailable:6}])).toMatchObject({providerFailures:0,expirations:9});
  expect(()=>outcomeEvidence([{registered:10001}])).toThrow();
 });
 it("balances five labels on fresh fixtures and checks every written expectation",()=>{
  const seen=new Set([...patternCases(),...boundaryCases(),...transferCases()].map(r=>JSON.stringify(r.windows)));
  const labels=new Map<string,number>();
  for(const row of briefCases()){
   const key=JSON.stringify(row.windows);
   expect(seen.has(key)).toBe(false);
   seen.add(key);
   expect(assessOutcomes(row.windows).assessment).toBe(row.expected);
   labels.set(row.expected,(labels.get(row.expected)??0)+1);
  }
  expect([...labels.values()]).toEqual([3,3,3,3,3]);
 });
 it("alternates matched requests and never exposes reference answers in the question",async()=>{
  const sent:unknown[]=[];
  const result=await compareBrief({runtime:"ollama",model:"qwen"},async(_url,init)=>{
   const payload=JSON.parse(JSON.parse(String(init?.body)).prompt);
   sent.push(payload);
   return Response.json({response:JSON.stringify({assessment:payload.windows?"AMBIGUOUS":"INSUFFICIENT"})});
  });
  expect(sent).toHaveLength(30);
  for(const [i,c] of briefCases().entries()){
   const pair=[{windows:c.windows},outcomeEvidence(c.windows)];
   expect(sent.slice(i*2,i*2+2)).toEqual(i%2?pair.reverse():pair);
  }
  expect(result.rawExamples.matched).toBe(3);
  expect(result.computedEvidence.matched).toBe(3);
  expect(result.changes.filter((c:{change:string})=>c.change==="regressed")).toHaveLength(3);
 });
 it("bounds failed calls and preserves all missing answers",async()=>{
  const failed=vi.fn(async()=>{throw Error("private failure")});
  const result=await compareBrief({runtime:"ollama",model:"qwen"},failed);
  expect(failed).toHaveBeenCalledTimes(3);
  for(const arm of [result.rawExamples,result.computedEvidence]){
   expect(arm).toMatchObject({matched:0,unavailableOrInvalid:15,missedOutage:3,missedReview:3});
  }
  expect(JSON.stringify(result)).not.toContain("private failure");
 });
});

describe("Qwen advisory scan with computed evidence",()=>{
 it("keeps the separate 15-case host comparison reproducible",()=>{
  const r=replayBrief();
  expect(r).toMatchObject({cases:15,regressed:[],bothWrong:["paired-retries"],
   raw:{matched:8,missedOutages:0,extraOutages:0,missedReviews:2,extraReviews:3},
   computed:{matched:14,missedOutages:0,extraOutages:0,missedReviews:0,extraReviews:0},
   rules:{matched:15}});
  expect(r.corrected).toHaveLength(6);
 });
 it("sums both minutes, checks the inclusive threshold and ignores older retry counts",()=>{
  for(const key of ["retry","expired"]){
   for(const n of [7,8,9]){
    for(let split=0;split<=n;split++){
     const input=[{[key]:split,actionAccepted:35},{[key]:n-split,registered:5},{[key]:99}];
     const triage=assessOutcomes(input);
     expect(triage.assessment).toBe(n<8?"SUCCESSFUL_SURGE":"AMBIGUOUS");
     expect(triage.flags).toEqual(n<8?[]:[key==="retry"?"RETRIES":"EXPIRATIONS"]);
    }
   }
  }
  expect(assessOutcomes([{retry:4,expired:4,registered:40}]).assessment).toBe("SUCCESSFUL_SURGE");
  expect(assessOutcomes([{retry:8,providerUnavailable:1}]).assessment).toBe("PROVIDER_INCIDENT");
  expect(assessOutcomes([{retry:8,sampleLoss:1}]).assessment).toBe("INSUFFICIENT");
  expect(assessOutcomes([{retry:8,proofRejected:9},{},{proofRejected:9}]).assessment).toBe("REVIEW_FAILURES");
 });
 it("shows the model's disagreement without weakening the retry warning or transmitting raw windows",async()=>{
  const input=[{retry:4,actionAccepted:35,handle:"private"},{retry:4,registered:5,choice:2},{},{},{}];
  const report=buildSentinelReport([],new Date(0),input);
  const guide=operatorGuide(report);
  const advice=await qwenObservation(input,{runtime:"ollama",model:"qwen"},async(_url,init)=>{
   const request=JSON.parse(String(init?.body));
   expect(JSON.parse(request.prompt)).toEqual({providerFailures:0,incomplete:false,
    persistentChannels:[],successes:40,failures:0,retries:8,expirations:0});
   return Response.json({response:JSON.stringify({assessment:"SUCCESSFUL_SURGE"})});
  });
  expect(advice).toMatchObject({status:"advisory-only",input:"computed-evidence-v1",assessment:"SUCCESSFUL_SURGE",
   ruleAssessment:"AMBIGUOUS",agreesWithRules:false});
  expect(guide.steps.join(" ")).toContain("8 retries");
  expect(guide.steps[0]).not.toMatch(/Watch capacity/);
  const result={...report,modelAdvice:advice};
  expect(operatorGuide(result)).toEqual(guide);
 });
 it("uses the same seven fields and instructions as the tested brief for every case",async()=>{
  const mock=(requests:string[])=>async(_url:unknown,init?:RequestInit)=>{
   const {system,prompt}=JSON.parse(String(init?.body));
   if(!JSON.parse(prompt).windows)requests.push(JSON.stringify({system,prompt}));
   return Response.json({response:JSON.stringify({assessment:"INSUFFICIENT"})});
  };
  const study:string[]=[],scan:string[]=[];
  const target={runtime:"ollama",model:"qwen"};
  await compareBrief(target,mock(study));
  for(const c of briefCases())await qwenObservation(c.windows,target,mock(scan));
  expect(study).toHaveLength(15);
  expect(scan).toEqual(study);
 });
});
