// The CLI and the browser run the same checks. This module has no database,
// network or filesystem access. Its only starting point is the fixed catalogue.
import {ALGORITHM,CANONICALIZATION,canonicalJson} from "../public-record-schema.mjs";
import type {Edition} from "./catalogue.ts";
import baseline from "./releases.json" with {type:"json"};
import {publicRecord,rebuildCorrection,registry} from "./public-edition.ts";
import type {snapshot} from "./edition";

export type Document=ReturnType<typeof snapshot>;
type Pins=Record<string,string[]>;
export const maxBytes=4*1024*1024;
const ids=Object.keys(baseline).sort();
const format="humanland-directory-v1";

class CheckFailure extends Error {}
function fail(message:string):never{throw new CheckFailure(message)}
export function checkMessage(error:unknown){
  return error instanceof CheckFailure ? error.message : "Could not read this archive. Choose an unmodified HumanLand issue or library download.";
}

export function parseDownload(bytes:Uint8Array):unknown{
  if(bytes.length>maxBytes)fail("This checker accepts files up to 4 MiB.");
  const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes).trim();
  const data=JSON.parse(text);
  // Both downloads use compact JSON. Refuse ambiguous duplicate keys, lossy
  // number parsing and other transformations before interpreting a record.
  if(JSON.stringify(data)!==text)fail("Choose the original compact JSON download without edits or reformatting.");
  return data;
}

export function directoryIndex(histories:Document[][]){
  const entries=histories.map(files=>{
    const head=files.at(-1)!;
    return {id:head.record.id,status:"published",version:head.record.version,digest:head.manifest.digest};
  });
  return {format,registry,fictional:true,count:entries.length,entries};
}
function receipt(digest:string){
  return {algorithm:ALGORITHM,canonicalization:CANONICALIZATION,digest};
}
async function hash(value:unknown){
  const bytes=new TextEncoder().encode(canonicalJson(value));
  const digest=await crypto.subtle.digest(ALGORITHM,bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function packDirectory(histories:Document[][]){
  const directory=directoryIndex(histories);
  return {directory,manifest:receipt(await hash(directory)),histories};
}
export type Bundle=Awaited<ReturnType<typeof packDirectory>>;

// A mirror must supply every file, including the bundled baseline. Do
// not silently fill a gap from the reader's own catalogue.
export async function inspectHistory(id:string,input:unknown,pins:Pins):Promise<Document[]>{
  const files=input as Document[];
  const trusted=(baseline as Pins)[id];
  if(!ids.includes(id)||!Array.isArray(files)||files.length<trusted.length||files[0]?.record?.id!==id)
    fail("A history is missing, duplicated or out of order. Expected "+id+".");
  let previous:string|null=null;
  let edition:Edition|undefined;
  for(const [j,file] of files.entries()){
    if(file?.record?.id!==id||file.record.version!==j+1||file.record.previous!==previous)
      fail("Broken sequence or predecessor in "+id+" at edition "+(j+1)+".");
    // Pin the supplied original bytes (canonical JSON) before using any
    // baseline field. The standalone reader carries no case narratives.
    const original=j<trusted.length;
    const record:Document["record"]=original?file.record:
      publicRecord(id,files[0].record.topic,rebuildCorrection(edition!,file.record),previous);
    const digest:string=await hash(record);
    if((original&&(trusted[j]!==digest||pins[id]?.[j]!==digest))||
       canonicalJson(file)!==canonicalJson({record,manifest:receipt(digest)}))
      fail("Content or checksum mismatch in "+id+" at edition "+(j+1)+".");
    edition={...record,source:record.sources.at(-1)!};
    previous=digest;
  }
  return files;
}

// A checksum only binds the sorted public heads. Rebuild every predecessor,
// including the protected fields inherited from the previous edition.
export async function inspect(input:unknown,pins:Pins):Promise<Bundle>{
  const bundle=input as Bundle;
  const histories=bundle?.histories;
  if(!Array.isArray(histories)||histories.length!==ids.length)
    fail("Incomplete directory. Expected one history for each registered issue.");
  for(const [i,id] of ids.entries()){
    await inspectHistory(id,histories[i],pins);
  }
  const expected=await packDirectory(histories);
  if(canonicalJson(bundle)!==canonicalJson(expected))
    fail("The directory or its checksum does not match the included histories.");
  return expected;
}

export type CheckResult={
  title:string;
  detail:string;
  digest:string;
  reference?:string;
  changes:string[];
};
export const limits="Freshness unknown. A match cannot establish who approved the material, whether it is true or whether a later copy exists.";

export async function checkDownload(input:unknown,reference:unknown|undefined,pins:Pins):Promise<CheckResult>{
  let prior:Bundle|undefined;
  if(reference!==undefined){
    try{prior=await inspect(reference,pins)}
    catch{fail("The reference could not be checked. Choose a complete, intact library snapshot.")}
  }
  if(input && typeof input==="object" && Object.hasOwn(input,"record")){
    const file=input as Document;
    const {id,version}=file.record;
    const i=ids.indexOf(id);
    if(i<0||!Number.isSafeInteger(version)||version<1)fail("Unknown issue or edition.");
    const known=prior?.histories[i][version-1]?.manifest.digest??pins[id]?.[version-1];
    if(!known)fail("This edition needs a saved library snapshot containing the correction.");
    if(await hash(file.record)!==known||canonicalJson(file)!==canonicalJson({record:file.record,manifest:receipt(known)}))
      fail("This edition conflicts with the reference for "+id+" edition "+version+".");
    const latest=prior?.directory.entries[i].version??pins[id].length;
    return {title:prior?"Edition matches the saved snapshot":"Edition matches the bundled catalogue",
      detail:id+" · Edition "+version+(latest>version?". The reference includes a newer edition ("+latest+").":"."),
      digest:known,reference:prior?.manifest.digest,changes:[]};
  }
  const current=await inspect(input,pins);
  const changes:string[]=[];
  let older=false;
  for(const [i,id] of ids.entries()){
    const files=current.histories[i],before=prior?.histories[i];
    if(before){
      const common=Math.min(files.length,before.length)-1;
      if(files[common].manifest.digest!==before[common].manifest.digest)
        fail("Conflicting history for "+id+". Keep both copies for review.");
      if(files.length<before.length)older=true;
      if(files.length>before.length)changes.push(id+" · Edition "+before.length+" → "+files.length);
    }
  }
  if(older)fail(changes.length?"The copies disagree on which issues advanced. Neither contains the other.":"Newer release known. The candidate is missing editions present in the saved snapshot.");
  const total=current.histories.reduce((n,h)=>n+h.length,0);
  return {
    title:!prior?"Internally consistent · No saved reference":changes.length?"Earlier history preserved · New editions found":"Matches the saved snapshot",
    detail:ids.length+" registered issues · "+total+" editions checked."+
      (prior?"":" A replaced or shortened local history can still pass this check."),
    digest:current.manifest.digest,reference:prior?.manifest.digest,changes
  };
}
