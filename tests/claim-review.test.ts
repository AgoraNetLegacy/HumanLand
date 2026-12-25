import {describe,expect,it} from "vitest";
import {waterInquiry} from "../lib/issues/water-inquiry";
import {waterId,traceOrigins,reviewStatus,shortfall} from "../lib/issues/claim-review";
import {library,issueDocument} from "../lib/issues/library";
import pins from "../lib/issues/releases.json";

describe("Water claim examination",()=>{
  it("keeps the original public citations and the teaching material separate",()=>{
    const before=JSON.stringify(library);
    const q=waterInquiry();
    expect([q.plan,q.map,q.walk].map(e=>e.digest)).toEqual(pins[waterId].slice(3,6));
    expect(q.map.source.finding).toContain("81 homes");
    expect(q.walk.source.limit).toContain("one weekday");
    expect(q.walk.dissent).toBe(q.map.dissent);
    expect(q.map.previous).toBe(q.plan.digest);
    expect(q.walk.previous).toBe(q.map.digest);
    expect(q.articles.map(a=>a.origin)).toEqual([q.map.digest+"#measure.observed",q.map.digest+"#measure.observed"]);
    q.map.source.title="Local exercise";
    expect(JSON.stringify(library)).toBe(before);
    expect(before).not.toContain("East Park Bulletin");
    expect(library.flatMap(i=>i.editions)).toHaveLength(12);
    expect(issueDocument(waterId,"5")?.record.measure?.observed).toBe(81);
  });
  it("preserves one known origin across twenty retellings without inferring independence",()=>{
    const {articles}=waterInquiry();
    const repeated=Array.from({length:20},(_,i)=>({...articles[0],title:"Report "+i}));
    expect(traceOrigins(repeated,null)).toEqual({origins:1,unresolved:0});
    expect(traceOrigins(articles,1)).toEqual({origins:1,unresolved:1});
    expect(traceOrigins([...articles,{origin:null}],0)).toEqual({origins:1,unresolved:2});
    expect(traceOrigins(articles.slice(1),0)).toEqual({origins:0,unresolved:1});
    expect(traceOrigins(articles,null)).toEqual({origins:1,unresolved:0});
  });
  it("flags only the directly cited field on the original revision",()=>{
    const {map,walk,decisions:[estimate,pledge]}=waterInquiry();
    expect(reviewStatus(estimate,map,walk)).toBe("Review needed");
    expect(reviewStatus(pledge,map,walk)).toBe("Outside correction");
    expect(reviewStatus({...pledge,citation:map.digest},map,walk)).toBe("Unchanged");
    expect(reviewStatus({...estimate,value:82},map,walk)).toBe("Outside correction");
    expect(reviewStatus(estimate,map,{...walk,previous:null})).toBe("Outside correction");
    expect(reviewStatus(estimate,map,{...walk,measure:{...walk.measure,observed:null}})).toBe("Unknown");
    expect(reviewStatus(estimate,map,walk)).toBe("Review needed");
    expect(estimate.value).toBe(81);
  });
  it("distinguishes the gap to target from the homes still outside reach",()=>{
    const {plan,before,after}=waterInquiry();
    const {target,total}=plan.measure;
    expect([shortfall(target,before),shortfall(target,after),total-after]).toEqual([9,18,28]);
    expect(shortfall(90,95)).toBe(0);
  });
});
