import {describe,expect,it} from "vitest";
import {waterInquiry} from "../lib/issues/water-inquiry";
import {waterId,traceWaterSources,reviewStatus,shortfall} from "../lib/issues/claim-review";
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
  it("follows both Water paths and preserves a disputed briefing without counting another origin",()=>{
    const {map}=waterInquiry();
    const clear=traceWaterSources(map.digest,"");
    expect(clear.origins).toEqual([map.digest+"#measure.observed"]);
    expect(clear.unresolved).toEqual([]);
    expect(clear.independence).toBe("unknown");
    const disputed=traceWaterSources(map.digest,"The article gives no map date.");
    expect(disputed.origins).toEqual(clear.origins);
    expect(disputed.disputes).toEqual(["bulletin-briefing"]);
    expect(disputed.links.find(link=>link.id==="bulletin-briefing")).toMatchObject({status:"disputed",reason:"The article gives no map date."});
    expect(disputed.unresolved).toEqual(["bulletin"]);
    expect(traceWaterSources(map.digest,"")).toEqual(clear);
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
