// Local rehearsal only. The reference comes from the operator, never from
// a mirror selected by the program. No directory discovery or network fetch.
import {lstatSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {inspect,packDirectory,maxBytes} from "../lib/issues/directory.ts";
import {issueIds,matchCopy,referenceFor,validateReference} from "../lib/issues/recovery.ts";
import {renderReader} from "../lib/issues/offline-reader.ts";
import pins from "../lib/issues/releases.json" with {type:"json"};
import {chain,compare,publicKey,checkHistory,CheckpointError} from "../lib/issues/checkpoints.ts";
import {read} from "./issue-file.mjs";

const started=performance.now();
const [action,source,destination,...rest]=process.argv.slice(2);
const signed=action==="signed";
const sources=signed?rest.slice(2):rest;
const mirrors=sources.filter(arg=>!arg.startsWith("--"));
const holds=new Set(sources.filter(arg=>arg.startsWith("--withhold=")).map(arg=>arg.slice(11)));
const optionsValid=holds.size+mirrors.length===sources.length&&[...holds].every(id=>issueIds.includes(id));
const usage=`npm run issues:preserve -- snapshot.json NEW_FOLDER
npm run issues:recover -- reference.json NEW_FOLDER MIRROR [SECOND_MIRROR]
npm run issues:restore-signed -- RELEASE NEW_FOLDER PUBLIC_KEY SAVED_RELEASE MIRROR [SECOND_MIRROR]
Optional for any command: --withhold=HL-WATER-0001 (one per issue)`;

function create(folder){
  mkdirSync(folder,{mode:0o700}); // Refuse existing paths, including symlinks.
}
function write(folder,name,data){
  const bytes=typeof data==="string"?data:JSON.stringify(data);
  writeFileSync(join(folder,name),bytes,{flag:"wx",mode:0o600});
  return Buffer.byteLength(bytes);
}
function copyFile(folder,id){
  if(!lstatSync(folder).isDirectory())throw Error();
  return read(join(folder,id+".json"));
}
async function preserve(){
  const bundle=await inspect(read(source),pins);
  const allowed=new Map();
  for(const files of bundle.histories){
    const id=files[0].record.id;
    if(!holds.has(id))allowed.set(id,files);
  }
  const reference=referenceFor(allowed);
  create(destination);
  for(const name of ["mirror-a","mirror-b"]){
    const folder=join(destination,name);
    create(folder);
    let bytes=0;
    for(const [id,files] of allowed){
      bytes+=write(folder,id+".json",files);
      const head=reference.plan.entries.find(e=>e.id===id);
      if(!Array.isArray(await matchCopy(head,copyFile(folder,id))))throw Error();
    }
    console.log(name,"·",allowed.size,"histories ·",bytes,"bytes checked");
  }
  write(destination,"reference.json",reference);
  console.log("Keep reference.json separately. Two folders on one host share its failure risks.");
  return reference;
}

async function recover(){
  let checkpoint,reference;
  if(signed){
    const key=await publicKey(read(rest[0]));
    checkpoint=await chain(read(source),key);
    console.log(compare(checkpoint,await chain(read(rest[1]),key)),checkpoint.digest);
    reference={plan:{entries:checkpoint.entries}};
  }else reference=validateReference(read(source));
  const allowed=new Map();
  let missing=false;
  for(const entry of reference.plan.entries){
    const {id}=entry;
    if(entry.status==="withheld"||holds.has(id)){
      console.log(id,"· withheld");
      continue; // Never read or hash the withdrawn history.
    }
    for(const [i,folder] of mirrors.entries()){
      let outcome;
      try{
        outcome=await matchCopy(entry,copyFile(folder,id));
      }catch(error){
        outcome=error.code==="ENOENT"?"missing":"invalid or unreadable";
      }
      if(Array.isArray(outcome)){
        if(checkpoint)checkHistory(checkpoint,issueIds.indexOf(id),outcome);
        if(!allowed.has(id))allowed.set(id,outcome);
        outcome="matches";
      }
      console.log(id,"· copy",i+1,"·",outcome);
    }
    if(!allowed.has(id))missing=true;
  }
  // Never substitute the bundled history, combine fragments or silently
  // turn a missing file into an editorial withdrawal.
  if(missing){
    console.error("No complete match for every permitted issue. No output written.");
    process.exitCode=1;
    return;
  }
  const rebuilt=referenceFor(allowed);
  const full=allowed.size===issueIds.length;
  const snapshot=full?JSON.stringify(await packDirectory([...allowed.values()])):null;
  if(snapshot&&Buffer.byteLength(snapshot)>maxBytes)throw Error();
  const html=renderReader(allowed,rebuilt);
  create(destination);
  for(const [id,files] of allowed)write(destination,id+".json",files);
  if(snapshot)write(destination,"library.json",snapshot);
  write(destination,"reference.json",rebuilt);
  if(checkpoint){
    // A local checklist for comparison with the signed release. Include
    // no paths, private metadata, narratives or held edition counts.
    const entries=rebuilt.plan.entries.map(entry=>{
      if(entry.status==="withheld")return {id:entry.id,status:"withheld"};
      const files=allowed.get(entry.id);
      return {...entry,editions:files.map(({record,manifest})=>({
        version:record.version,digest:manifest.digest,sourceCount:record.sources.length,
        dissentPresent:Boolean(record.dissent?.trim())
      }))};
    });
    write(destination,"restoration.json",{
      format:"humanland-restore-report-v1",fictional:true,sequence:checkpoint.history.length,
      checkpoint:checkpoint.digest,recoveryIndex:rebuilt.manifest.digest,entries,
      projectEditions:"Not part of this signed directory",freshness:"unknown"
    });
  }
  write(destination,"index.html",html); // Ready marker, last file written.
  console.log("Open index.html offline ·",allowed.size,"issues ·",
    [...allowed.values()].reduce((n,files)=>n+files.length,0),"editions");
  if(!full)console.log("Withheld issues excluded. No full library.json generated.");
  return rebuilt;
}

if(!source||!destination||!optionsValid||
  !(action==="preserve"?!mirrors.length:(action==="recover"||signed)&&mirrors.length>=1&&mirrors.length<=2)){
  console.error(usage);
  process.exitCode=2;
}else try{
  const result=await (action==="preserve"?preserve():recover());
  if(result){
    console.log("Recovery reference SHA-256",result.manifest.digest);
    console.log(Math.round(performance.now()-started),"ms · Local fictional copy. Freshness and independent approval unknown.");
  }
}catch(error){
  console.error(error instanceof CheckpointError?error.message:error.code==="EEXIST"?"Choose a new, unused output directory.":
    "Stopped. Check the source, saved reference, file limits and output permissions. Discard any incomplete output.");
  process.exitCode=1;
}
