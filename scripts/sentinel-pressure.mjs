import {mkdir,mkdtemp,writeFile} from "node:fs/promises";
import {fileURLToPath,pathToFileURL} from "node:url";
import {join} from "node:path";
import {probeLlama} from "../lib/llama-server.mjs";
import {chooseQwen} from "../lib/sentinel-patterns.mjs";
import {makeDrill} from "../sentinel-trial/operator.mjs";
import {pressureStudy} from "../sentinel-trial/pressure.mjs";
import {drillHtml} from "../sentinel-trial/drill-page.mjs";

async function main(){
  const args=process.argv.slice(2);
  if(args.length && (args.length!==1 || args[0]!=="--qwen")){
    console.error("Usage: npm run sentinel:pressure [-- --qwen]");
    return 1;
  }
  const study=pressureStudy();
  console.log("Fictional episodes",study.cases,"| later refusals",study.refusals);
  console.table(study.metrics);
  console.log("Confirmed refusals observed",study.observed,"| false confirmations",study.falseRefusals);
  let target=null;
  if(args.length){
    const probe=await probeLlama();
    console.log(probe.host,probe.message);
    try{target=chooseQwen(probe.targets,process.env.HUMANLAND_SENTINEL_MODEL)}
    catch{console.error("Could not select a loaded Qwen. Preparing guide-only practice.")}
  }
  const drill=await makeDrill({target});
  console.log("Local Qwen suggestions",drill.valid,"of",drill.assigned,"assigned | calls",drill.attempted);
  const root=fileURLToPath(new URL("../.data/",import.meta.url));
  await mkdir(root,{recursive:true,mode:0o700});
  const dir=await mkdtemp(join(root,"sentinel-pressure-"));
  const path=join(dir,"index.html");
  await writeFile(path,drillHtml(study,drill),{mode:0o600,flag:"wx"});
  console.log("Open the local operator exercise",pathToFileURL(path).href);
  return Number(study.refusals!==study.observed || study.falseRefusals>0 || (args.length && (!target||drill.valid!==drill.assigned)));
}
try{process.exitCode=await main()}
catch{console.error("Could not create the local exercise. Check configuration and output directory.");process.exitCode=1}
