import { describe,expect,it,vi } from "vitest";
import { benchmarkCases,benchmarkSentinel } from "../lib/sentinel-benchmark.mjs";
describe("Sentinel advisory benchmark",()=>{
 it("compares against an explicit policy oracle and never asserts malicious identity",async()=>{
  const cases=benchmarkCases();
  expect(cases.find(c=>c.name==="distributed-pressure")!.report).toEqual(cases.find(c=>c.name==="identical-legitimate-surge")!.report);
  const result=await benchmarkSentinel();
  expect(result).toMatchObject({totalCases:13,scoredCases:13,modelCalls:0,allCriteriaPassed:13});
 });
 it("scores a schema-valid mocked local model separately from no-call cases",async()=>{
  const provider=vi.fn(async (_url:unknown,options?:RequestInit)=>{
   const prompt=JSON.parse(JSON.parse(String(options?.body)).prompt);
   expect(prompt).not.toHaveProperty("name");
   const advice={disposition:prompt.findings.some((f:{severity:string})=>f.severity!=="observe")?"OPERATOR_REVIEW":"MONITOR",priority:prompt.findings.map((f:{id:string})=>f.id)};
   return Response.json({response:JSON.stringify(advice)});
  });
  const result=await benchmarkSentinel({model:"fictional-model:1b",fetcher:provider as typeof fetch});
  expect(result).toMatchObject({totalCases:13,scoredCases:10,modelCalls:10,policyValid:10,allCriteriaPassed:10});
  expect(provider).toHaveBeenCalledTimes(10);
 });
 it("counts unavailable responses as failed rather than successful abstention",async()=>{
  const result=await benchmarkSentinel({model:"fictional-model:1b",fetcher:async()=>new Response(null,{status:503})});
  expect(result).toMatchObject({scoredCases:10,policyValid:0,allCriteriaPassed:0});
 });
 it("does not confuse valid JSON with correct severity ordering",async()=>{
  const result=await benchmarkSentinel({model:"fictional-model:1b",fetcher:async(_url,options)=>{
   const {findings}=JSON.parse(JSON.parse(String(options?.body)).prompt);
   return Response.json({response:JSON.stringify({disposition:findings.some((f:{severity:string})=>f.severity!=="observe")?"OPERATOR_REVIEW":"MONITOR",priority:findings.map((f:{id:string})=>f.id).reverse()})});
  }});
  expect(result.policyValid).toBe(10);
  expect(result.priorityCorrect).toBeLessThan(10);
 });
});
