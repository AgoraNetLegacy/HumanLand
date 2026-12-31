import {describe,it,expect,vi} from "vitest";
import {assessOutcomes,events} from "../lib/sentinel-outcomes.mjs";
import {operatorGuide} from "../lib/sentinel-guide.mjs";
import {buildSentinelReport} from "../lib/sentinel.mjs";
import {boundaryCases,patternCases,studyInstructions,transferCases,reviewInstructions,formatReview} from "../lib/sentinel-patterns.mjs";
import {observations,disrupted} from "../sentinel-trial/populations.mjs";
import {metrics,predictors,runForecast} from "../sentinel-trial/forecast.mjs";
import {studyHtml} from "../sentinel-trial/report.mjs";

describe("offline Sentinel study",()=>{
  it("uses reproducible windows with the future strictly after the current minute",()=>{
    function take(seed:number){
      const rows=observations(seed);
      return Array.from({length:50},()=>rows.next().value!);
    }
    const sample=take(0);
    expect(sample).toEqual(take(0));
    expect(sample).not.toEqual(take(1));
    expect(()=>observations(-1).next()).toThrow();
    for(const [i,row] of sample.slice(0,-2).entries()){
      expect(row.windows).toHaveLength(5);
      expect(Object.keys(row.windows[0])).toEqual(events);
      expect(sample[i+1].windows.slice(1)).toEqual(row.windows.slice(0,4));
      const future=[sample[i+1].windows[0],sample[i+2].windows[0]];
      if(future.every(t=>!t.sampleLoss))expect(row.futureDisruption).toBe(future.every(disrupted));
    }
  });
  it("keeps deliberate lookalikes in one split with identical evidence",()=>{
    const stream=observations();
    const rows=Array.from({length:4000},()=>stream.next().value!);
    for(const index of [0,2000]){
      const a=rows.slice(index,index+1000), b=rows.slice(index+1000,index+2000);
      expect(a[0].family).not.toBe(b[0].family);
      expect(b.every((r,i)=>r.paired&&!a[i].paired&&r.split===a[i].split&&r.cohort===a[i].cohort)).toBe(true);
      const evidence=(r:typeof a[number])=>[r.windows,r.futureDisruption];
      expect(JSON.stringify(a.map(evidence))===JSON.stringify(b.map(evidence))).toBe(true);
    }
  });
  it("withholds incomplete forecasts and excludes unrelated fields",()=>{
    const safe=[{actionAccepted:13,expired:9},{},{},{},{}];
    expect(predictors([{...safe[0],futureDisruption:true,handle:"sentinel-test"},...safe.slice(1)])).toEqual(predictors(safe));
    expect(predictors(safe.slice(1))).toBeNull();
    for(const gap of [{sampleLoss:1},{proofRejected:10000}])expect(predictors([...safe.slice(1),gap])).toBeNull();
    expect(metrics({hits:0,misses:0,falseAlarms:0,correctQuiet:1})).toMatchObject({precision:null,recall:null,f1:null});
  });
  it("reproduces the frozen study, exclusions, stress cases and safe offline report",async()=>{
    const forecast=runForecast();
    expect(forecast).toMatchObject({participants:10000,scenarios:100,total:100000,
      dataSha256:"f1c476019c3e5c4a2663b212ed5b10717d525889392f00b8c2512cfe01723e98",
      sizes:{train:{populations:[0,1,2,3,4,5]},validation:{populations:[6,7]},test:{populations:[8,9],overlap:7}},
      validation:{threshold:.49},test:{scored:15228,positives:2477,onset:{positives:402,predicted:69}}});
    for(const s of Object.values(forecast.sizes)){
      expect(s.paired+s.incomplete+s.overlap+s.usable).toBe(s.generated);
    }
    const results: (typeof forecast.test)[]=[forecast.test,...Object.values<typeof forecast.test>(forecast.byFamily),
      ...Object.values<typeof forecast.test>(forecast.stressTest)];
    for(const result of results){
      for(const m of Object.values(result.methods)){
        expect(m.hits+m.misses).toBe(result.positives);
        expect(m.hits+m.falseAlarms+m.misses+m.correctQuiet).toBe(result.scored);
      }
    }
    expect(Object.keys(forecast.stressTest)).toHaveLength(4);
    expect(forecast.byFamily["slow-connections"].methods.logistic.misses).toBe(189);
    const suites=await studyInstructions({runtime:"ollama",model:"qwen"},async()=>
      Response.json({response:JSON.stringify({assessment:"INSUFFICIENT"})}));
    const html=studyHtml({forecast,qwen:{model:"<script>bad()</script>",suites,version:"triage-instructions-v1"}});
    expect(html).toContain("9/42");
    expect(html).toContain("&lt;script&gt;bad()");
    expect(html).not.toMatch(/<script|https?:|<form|<iframe/i);
    expect(studyHtml({forecast,qwen:null})).toContain("Qwen was skipped");
  },60000);
});

describe("advisory-only instructions",()=>{
  it("retains authoritative operator guidance through contradictory advice and simultaneous problems",()=>{
    const report=buildSentinelReport([{layer:"global",scope:"checkpoint",activeBuckets:1,nearLimitBuckets:1,
      exhaustedBuckets:1,rejectionObservedBuckets:1}],new Date(0),[{providerUnavailable:1,expired:9,cooldown:8},{sampleLoss:1}]);
    const contradictory={...report,modelAdvice:{assessment:"SUCCESSFUL_SURGE",action:"ban"}};
    const guide=operatorGuide(contradictory);
    expect(guide.authority).toBe("operator-review-only");
    expect(guide.steps[0]).toMatch(/provider/);
    expect(guide.steps.join(" ")).toMatch(/counter delivery.*refused traffic.*slow connection.*assistive technology/);
    expect(JSON.stringify(guide)).not.toMatch(/SUCCESSFUL_SURGE|ban/);
  });
  it("separates fresh hand-labeled cases from previous fixtures",()=>{
    const initial=new Set([...patternCases(),...boundaryCases()].map(c=>JSON.stringify(c.windows)));
    const fresh=transferCases();
    expect(new Set(fresh.map(c=>JSON.stringify(c.windows))).size).toBe(15);
    for(const c of fresh){
      expect(initial.has(JSON.stringify(c.windows))).toBe(false);
      expect(assessOutcomes(c.windows).assessment).toBe(c.expected);
    }
  });
  it("rotates all prompts over the same blinded input and scores each response independently",async()=>{
    const requests:{prompt:string;system:string}[]=[];
    const suites=await studyInstructions({runtime:"ollama",model:"qwen"},async(_url,init)=>{
      const request=JSON.parse(String(init?.body));
      requests.push(request);
      return Response.json({response:JSON.stringify({assessment:request.system.includes("Examples (")?"AMBIGUOUS":"INSUFFICIENT"})});
    });
    expect(requests).toHaveLength(126);
    const inputs=[...patternCases(),...boundaryCases(),...transferCases()];
    for(const [i,input] of inputs.entries()){
      const group=requests.slice(3*i,3*i+3);
      expect(new Set(group.map(r=>r.system)).size).toBe(3);
      expect(group[0].system).toBe(requests[i%3].system);
      for(const r of group)expect(JSON.parse(r.prompt)).toEqual({windows:input.windows});
    }
    expect(suites.map(s=>s.original.cases)).toEqual([19,8,15]);
    expect(suites[2].examples?.matched).toBe(3);
    const saved={version:"triage-instructions-v1",suites};
    suites[0].original.matched=12345; // Saved totals and arbitrary fields must not affect the review.
    const review=reviewInstructions({...saved,model:"private-value"});
    expect(review).toMatchObject({outages:7,reviews:9});
    expect(review.totals[0]).toMatchObject({matched:9,cases:42,missedOutage:7,missedReview:9});
    expect(review.totals[2]).toMatchObject({matched:10,cases:42});
    const text=formatReview(review);
    expect(text).toContain("transfer/outage-with-expiry | PROVIDER_INCIDENT | INSUFFICIENT | INSUFFICIENT | AMBIGUOUS");
    expect(text).not.toMatch(/private-value|12345/);
    for(const patch of [{actual:"private-value"},{expected:"AMBIGUOUS"},{skipped:true},{name:"private-value"}]){
      const tampered=structuredClone(saved);
      Object.assign(tampered.suites[0].original.results[0],patch);
      expect(()=>reviewInstructions(tampered)).toThrow();
    }
    expect(()=>reviewInstructions({...saved,suites:suites.slice(0,2)})).toThrow();
    expect(()=>reviewInstructions({...saved,version:"unknown"})).toThrow();
    expect(suites[2].exampleChanges).toContainEqual(expect.objectContaining({change:"regressed"}));
  });
  it("bounds repeated failures and keeps skipped inputs in the denominator",async()=>{
    const failed=vi.fn(async()=>{throw Error("private failure")});
    const suites=await studyInstructions({runtime:"ollama",model:"qwen"},failed);
    expect(failed).toHaveBeenCalledTimes(3);
    const report=reviewInstructions({version:"triage-instructions-v1",suites});
    expect(report.totals[2]).toMatchObject({cases:42,unavailableOrInvalid:42,skipped:41,missedOutage:7});
    expect(formatReview(report)).toContain("skipped");
    expect(suites[0].original).toMatchObject({cases:19,matched:0,skipped:18,unavailableOrInvalid:19});
    expect(suites[2].examples).toMatchObject({cases:15,skipped:15,p50Ms:null,p95Ms:null});
    expect(JSON.stringify(suites)).not.toContain("private failure");
  });
});
