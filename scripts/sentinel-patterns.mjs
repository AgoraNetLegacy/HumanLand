import { discoverQwen,chooseQwen,evaluatePatterns } from "../lib/sentinel-patterns.mjs";
const args=process.argv.slice(2);
if(args.length>1||args.length&&!["--qwen","--list"].includes(args[0]))throw Error("Use --list, --qwen, or no arguments for local rules only.");
const matches=args.length?await discoverQwen(fetch,process.env.HUMANLAND_SENTINEL_RUNTIME):[];
if(args[0]==="--list"){
 console.log(JSON.stringify(matches,null,2));
}else{
 const rules=await evaluatePatterns();
 const report={version:"humanland-patterns-v1",synthetic:true,task:"Operational triage, no human or bot labels",rules};
 if(args[0]==="--qwen"){
  try{
   const target=chooseQwen(matches,process.env.HUMANLAND_SENTINEL_MODEL);
   console.error("Evaluating loaded model",target.model,"on",target.runtime);
   report.localModel=await evaluatePatterns(target);
   if(report.localModel.matched!==report.localModel.cases)process.exitCode=1;
  }catch{
   report.localModel={status:"unavailable-or-ambiguous",candidates:matches};
   console.error("Check the local model server. Run npm run sentinel:patterns -- --list to see loaded Qwen names.");
   process.exitCode=1;
  }
 }
 console.log(JSON.stringify(report,null,2));
 if(rules.matched!==rules.cases)process.exitCode=1;
}
