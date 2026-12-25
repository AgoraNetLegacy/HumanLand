// A separately held, unsigned list of the exact public issue heads permitted
// for a local rehearsal. Withholding closes the whole history because later
// editions repeat text from earlier editions.
import {createHash} from "node:crypto";
import {ALGORITHM,CANONICALIZATION,canonicalJson} from "../public-record-schema.mjs";
import {catalogue} from "./catalogue.ts";
import {registry} from "./public-edition.ts";
import {inspectHistory,type Document} from "./directory.ts";
import pins from "./releases.json" with {type:"json"};

export const issueIds=catalogue.map(issue=>issue.id).sort();
type Head={id:string;status:"published";version:number;digest:string};
type Entry=Head|{id:string;status:"withheld"};
export type Collection=Map<string,Document[]>;

function seal(entries:Entry[]){
  const plan={format:"humanland-recovery-v1",registry,fictional:true,entries};
  const digest=createHash("sha256").update(canonicalJson(plan)).digest("hex");
  return {plan,manifest:{algorithm:ALGORITHM,canonicalization:CANONICALIZATION,digest}};
}
export type Reference=ReturnType<typeof seal>;

export function referenceFor(collection:Collection):Reference{
  return seal(issueIds.map(id=>{
    const last=collection.get(id)?.at(-1);
    if(!last)return {id,status:"withheld"};
    return {id,status:"published",version:last.record.version,digest:last.manifest.digest};
  }));
}

export function validateReference(input:unknown):Reference{
  const entries=(input as Reference)?.plan?.entries;
  if(!Array.isArray(entries)||entries.length!==issueIds.length)throw Error();
  const expected=seal(issueIds.map((id,i)=>{
    const e=entries[i];
    if(e.status==="withheld")return {id,status:"withheld"};
    if(e.status!=="published"||!Number.isSafeInteger(e.version)||e.version<1||
      typeof e.digest!=="string"||!/^[0-9a-f]{64}$/.test(e.digest))throw Error();
    return {id,status:"published",version:e.version,digest:e.digest};
  }));
  if(canonicalJson(expected)!==canonicalJson(input))throw Error();
  return expected;
}

export async function matchCopy(head:Head,unknownFiles:unknown){
  const files=await inspectHistory(head.id,unknownFiles,pins);
  if(files.length<head.version)return "older";
  if(files[head.version-1].manifest.digest!==head.digest)return "conflict";
  if(files.length>head.version)return "newer than reference";
  return files;
}
