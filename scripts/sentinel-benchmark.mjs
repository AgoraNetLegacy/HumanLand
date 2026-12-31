import { benchmarkSentinel } from "../lib/sentinel-benchmark.mjs";
const args=process.argv.slice(2);
const models=args[0]==="--models"?args.slice(1):[];
if(args.length&&(!models.length||models.length>3||new Set(models).size!==models.length||models.some(m=>!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(m)||/cloud/i.test(m))))throw Error("Usage: npm run sentinel:benchmark [-- --models installed-model:tag [model2 model3]]");
// Run one model at a time. No automatic download, cloud API, real database or
// user traffic. The existing adapter uses a fixed loopback address and unloads
// the model after each case; timeouts and malformed answers count as failures.
const results=[await benchmarkSentinel()];
for(const model of models){
 console.error(`Benchmarking ${model} (fictional aggregates, cold calls)`);
 results.push(await benchmarkSentinel({model}));
}
console.log(JSON.stringify({version:"humanland-sentinel-benchmark-v1",fictional:true,
 limitations:["Measures prioritization and policy agreement, not detection or personhood accuracy.","No-findings cases do not invoke the model and are excluded from model scores.","Cold-call latency includes runtime loading and any timeout.","Model tag is operator supplied; record model digest, runtime version and hardware separately for reproducibility."],
 results},null,2));
if(results.some(r=>r.allCriteriaPassed!==r.scoredCases))process.exitCode=1;
