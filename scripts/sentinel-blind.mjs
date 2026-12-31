import {mkdir,mkdtemp,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {blindHtml} from "../sentinel-trial/report.mjs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {probeLlama} from "../lib/llama-server.mjs";
import {chooseQwen} from "../lib/sentinel-patterns.mjs";
import {blindSummary,evaluateBlind} from "../sentinel-trial/blind.mjs";

async function main() {
  const args=process.argv.slice(2);
  if(args.length>1 || (args.length===1 && args[0]!=="--qwen")) {
    console.error("Usage: npm run sentinel:blind [-- --qwen]");
    return 1;
  }
  let target=null;
  if(args.length) {
    const probe=await probeLlama();
    console.error(probe.host,probe.message);
    if(!probe.targets.length)return 1;
    try{target=chooseQwen(probe.targets,process.env.HUMANLAND_SENTINEL_MODEL)}
    catch{console.error("Set HUMANLAND_SENTINEL_MODEL to one loaded model name.");return 1}
    console.error("Testing",target.model,"with up to 400 local calls. Fictional evidence only.");
  }
  const report=await evaluateBlind({target,onProgress:(done,total)=>console.error(done+"/"+total+" cases processed")});
  console.log(blindSummary(report));
  {
    const root=fileURLToPath(new URL("../.data/",import.meta.url));
    await mkdir(root,{recursive:true,mode:0o700});
    const dir=await mkdtemp(join(root,"sentinel-blind-"));
    const path=join(dir,"results.json");
    await writeFile(path,JSON.stringify(report,null,2)+"\n",{mode:0o600,flag:"wx"});
    const html=join(dir,"index.html");
    await writeFile(html,blindHtml(report),{mode:0o600,flag:"wx"});
    console.log("Open the local report",pathToFileURL(html).href);
  }
  const {all,capacity}=report;
  return all.rules.matched===all.rules.cases && capacity.alerts===capacity.pairs &&
    !capacity.falseAlerts && !all.model?.missing ? 0 : 1;
}
try{process.exitCode=await main()}
catch{console.error("Study could not finish. Check the local configuration and report directory.");process.exitCode=1}
