import { probeLlama } from "../lib/llama-server.mjs";
import { chooseQwen,evaluatePatterns,compareInstructions,compareBrief } from "../lib/sentinel-patterns.mjs";

async function run(){
 const args=process.argv.slice(2);
 if(args.length>1||args.length===1&&!["--compare","--brief"].includes(args[0])){
  console.error("Usage: npm run sentinel:llama [-- --compare | --brief]");
  return false;
 }
 const probe=await probeLlama();
 console.log("llama.cpp",probe.host,"—",probe.message);
 if(!probe.targets.length)return false;
 let target;
 try{target=chooseQwen(probe.targets,process.env.HUMANLAND_SENTINEL_MODEL)}
 catch{
  console.log("Select one loaded model with HUMANLAND_SENTINEL_MODEL. Available names",probe.targets.map(x=>x.model));
  return false;
 }
 if(args[0]==="--brief"){
  console.log("15 new fictional cases • up to 30 local calls • no account data");
  const {rawExamples,computedEvidence}=await compareBrief(target);
  for(const [label,r] of [["Raw windows with examples",rawExamples],["Computed evidence",computedEvidence]]){
   console.log(label,"| matched",r.matched+"/"+r.cases,"| missing",r.unavailableOrInvalid,
    "| missed/extra outages",r.missedOutage+"/"+r.extraOutages,"| missed/extra reviews",r.missedReview+"/"+r.falseEscalations,"| median ms",r.p50Ms);
  }
  console.log("Disagreements • case | expected | raw | computed");
  for(const [i,row] of rawExamples.results.entries()){
   const other=computedEvidence.results[i];
   if(row.actual!==row.expected||other.actual!==row.expected)console.log([row.name,row.expected,row.actual??"missing",other.actual??"missing"].join(" | "));
  }
  return !rawExamples.unavailableOrInvalid&&!computedEvidence.unavailableOrInvalid;
 }
 if(args[0]==="--compare"){
  console.log("Comparing two prompts on",target.model,"with 54 local calls. Only fictional counts are sent.");
  const suites=await compareInstructions(target);
  for(const {suite,original,explicit,changes} of suites){
   console.log(suite,"scenarios");
   for(const [name,r] of [["Original",original],["Explicit",explicit]]){
    console.log(name,r.matched+"/"+r.cases,"matched | invalid",r.unavailableOrInvalid,"| missed/extra outages",r.missedOutage+"/"+r.extraOutages,"| missed/extra reviews",r.missedReview+"/"+r.falseEscalations,"| median/p95 ms",r.p50Ms+"/"+r.p95Ms);
   }
   for(const row of changes)console.log(row.change,row.name,row.before??"invalid","->",row.after??"invalid","expected",row.expected);
  }
  return suites.every(s=>s.original.unavailableOrInvalid===0&&s.explicit.unavailableOrInvalid===0);
 }
 console.log("Testing",target.model,"on 19 fictional scenarios. No account data is sent.");
 const result=await evaluatePatterns(target);
 console.log("Valid model answers",result.cases-result.unavailableOrInvalid,"of",result.cases);
 console.log("Matched expected assessment",result.matched,"of",result.cases);
 console.log("Missed reviews",result.missedReview,"| missed outages",result.missedOutage,"| extra reviews",result.falseEscalations);
 console.log("Median",result.p50Ms,"ms | p95",result.p95Ms,"ms");
 for(const row of result.results)if(row.actual!==row.expected)console.log(row.name,"expected",row.expected,"received",row.actual??"no valid response");
 if(result.unavailableOrInvalid)console.log("Check llama-server for timeouts or unsupported structured output. Keep any credentials private.");
 return result.cases===result.matched;
}
try{if(!await run())process.exitCode=1}
catch{console.error("Check HUMANLAND_LLAMA_PORT (1–65535) and the running local server.");process.exitCode=1}
