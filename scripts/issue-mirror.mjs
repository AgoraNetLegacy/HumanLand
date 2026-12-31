// An operator keeps only the allowed histories here. Keys, release chains
// and the previous checkpoint belong outside the folder being inspected.
import {lstatSync,mkdirSync,opendirSync,realpathSync,writeFileSync} from "node:fs";
import {dirname,join,relative,sep,isAbsolute} from "node:path";
import {read} from "./issue-file.mjs";
import {chain,checkHistory,compare,publicKey,CheckpointError} from "../lib/issues/checkpoints.ts";
import {matchCopy,referenceFor} from "../lib/issues/recovery.ts";

const started=performance.now();
const [action,pub,saved,release,target,...sources]=process.argv.slice(2);
const filename=id=>id+".json";

async function scan(folder,checkpoint,selected,strict){
  if(!lstatSync(folder).isDirectory())throw Error();
  const permitted=new Set(checkpoint.entries.filter(e=>e.status==="published").map(e=>filename(e.id)));
  let valid=true,bytes=0;
  if(strict){
    const dir=opendirSync(folder);
    try{
      let item;
      while((item=dir.readSync())){
        if(!permitted.has(item.name)){
          // Do not print filenames or inspect the contents of withdrawn cases.
          console.error("Unexpected or withheld material present. Quarantine this copy.");
          valid=false;
          break;
        }
      }
    }finally{dir.closeSync()}
  }
  for(const [i,entry] of checkpoint.entries.entries()){
    if(entry.status==="withheld")continue;
    const path=join(folder,filename(entry.id));
    let status;
    try{
      const info=lstatSync(path);
      if(!info.isFile()||info.nlink!==1)throw Error();
      const result=await matchCopy(entry,read(path));
      if(Array.isArray(result)){
        checkHistory(checkpoint,i,result);
        bytes+=info.size;
        if(!selected.has(entry.id))selected.set(entry.id,result);
        status="matches";
      }else status=result;
    }catch(e){
      status=e.code==="ENOENT"?"missing":"invalid or unreadable";
    }
    console.log(entry.id,status);
    if(status!=="matches")valid=false;
  }
  return {valid,bytes};
}

async function main(){
  if(!target||!(action==="audit"?sources.length===0:action==="build"&&sources.length>=1&&sources.length<=2))
    throw new CheckpointError("Expected audit PUBLIC SAVED RELEASE FOLDER or build PUBLIC SAVED RELEASE NEW_FOLDER SOURCE [SECOND_SOURCE]");
  const key=await publicKey(read(pub));
  const checkpoint=await chain(read(release),key);
  console.log(compare(checkpoint,await chain(read(saved),key)),"· release",checkpoint.history.length,checkpoint.digest);
  const expected=checkpoint.entries.filter(e=>e.status==="published");
  console.log(checkpoint.entries.length-expected.length,"withheld · freshness beyond supplied chains unknown");
  if(action==="build"){
    const parent=realpathSync(dirname(target));
    for(const source of sources){
      let root;
      try{root=realpathSync(source)}catch{continue}
      const rel=relative(root,parent);
      if(!isAbsolute(rel)&&rel!==".."&&!rel.startsWith(".."+sep))
        throw new CheckpointError("Keep the new mirror outside the source folders.");
    }
    const selected=new Map();
    for(const [i,source] of sources.entries()){
      console.log("Source",i+1);
      try{await scan(source,checkpoint,selected,false)}
      catch{console.log("Source unavailable")}
    }
    if(selected.size!==expected.length)throw new CheckpointError("Missing a permitted history. No output written.");
    // Never modify sources or reuse a directory. A failed write must not be
    // distributed. Recheck every history from disk before reporting success.
    mkdirSync(target,{mode:0o700});
    for(const {id} of expected){
      writeFileSync(join(target,filename(id)),JSON.stringify(selected.get(id)),{flag:"wx",mode:0o600});
    }
  }
  console.log("Checking mirror");
  const restored=new Map();
  const {valid,bytes}=await scan(target,checkpoint,restored,true);
  if(!valid)throw new CheckpointError("Mirror failed inspection. Keep it out of distribution.");
  const editions=[...restored.values()].reduce((n,files)=>n+files.length,0);
  console.log("Recovery index SHA-256",referenceFor(restored).manifest.digest);
  console.log("Checked",restored.size,"histories ·",editions,"editions ·",bytes,"bytes ·",Math.round(performance.now()-started),"ms");
}

try{await main()}
catch(e){
  console.error(e instanceof CheckpointError?e.message:e.code==="EEXIST"?"Choose an unused mirror folder.":
    "Stopped. Check key, chains, local paths and permissions. Do not use incomplete output.");
  process.exitCode=1;
}
