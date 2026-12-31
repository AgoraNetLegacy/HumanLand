import { measureTrial } from "../lib/facilitator-trial.mjs";
import { runFacilitator } from "../lib/facilitator-qwen.mjs";

const args=process.argv.slice(2);
if(args.length&&!(args.length===1&&args[0]==="--qwen"))throw Error("Only --qwen is supported.");
const lab=measureTrial();
console.log("HumanLand facilitator • fictional water workshop");
console.log(lab.participants,"aliases |",lab.rounds,"rounds |",lab.originals,"originals |",lab.ideas,"cards");
console.log("Visibility checks",lab.checksPassed,"/",lab.checksTotal);
for(const [label,{suggested,total}] of Object.entries(lab.counts)){
  console.log(label,"linked",suggested,"/",total);
}
lab.results.forEach(({left,right,expected,found},index)=>{
  if(found===(expected==="UNRELATED"))console.log("Check pair",index+1,"|",expected,"|",left,"|",right);
});
console.log("Templated district pairs • same topic linked",lab.audit.hits,"/",lab.audit.related,"| different topics linked",lab.audit.extra,"/",lab.audit.controls);
console.log("Other suggestions (ungraded)",lab.results.reduce((n,r)=>n+r.otherSuggestions,0));
if(lab.checksPassed!==lab.checksTotal||lab.originals!==500)process.exitCode=1;
if(args.length){
  console.log("Up to 30 local calls • fictional text only");
  try{
    const {model,rows}=await runFacilitator();
    console.log(model,"exact relation",rows.filter(r=>r.answer===r.expected).length,"/",rows.length);
    const comparable=rows.filter(r=>["PARAPHRASE","DISPUTE","UNRELATED"].includes(r.answer));
    console.log("Link decisions on answered pairs",comparable.length,"| correct links or exclusions • rules",
      comparable.filter(r=>r.found===(r.expected!=="UNRELATED")).length,"| Qwen",
      comparable.filter(r=>(r.answer==="UNRELATED")===(r.expected==="UNRELATED")).length);
    rows.forEach(({answer,expected},i)=>{
      if(answer!==expected)console.log("Pair",i+1,"expected",expected,"received",answer);
    });
    if(rows.some(r=>r.answer==="MISSING"||r.answer==="SKIPPED"))process.exitCode=1;
  }catch(e){console.error(e.message);process.exitCode=1}
}
console.log("This fixture measures suggested links. It cannot establish truth or human uniqueness.");
