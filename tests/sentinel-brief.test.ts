import {describe,it,expect,vi} from "vitest";
import {replay} from "../sentinel-trial/replay.mjs";
import {patternCases,boundaryCases,transferCases,briefCases,compareBrief} from "../lib/sentinel-patterns.mjs";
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
