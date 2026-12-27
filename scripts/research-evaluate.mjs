// MR-005. Only the fixed, bundled fictional cases reach the research adapter.
import {createInterface} from "node:readline/promises";
import {pathToFileURL} from "node:url";
import {researchTask, researchTarget, suggest} from "./research-local.mjs";

// Targets are editorial review aids, never sent to the model or shown before selection.
const trials = [
  ["WATER","5","compare",[4,5],"Trial target and initial map count"],
  ["WATER","6","compare",[5,6],"Map count and field correction"],
  ["WATER","6","access",[6],"Wheelchair access was not measured"],
  ["HOUSING","3","compare",[2,3],"Original and trial bus connections"],
  ["HOUSING","3","timing",[2],"Workers may leave the ward late"],
  ["GOVERNANCE","3","challenge",[1],"Naming an office does not clarify its authority"]
];

export async function evaluate({fetcher=fetch,reader,progress=()=>{}}={}) {
  const cases=trials.map(([topic,version,task,expected,reason])=>{
    const id="HL-"+topic+"-0001";
    const {data,readerPrompt,schema}=researchTask(id,version,task);
    return {topic,id,version,task,expected,reason,data,readerPrompt,schema};
  });
  let target;
  if(!reader){
    try{target=await researchTarget(fetcher)}
    catch{throw Object.assign(Error("No unique local model available."),{code:"NO_MODEL"})}
  }
  const rows=[];
  for (const [i,c] of cases.entries()) {
    const {topic,id,version,task,expected,reason,data,readerPrompt,schema}=c;
    progress(i+1,cases.length);
    const start=performance.now();
    let sources=[],focus=null,status="valid";
    if(reader){
      sources=await reader({topic,version,task,data,readerPrompt,schema});
      if(!sources.length)status="skipped";
    }else{
      try{
        const packet=await suggest(id,version,fetcher,task,target);
        ({sources,focus}=packet.selection);
      }catch(error){
        status=error.code==="MODEL_REFUSAL"?"refused":error.code==="INVALID_SELECTION"?"invalid":"unavailable";
      }
    }
    rows.push({topic,version,task,status,sources,focus,ms:Math.round(performance.now()-start),
      expected,reason,missing:status==="valid"?expected.filter(n=>!sources.includes(n)):null});
  }
  const valid=rows.filter(r=>r.status==="valid");
  return {mode:reader?"unassisted reader":"local Qwen",rows,valid:valid.length,
    covered:valid.filter(r=>!r.missing.length).length,
    firstChoice:valid.filter(r=>r.expected.includes(r.sources[0])).length};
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
  const {mode,rows,valid,covered,firstChoice}=report;
  console.log("\nHumanLand MR-005 v1 · "+mode);
  for(const r of rows){
    console.log(r.topic+" "+r.version+" "+r.task+" · "+r.status+" · "+r.ms+" ms · selected "+(r.sources.join(",")||"—")+
      (r.focus?" · focus "+r.focus:"")+" · reference "+r.expected.join(",")+
      (r.missing?.length?" · missing "+r.missing.join(","):"")+" · "+r.reason);
  }
  console.log("Usable "+valid+"/"+rows.length+" · all reference sources included "+covered+"/"+rows.length+
    " · first choice in reference set "+firstChoice+"/"+rows.length);
  console.log("Editorial source coverage only. Check omissions in context. These results cannot establish fairness, truth or reader understanding.");
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let terminal;
  try{
    const args=process.argv.slice(2);
    if(args.length>1||(args.length&&args[0]!=="--manual"))throw Error();
    if(args.length)terminal=createInterface({input:process.stdin,output:process.stdout});
    const report=await evaluate({reader:terminal?manualReader(terminal):undefined,
      progress:(i,n)=>console.error("Research comparison "+i+" of "+n)});
    printReport(report);
    if(report.valid!==report.rows.length)process.exitCode=1;
  }catch(error){
    if(error.code==="NO_MODEL")console.error("No model run. Check llama-server, HUMANLAND_LLAMA_PORT and the loaded Qwen model. Use --manual to work offline.");
    else console.error("No complete report. Run research:evaluate with a loaded local Qwen model and the correct port, or add --manual for a reader session. Check the bundled editions.");
    process.exitCode=1;
  }finally{terminal?.close()}
}
