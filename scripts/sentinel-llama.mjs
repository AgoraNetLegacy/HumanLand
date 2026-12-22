import { probeLlama } from "../lib/llama-server.mjs";
import { chooseQwen,evaluatePatterns } from "../lib/sentinel-patterns.mjs";

async function run(){
 const probe=await probeLlama();
 console.log("llama.cpp",probe.host,"—",probe.message);
 if(!probe.targets.length)return false;
 let target;
 try{target=chooseQwen(probe.targets,process.env.HUMANLAND_SENTINEL_MODEL)}
 catch{
  console.log("Select one loaded model with HUMANLAND_SENTINEL_MODEL. Available names",probe.targets.map(x=>x.model));
  return false;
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
