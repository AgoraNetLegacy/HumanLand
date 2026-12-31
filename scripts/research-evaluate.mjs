import baselineV3 from "./research-baseline-v3.json" with {type:"json"};
import {fresh,gaps} from "./research-expansion.mjs";
// MR-005. Only the fixed, bundled fictional cases reach the research adapter.
import baselineV2 from "./research-baseline-v2.json" with {type:"json"};
import {keywordSources} from "./research-rank.mjs";
import {controlKeys,scenarioKeys,scenarioQuestion} from "./research-scenarios.mjs";
import baseline from "./research-baseline.json" with {type:"json"};
import {createInterface} from "node:readline/promises";
import {pathToFileURL} from "node:url";
import {researchTask, researchTarget, suggest, suggestRanked, suggestVerified} from "./research-local.mjs";

// Targets are editorial review aids, never sent to the model or shown before selection.
const trials = [
  ["WATER","5","compare",[4,5],"Trial target and initial map count"],
  ["WATER","6","compare",[5,6],"Map count and field correction"],
  ["WATER","6","access",[6],"Wheelchair access was not measured"],
  ["HOUSING","3","compare",[2,3],"Original and trial bus connections"],
  ["HOUSING","3","timing",[2],"Workers may leave the ward late"],
  ["GOVERNANCE","3","challenge",[1],"Naming an office does not clarify its authority"]
];

const references=[
  [1],[2,3],[4,5],[5],[5,6],[6],[6],[4,6],
  [1],[2],[3],[3],[2,3],[1],[2,3],[1,3],
  [1],[2],[3],[2],[2,3],[2,3],[1,3],[1,2]
];

export function score(rows){
  const valid=rows.filter(r=>r.status==="valid");
  const covered=valid.filter(r=>r.expected.every(n=>r.sources.includes(n)));
  return {valid:valid.length,covered:covered.length,
    firstChoice:valid.filter(r=>r.expected.includes(r.sources[0])).length,
    exact:covered.filter(r=>r.expected.length===r.sources.length).length,
    extra:valid.filter(r=>r.sources.some(n=>!r.expected.includes(n))).length};
}

export function baselineScore(){
  return score(baseline.rows.map(([topic,version,task,sources],i)=>{
    const [t,v,k,expected]=trials[i];
    if(topic!==t||version!==v||task!==k)throw Error("Baseline tasks changed.");
    return {status:"valid",sources,expected};
  }));
}

const allTasks=[...trials,...scenarioKeys.map((key,i)=>[...key,references[i]])];

const freshKeys=[
  [1],[1],[2],[2],[3],[3],[4],[4],[5],[5],[6],[6],[6],[6],[4,5],[1,4],
  [1],[1],[1],[1],[2],[2],[2],[2],[3],[3],[3],[3],[2,3],[1,2],[1,3],[2,3],
  [1],[1],[1],[1],[2],[2],[2],[2],[3],[3],[3],[3],[3],[3],[1,3],[2,3]
];
const expanded=[...allTasks,...fresh.map(([t,v,q],i)=>[t,v,"fresh-"+(i+1),freshKeys[i],q])];
const negatives=[...controlKeys,...gaps.map(([t,v],i)=>[t,v,"gap-"+(i+1)])];
export const recordedV3=n=>recordedV2(n,baselineV3);

export function recordedV2(n,baselineV2Data=baselineV2){
  if(baselineV2Data.rows.length!==allTasks.length)throw Error("Baseline length changed");
  return score(baselineV2Data.rows.slice(0,n).map(([topic,version,task,sources],i)=>{
    const [t,v,k,expected]=allTasks[i];
    if(topic!==t||version!==v||task!==k)throw Error("Baseline tasks changed");
    return {status:"valid",sources,expected};
  }));
}

function failure(error){
  return error.code==="MODEL_REFUSAL"?"refused":error.code==="INVALID_SELECTION"?"invalid":"unavailable";
}

export async function evaluate({fetcher=fetch,reader,progress=()=>{},extended=false,full=false,mode="v3",checkOrder=false}={}) {
  if(!["v2","v3","v4","keywords"].includes(mode)||checkOrder&&(reader||!["v3","v4"].includes(mode)))throw Error("Invalid mode");
  const tasks=full?expanded:extended?allTasks:trials;
  const run=mode==="v4"?suggestVerified:mode==="v3"?suggestRanked:suggest;
  const checks=(full||extended)&&["v3","v4"].includes(mode)&&!reader?(full?negatives:controlKeys):[];
  const cases=tasks.map(([topic,version,task,expected,reason])=>{
    const id="HL-"+topic+"-0001";
    const spec=researchTask(id,version,task);
    if(!expected?.length||expected.some(n=>!spec.data.sources[n-1]))throw Error("Missing reference");
    return {topic,id,version,task,expected,reason:reason??scenarioQuestion(id,version,task),spec};
  });
  let target;
  if(!reader && mode!=="keywords"){
    try{target=await researchTarget(fetcher)}
    catch{throw Object.assign(Error("No unique local model available."),{code:"NO_MODEL"})}
  }
  const rows=[],keywords=[],controls=[];
  for (const [i,c] of cases.entries()) {
    const {topic,id,version,task,expected,reason,spec}=c;
    const {data,readerPrompt,schema}=spec;
    const keywordStart=performance.now();
    const matches=keywordSources(spec);
    keywords.push({expected,status:matches?"valid":"abstained",sources:matches??[]});
    progress(i+1,cases.length+checks.length);
    const start=mode==="keywords"?keywordStart:performance.now();
    let withheld=null,citations=[],sources=[],focus=null,status="valid",order=null;
    if(reader){
      sources=await reader({topic,version,task,data,readerPrompt,schema});
      if(!sources.length)status="skipped";
    }else if(mode==="keywords"){
      sources=matches??[];
      if(!matches)status="abstained";
    }else{
      try{
        const packet=await run(id,version,fetcher,task,target,false,r=>{withheld=r});
        if(packet)({sources,focus,citations=[]}=packet.selection);
        else status="abstained";
      }catch(error){status=failure(error)}
    }
    const ms=Math.round(performance.now()-start);
    if(checkOrder){
      order="incomplete";
      if(status==="valid"||status==="abstained"){
        try{
          const repeat=await run(id,version,fetcher,task,target,true);
          const again=repeat?.selection.sources??[];
          order=again.join(",")===sources.join(",")?"same":"changed";
        }catch{order="incomplete"}
      }
    }
    rows.push({topic,version,task,status,sources,focus,ms,order,withheld,citations,
      expected,reason,missing:status==="valid"?expected.filter(n=>!sources.includes(n)):null});
  }
  for(const [topic,version,task] of checks){
      progress(tasks.length+controls.length+1,tasks.length+checks.length);
      let status,withheld=null;
      try{
        const packet=await run("HL-"+topic+"-0001",version,fetcher,task,target,false,r=>{withheld=r});
        status=packet?"suggested":"abstained";
      }catch(error){status=failure(error)}
      controls.push({topic,version,task,status,withheld});
  }
  return {mode:reader?"unassisted reader":mode,rows,controls,keywords:score(keywords),...score(rows)};
}

export function parseChoice(input,schema) {
  if(input.trim()==="-")return [];
  const {minItems,maxItems,items}=schema.properties.sources;
  const values=input.trim().split(/[ ,]+/);
  if(values.length<minItems||values.length>maxItems||values.some(v=>!/^\d+$/.test(v)))return null;
  const ids=values.map(Number);
  return new Set(ids).size===ids.length&&ids.every(n=>n>=1&&n<=items.maximum)?ids:null;
}

function manualReader(terminal){
  return async ({topic,version,task,data,readerPrompt,schema})=>{
    console.log("\n"+topic+" edition "+version+" · "+task);
    console.log(data.question,data.context,"\nAssumption ·",data.assumption,"\nDissent ·",data.dissent);
    for(const s of data.sources)console.log("\nS"+s.number,s.title,s.date,s.finding,s.method,s.limit);
    console.log("\n"+readerPrompt);
    for(;;){
      const choice=parseChoice(await terminal.question("Source numbers in order, or - to skip > "),schema);
      if(choice)return choice;
      console.log("Use distinct source numbers from this edition. Comparisons require two.");
    }
  };
}

function printReport(report){
  const {mode,rows}=report;
  console.log("\nHumanLand MR-005 · "+mode);
  for(const r of rows){
    console.log(r.topic+" "+r.version+" "+r.task+" · "+r.status+(r.withheld?" ("+r.withheld+")":"")+" · "+r.ms+" ms · selected "+(r.sources.join(",")||"—")+
      (r.citations.length?" · "+r.citations.map(c=>"S"+c.number+" "+c.field+" "+c.role).join(", "):"")+
      (r.order?" · reordered "+r.order:"")+(r.focus?" · focus "+r.focus:"")+" · reference "+r.expected.join(",")+
      (r.missing?.length?" · missing "+r.missing.join(","):"")+" · "+r.reason);
  }
  function summary(label,result,n){
    console.log(label+" · usable "+result.valid+"/"+n+" · coverage "+result.covered+"/"+n+
      " · first choice "+result.firstChoice+"/"+n+" · exact sets "+result.exact+"/"+n+" · with extras "+result.extra+"/"+n);
  }
  summary("Recorded v1 Qwen",baselineScore(),trials.length);
  const n=Math.min(rows.length,allTasks.length);
  summary("Recorded v2 Qwen",recordedV2(n),n);
  summary("Recorded v3 Qwen",recordedV3(n),n);
  summary("Current matched benchmark",score(rows.slice(0,n)),n);
  if(rows.length>n)summary("New questions",score(rows.slice(n)),rows.length-n);
  if(mode!=="keywords")summary("Keyword overlap",report.keywords,rows.length);
  summary("Current matched tasks",score(rows.slice(0,trials.length)),trials.length);
  if(rows.length>trials.length){
    summary("Additional scenarios",score(rows.slice(trials.length,n)),n-trials.length);
    summary("All tasks",report,rows.length);
  }
  console.log("Abstentions on scored tasks "+rows.filter(r=>r.status==="abstained").length+"/"+rows.length);
  if(rows[0].order)console.log("Reordered rankings · same "+rows.filter(r=>r.order==="same").length+
    " · changed "+rows.filter(r=>r.order==="changed").length+" · incomplete "+rows.filter(r=>r.order==="incomplete").length);
  if(mode==="v4"){
    console.log("Withheld on scored tasks · "+["insufficient","disagreement","pair","history"].map(reason=>
      reason+" "+rows.filter(r=>r.withheld===reason).length).join(" · "));
    if(rows[0].order)console.log("Same nonempty ranking on "+rows.filter(r=>r.order==="same"&&r.status==="valid").length+" of "+report.valid+" initial selections");
  }
  if(report.controls.length){
    const withheld=report.controls.filter(c=>c.status==="abstained").length;
    const suggested=report.controls.filter(c=>c.status==="suggested").length;
    console.log("Missing evidence · abstained "+withheld+"/"+report.controls.length+" · suggested "+suggested+" · errors "+(report.controls.length-withheld-suggested));
    if(mode==="v4")console.log("Both passes found insufficient evidence on "+report.controls.filter(c=>c.withheld==="insufficient").length+"/"+report.controls.length+" controls");
    for(const c of report.controls)if(c.status!=="abstained")console.log(c.topic+" "+c.task+" · "+c.status+" · "+scenarioQuestion("HL-"+c.topic+"-0001",c.version,c.task));
  }
  console.log("Editorial source coverage only. Check omissions in context. These results cannot establish fairness, truth or reader understanding.");
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let terminal;
  try{
    const args=process.argv.slice(2);
    if(new Set(args).size!==args.length||args.some(a=>!["--manual","--full","--extended","--check-order","--keywords","--v2","--v3","--v4"].includes(a)))throw Error();
    if(args.filter(a=>["--manual","--keywords","--v2","--v3","--v4"].includes(a)).length>1)throw Error();
    const mode=args.includes("--keywords")?"keywords":args.includes("--v2")?"v2":args.includes("--v4")?"v4":"v3";
    if(args.includes("--manual"))terminal=createInterface({input:process.stdin,output:process.stdout});
    const report=await evaluate({mode,full:args.includes("--full"),checkOrder:args.includes("--check-order"),extended:args.includes("--extended"),reader:terminal?manualReader(terminal):undefined,
      progress:(i,n)=>console.error("Research comparison "+i+" of "+n)});
    printReport(report);
    if(report.rows.some(r=>!["valid","abstained"].includes(r.status)||r.order==="incomplete")||
       report.controls.some(c=>!["suggested","abstained"].includes(c.status)))process.exitCode=1;
  }catch(error){
    if(error.code==="NO_MODEL")console.error("No model run. Check llama-server, HUMANLAND_LLAMA_PORT and the loaded Qwen model. Use --manual to work offline.");
    else console.error("No complete report. Run research:evaluate with a loaded local Qwen model and the correct port, or add --manual for a reader session. Check the bundled editions.");
    process.exitCode=1;
  }finally{terminal?.close()}
}
