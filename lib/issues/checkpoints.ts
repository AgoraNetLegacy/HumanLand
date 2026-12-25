import {canonicalJson} from "../public-record-schema.mjs";
import {catalogue} from "./catalogue.ts";
import {registry} from "./public-edition.ts";
import {inspect, type Bundle} from "./directory.ts";
import pins from "./releases.json" with {type:"json"};

const ids=catalogue.map(i=>i.id).sort();
const encode=(x:unknown)=>new TextEncoder().encode(canonicalJson(x));
export const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
function decode(value:string,length:number){
  if(typeof value!=="string"||value.length!==length*2||/[^0-9a-f]/.test(value))throw Error();
  return Uint8Array.from(value.match(/../g)!,pair=>parseInt(pair,16));
}
type Entry={id:string,status:"published",version:number,digest:string}|{id:string,status:"withheld"};
function manifest(entries:Entry[],sequence:number,previous:string|null){
  return {format:"humanland-checkpoint-v1",registry,fictional:true,sequence,previous,count:ids.length,entries};
}
type Release={manifest:ReturnType<typeof manifest>,signature:string};
export class CheckpointError extends Error{}
function stop(message:string):never{throw new CheckpointError(message)}

export async function publicKey(input:unknown){
  const raw=(input as {ed25519:string}).ed25519;
  if(canonicalJson(input)!==canonicalJson({ed25519:raw}))throw Error();
  return crypto.subtle.importKey("raw",decode(raw,32),"Ed25519",false,["verify"]);
}

// Both chains must use a key selected separately by the reader. Check every
// predecessor, even when an attacker supplies a valid signature on the tip.
export async function chain(input:unknown,key:CryptoKey){
  const releases=input as Release[];
  if(!Array.isArray(releases)||!releases.length||releases.length>1024)throw Error();
  let digest:string|null=null;
  let prior:Entry[]=[];
  const history:string[]=[];
  for(const [index,row] of releases.entries()){
    const entries=ids.map((id,i):Entry=>{
      const e=row.manifest.entries[i],old=prior[i];
      if(e.status==="withheld")return {id,status:"withheld"};
      if(old?.status==="withheld"||!Number.isSafeInteger(e.version)||e.version<pins[id as keyof typeof pins].length)throw Error();
      decode(e.digest,32);
      if(old&&(old.version>e.version||(old.version===e.version&&old.digest!==e.digest)))throw Error();
      return {id,status:"published",version:e.version,digest:e.digest};
    });
    const expected=manifest(entries,index+1,digest);
    if(canonicalJson(row)!==canonicalJson({manifest:expected,signature:row.signature})||
       !await crypto.subtle.verify("Ed25519",key,decode(row.signature,64),encode(expected)))throw Error();
    digest=hex(await crypto.subtle.digest("SHA-256",encode(expected)));
    history.push(digest);
    prior=entries;
  }
  return {releases,history,digest:digest!,entries:prior};
}
export type Chain=Awaited<ReturnType<typeof chain>>;
export function compare(candidate:Chain,saved:Chain){
  const i=Math.min(candidate.history.length,saved.history.length)-1;
  if(candidate.history[i]!==saved.history[i])stop("Conflicting signed releases. Keep both copies for review.");
  if(candidate.history.length<saved.history.length)stop("Newer release known. The supplied chain is older than the saved checkpoint.");
  return candidate.history.length===saved.history.length?"Matches saved checkpoint":"Extends saved checkpoint";
}
export function checkHistory(c:Chain,i:number,files:Bundle["histories"][number]){
  for(const row of c.releases){
    const e=row.manifest.entries[i];
    if(e.status==="published"&&files[e.version-1]?.manifest.digest!==e.digest)
      stop("Missing or conflicting edition in "+ids[i]+".");
  }
}
export async function checkSnapshot(snapshot:unknown,c:Chain){
  if(c.entries.some(e=>e.status==="withheld"))stop("A case is withheld. Use signed recovery instead of a full snapshot.");
  const bundle=await inspect(snapshot,pins);
  bundle.histories.forEach((files,i)=>{
    checkHistory(c,i,files);
    const head=c.entries[i];
    if(head.status!=="published"||files.length!==head.version)stop("Snapshot contains editions beyond the signed release.");
  });
  return bundle.manifest.digest;
}

export async function issue(snapshot:unknown,prior:Chain|undefined,holds:string[],key:CryptoKey){
  const bundle=await inspect(snapshot,pins);
  if(holds.some(id=>!ids.includes(id)))throw Error();
  const entries=bundle.histories.map((files,i):Entry=>{
    const id=ids[i];
    if(holds.includes(id)||prior?.entries[i].status==="withheld")return {id,status:"withheld"};
    if(prior)checkHistory(prior,i,files);
    const head=files.at(-1)!;
    return {id,status:"published",version:files.length,digest:head.manifest.digest};
  });
  if(prior&&canonicalJson(entries)===canonicalJson(prior.entries))stop("No release change.");
  const next=manifest(entries,(prior?.history.length??0)+1,prior?.digest??null);
  const signature=hex(await crypto.subtle.sign("Ed25519",key,encode(next)));
  return [...(prior?.releases??[]),{manifest:next,signature}];
}
