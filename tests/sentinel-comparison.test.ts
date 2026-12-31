import {describe,expect,it} from "vitest";
import {assessOutcomes} from "../lib/sentinel-outcomes.mjs";
import {boundaryCases,compareInstructions,patternCases} from "../lib/sentinel-patterns.mjs";

describe("paired Sentinel instruction comparison",()=>{
 it("keeps eight additional cases separate and verifies hand-authored expectations",()=>{
  const original=new Set(patternCases().map(x=>JSON.stringify(x.windows)));
  expect(boundaryCases()).toHaveLength(8);
  for(const row of boundaryCases()){
   expect(original.has(JSON.stringify(row.windows))).toBe(false);
   expect(assessOutcomes(row.windows).assessment).toBe(row.expected);
  }
 });
 it("pairs identical blinded inputs, alternates order, and preserves incorrect and unavailable results",async()=>{
  const calls:{prompt:string;instructions:string}[]=[];
  const suites=await compareInstructions({model:"qwen:35b",runtime:"ollama"},async(_url,init)=>{
   const {prompt,system}=JSON.parse(String(init?.body));
   calls.push({prompt,instructions:system});
   if(calls.length===2)throw Error("simulated timeout");
   const assessment=system.includes("indices 0")?"PROVIDER_INCIDENT":"INSUFFICIENT";
   return Response.json({response:JSON.stringify({assessment})});
  });
  expect(calls).toHaveLength(54);
  const inputs=[...patternCases(),...boundaryCases()];
  for(const [i,input] of inputs.entries()){
   const pair=calls.slice(i*2,i*2+2);
   expect(pair[0].prompt).toEqual(pair[1].prompt);
   expect(JSON.parse(pair[0].prompt)).toEqual({windows:input.windows});
   expect(pair[0].instructions).not.toBe(pair[1].instructions);
   expect(pair[i%2].instructions).toBe(calls[0].instructions);
  }
  expect(suites[0].original).toMatchObject({cases:19,matched:3,missedOutage:2,extraOutages:0});
  expect(suites[0].explicit).toMatchObject({cases:19,matched:2,missedOutage:0,extraOutages:16,unavailableOrInvalid:1});
  expect(suites[1].explicit).toMatchObject({cases:8,matched:2,extraOutages:6});
  expect(suites[0].changes).toContainEqual(expect.objectContaining({name:"quiet",change:"regressed",after:null}));
  expect(suites[0].changes).toContainEqual(expect.objectContaining({name:"provider-outage",change:"fixed"}));
 });
});
