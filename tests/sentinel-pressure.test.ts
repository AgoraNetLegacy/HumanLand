import {describe,expect,it,vi} from "vitest";
import {pressureSnapshot,pressureWatch} from "../lib/sentinel-pressure.mjs";
import {buildSentinelReport,localSentinelAdvice} from "../lib/sentinel.mjs";
import {operatorGuide} from "../lib/sentinel-guide.mjs";
import {pressureCases,pressureStudy} from "../sentinel-trial/pressure.mjs";
import {makeDrill,operatorCases,checks} from "../sentinel-trial/operator.mjs";
import {probeLlama} from "../lib/llama-server.mjs";

function report(scope="workshop",activeBuckets=20,repeated=true,nearLimitBuckets=0){
 return buildSentinelReport([
  {layer:"global",scope,activeBuckets:1,nearLimitBuckets:1},
  {layer:"account",scope,activeBuckets,nearLimitBuckets,repeated}
 ]);
}
describe("aggregate pressure watch",()=>{
 it("does not associate broad demand with specific people or infer repeated activity from volume",()=>{
  expect(pressureSnapshot(report("workshop",19))).toEqual({wide:[],repeated:[]});
  expect(pressureSnapshot(report("workshop",20,false))).toEqual({wide:["workshop"],repeated:[]});
  expect(pressureSnapshot(report("workshop",20,true,1))).toEqual({wide:[],repeated:[]});
  expect(pressureSnapshot(report("invalid"))).toEqual({wide:[],repeated:[]});
  expect(pressureSnapshot(report())).toEqual({wide:["workshop"],repeated:["workshop"]});
  expect(report().findings).toMatchObject([{type:"WIDE_ACTIVITY_UNDER_PRESSURE",affectedBuckets:20},{type:"NEAR_LIMIT"}]);
 });
 it("requires separated samples in the same scope and resets after interruptions",()=>{
  const watch=pressureWatch();
  for(const time of [0,30000,59999])expect(watch(report(),time).sustainedRepeat).toEqual([]);
  const p=watch(report(),60000);
  expect(p.sustainedRepeat).toEqual(["workshop"]);
  expect(operatorGuide(report(),p).steps.at(-1)).toContain("scheduled meeting");
  expect(watch(report("workshop",20,false),90000)).toMatchObject({sustainedRepeat:[],sustainedWide:["workshop"]});
  expect(watch(report(),120000).sustainedRepeat).toEqual([]);
  expect(watch(report("admission"),150000).sustainedRepeat).toEqual([]);
  expect(watch(report(),180000).sustainedWide).toEqual([]);
  watch(report(),210000);
  expect(watch(report(),260000).sustainedWide).toEqual([]);
  watch(report(),290000);
  expect(watch(report(),100).sustainedRepeat).toEqual([]);
  expect(()=>watch(report(),NaN)).toThrow();
 });
 it("keeps the threshold out of the existing AI adapter",async()=>{
  const r=report();
  await localSentinelAdvice(r,"local-test",async(_url,init)=>{
   expect(String(init?.body)).not.toMatch(/repeatScopes|sustainedRepeat|"repeated"/);
   return Response.json({response:JSON.stringify({disposition:"OPERATOR_REVIEW",priority:r.findings.map(f=>f.id)})});
  });
 });
 it("counts errors against future refusals and preserves exact-cap and identical controls",()=>{
  const study=pressureStudy();
  expect(study).toMatchObject({cases:240,refusals:120,observed:120,falseRefusals:0,
   metrics:{wide:{caught:96,missed:24,falseWarnings:120},sustainedRepeat:{caught:48,missed:72,falseWarnings:48}}});
  const cases=pressureCases();
  for(let i=0;i<cases.length;i+=10){
   expect(cases[i+2].before).toEqual(cases[i+3].before);
   expect(cases[i+2].before).toEqual(cases[i+5].before);
   expect(cases[i+5].before).toEqual(cases[i+6].before);
   expect(cases[i+2].before.map((r:ReturnType<typeof report>)=>r.groups)).toEqual(cases[i+4].before.map((r:ReturnType<typeof report>)=>r.groups));
   expect(cases[i+2].refused).toBe(false);
   expect(cases[i+5].refused).toBe(true);
  }
 });
});
const discover=async()=>(await probeLlama(async()=>Response.json({data:[{owned_by:"llamacpp",id:"Qwen-35B"}]}))).targets[0];
const response=(value:object)=>Response.json({choices:[{message:{content:JSON.stringify(value)}}]});
describe("local operator exercise",()=>{
 it("runs without a model or network and prioritizes outages ahead of refusals",async()=>{
  const fetcher=vi.fn();
  const d=await makeDrill({fetcher});
  expect(fetcher).not.toHaveBeenCalled();
  expect(d).toMatchObject({attempted:0,valid:0,assigned:0});
  expect(d.tasks).toHaveLength(16);
  for(const t of operatorCases()){
   if(t.expected==="PROVIDER")expect(t.steps[0]).toContain("provider");
   if(t.expected==="CAPACITY")expect(t.steps[0]).toContain("refused");
  }
 });
 it("balances variants, sends only fictional evidence and leaves the guide unchanged",async()=>{
  const target=await discover();
  const prompts:string[]=[];
  const d=await makeDrill({target,fetcher:async(url,init)=>{
   expect(String(url)).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/v1\/chat\/completions$/);
   expect(init?.redirect).toBe("error");
   prompts.push(JSON.parse(String(init?.body)).messages[1].content);
   return response({check:"MONITOR"});
  }});
  expect(d).toMatchObject({attempted:8,valid:8,assigned:8});
  expect(prompts).toEqual(d.tasks.filter(t=>t.assisted).map(t=>JSON.stringify(t.evidence)));
  for(const code of Object.keys(checks)){
   const group=d.tasks.filter(t=>t.expected===code);
   expect(group.filter(t=>t.assisted).length).toBe(group.length/2);
  }
  for(const t of d.tasks){
   expect(t.suggestion).toBe(t.assisted?"MONITOR":null);
   expect(operatorCases()).toContainEqual({evidence:t.evidence,expected:t.expected,steps:t.steps});
  }
 });
 it("discards arbitrary text and stops after three consecutive invalid suggestions",async()=>{
  const target=await discover();
  const replies=[{check:"private-text"},{check:"MONITOR",other:"private-text"},{check:"__proto__"}];
  const d=await makeDrill({target,fetcher:async()=>response(replies.shift()!)});
  expect(d).toMatchObject({attempted:3,valid:0,assigned:8});
  expect(JSON.stringify(d)).not.toContain("private-text");
  expect(d.tasks.every(t=>t.suggestion===null)).toBe(true);
 });
});
