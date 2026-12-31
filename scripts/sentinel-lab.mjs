import { readAssuranceWindows,assessOutcomes } from "../lib/sentinel-outcomes.mjs";
import { pressureWatch } from "../lib/sentinel-pressure.mjs";
import { operatorGuide } from "../lib/sentinel-guide.mjs";
import { discoverQwen,chooseQwen,qwenObservation } from "../lib/sentinel-patterns.mjs";
import { PrismaClient } from "@prisma/client";
import { collectSentinelReport, localSentinelAdvice, simulateSentinel } from "../lib/sentinel.mjs";
import { setTimeout as delay } from "node:timers/promises";

const [mode="scan",flag,...extra]=process.argv.slice(2);
const qwen=flag==="--qwen",ai=qwen||flag==="--ai";
let db;
try{
 if(extra.length||flag&&!ai||!["scan","watch","simulate","assurance"].includes(mode)||ai&&mode!=="scan")throw Error("Usage: npm run sentinel:lab -- scan [--ai | --qwen] | assurance | watch | simulate");
 if(mode==="simulate"){console.log(JSON.stringify({synthetic:true,scenarios:simulateSentinel()},null,2))}
 else{
  // An explicit sentinel:lab invocation defaults to the same local database as npm run demo.
  process.env.DEMO_MODE??="true";
  process.env.DATABASE_URL??="postgresql://humanland:humanland@127.0.0.1:55432/humanland?schema=public";
  if(process.env.DEMO_MODE!=="true"||process.env.NODE_ENV==="production")throw Error("Sentinel is restricted to fictional local demo data.");
  const url=new URL(process.env.DATABASE_URL||"");
  if(url.protocol!=="postgresql:"||!["localhost","127.0.0.1","[::1]"].includes(url.hostname))throw Error("Sentinel requires a local fictional PostgreSQL database.");
  db=new PrismaClient();
  const observe=pressureWatch();
  let stopping=false;process.on("SIGINT",()=>{stopping=true});process.on("SIGTERM",()=>{stopping=true});
  do{
   if(mode==="assurance"){
    const windows=await readAssuranceWindows(db);
    const triage=assessOutcomes(windows);
    const total=key=>windows.reduce((sum,row)=>sum+row[key],0);
    console.log(JSON.stringify({
     window:"Current UTC minute and previous four minutes, all local demo accounts",
     acceptedProofs:total("proofAccepted"),
     freshChecksRequested:total("freshnessRequired"),
     combinedChecks:total("combinedAccepted"),
     scheduledTurnstileChecks:total("turnstileAccepted"),
     rejectedProofs:total("proofRejected"),providerUnavailable:total("providerUnavailable"),
     incomplete:triage.flags.includes("INCOMPLETE"),
     assessment:triage.assessment,
     interpretation:triage.assessment==="INSUFFICIENT"
      ?"Too little evidence to classify traffic. An individual check may still have succeeded."
      :"Traffic assessment only. Review service conditions before acting.",
     limits:"Combined and scheduled Turnstile checks are subsets of accepted proofs. Requests count freshness errors. Counts cannot identify people, confirm a write, distinguish test providers or measure bot detection."
    },null,2));
    break;
   }
   const report=await collectSentinelReport(db);
   const pressure=observe(report);
   const guide=operatorGuide(report,pressure);
   let modelAdvice;
   if(ai){
    try{
     if(qwen){
      const target=chooseQwen(await discoverQwen(fetch,process.env.HUMANLAND_SENTINEL_RUNTIME),process.env.HUMANLAND_SENTINEL_MODEL);
      modelAdvice={target,...await qwenObservation(report.windows,target)};
     }else modelAdvice={status:"advisory-only",...await localSentinelAdvice(report,process.env.HUMANLAND_SENTINEL_MODEL)}
    }
    catch{modelAdvice={status:"unavailable-or-invalid",message:"Using deterministic findings only; no protective action was changed."}}
   }
   console.log(JSON.stringify({...report,pressure,guide,...(ai?{modelAdvice}:{})},null,2));
   if(mode==="watch"&&!stopping){for(let i=0;i<30&&!stopping;i++)await delay(1000)}
  }while(mode==="watch"&&!stopping);
 }
}catch(error){
 // Do not print database credentials, request bodies or model output on error.
 console.error("Sentinel could not complete the requested local operation. Verify the local demo is running and the arguments are valid.");
 process.exitCode=1;
}finally{await db?.$disconnect()}
