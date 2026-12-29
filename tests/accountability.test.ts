import {expect,it} from "vitest";
import {categories,matchingCategories,promptId,promptTemplate} from "../lib/investigations/categories";
import {compareDistribution,fiscal,gamblingTopic,gamblingSources} from "../lib/investigations/gambling";
import {currentTarget,targets} from "../lib/investigations/review-targets";
import {dependencyQuestions,dependencyTemplate} from "../lib/investigations/dependencies";
import {links,linksFor} from "../lib/investigations/links";
import {promptValues} from "../lib/prompt-values";

it("keeps the crisis question and connects it to both health collections",()=>{
  const bridge=promptTemplate("question-addiction-and-mental-health")!;
  expect(bridge.question).toBe("Which crisis responses help people reach sustained care?");
  const peers=linksFor(bridge.title).map(e=>e.to);
  expect(peers).toContain("Care after a crisis");
  expect(peers).toContain("Treatment availability");
  expect(links).toHaveLength(154);
  for(const [search,id] of [["counseling wait","counselling-waits"],["rehab","treatment-access"],
    ["loneliness","social-isolation"],["casino","gambling-revenue"],["recusal","disclosure-and-recusal"]]){
    const labels=matchingCategories(search).flatMap(c=>c.issues.map(([label])=>promptId(label)));
    expect(labels).toContain("question-"+id);
  }
  const additions=categories.slice(15).flatMap(c=>c.issues);
  expect(additions).toHaveLength(18);
  for(const [label] of additions){
    const topic=promptId(label);
    expect(promptValues.get(topic)?.ids.length).toBeGreaterThan(1);
    expect(linksFor(label).length).toBeGreaterThan(0);
    const question=dependencyQuestions(label).find(q=>q.key==="success")!;
    expect(dependencyTemplate(question.id)?.question).toBe(question.question);
    expect(currentTarget(topic,"dependency",question.reference)).toBe(true);
  }
});

it("ties corrections to dated sources and the exact gambling question",()=>{
  const topic=promptTemplate(gamblingTopic)!;
  expect(promptId(topic.title)).toBe(gamblingTopic);
  expect(targets(topic.title)).toEqual(gamblingSources);
  expect(gamblingSources).toHaveLength(3);
  for(const record of gamblingSources){
    expect(currentTarget(gamblingTopic,"challenge",record)).toBe(true);
    expect(currentTarget(gamblingTopic,"correction",record+" stale")).toBe(false);
    expect(currentTarget("question-treatment-access","correction",record)).toBe(false);
  }
  for(const id of ["question-treatment-access","question-counselling-waits"]){
    const [original]=targets(promptTemplate(id)!.title);
    expect(original).toContain("https://");
    expect(currentTarget(id,"correction",original)).toBe(true);
    expect(currentTarget(id,"correction",original+" revised")).toBe(false);
    expect(currentTarget(gamblingTopic,"challenge",original)).toBe(false);
  }
  expect(promptTemplate("question-gambling-revenue-and-public-services")).toBeUndefined();
});

it("reconciles BCLC's income statement with the distribution, keeping cash separate",()=>{
  expect(fiscal.revenue-fiscal.expenses-fiscal.indirectTax).toBe(fiscal.netIncome);
  expect(fiscal.netIncome-fiscal.federal).toBe(fiscal.distribution);
  expect(fiscal.distribution).toBe(1_394_827);
  expect(fiscal.cashPaid).toBe(1_448_193);
  expect(compareDistribution(10,50)).toEqual({
    remaining:1_255_344_300,loss:139_482_700,replacement:69_741_350,gap:69_741_350
  });
});

it("bounds the hypothetical shortfall and rejects invalid assumptions",()=>{
  const baseline=1_394_827_000;
  for(const loss of [0,1,10,50,75,99,100])for(const coverage of [0,1,25,50,99,100]){
    const r=compareDistribution(loss,coverage);
    expect(r.gap).toBeGreaterThanOrEqual(0);
    expect(r.gap).toBeLessThanOrEqual(r.loss);
    expect(r.remaining+r.replacement+r.gap).toBeCloseTo(baseline,2);
    if(loss===0||coverage===100)expect(r.gap).toBe(0);
  }
  for(const n of [-1,101,10.5,NaN,Infinity]){
    expect(()=>compareDistribution(n,50)).toThrow(RangeError);
    expect(()=>compareDistribution(50,n)).toThrow(RangeError);
  }
});
