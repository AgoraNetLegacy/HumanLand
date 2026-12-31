import {createHash} from "node:crypto";
import {canonicalJson,CANONICALIZATION} from "../public-record-schema.mjs";
import type {Issue,Edition} from "./catalogue";

import {publicRecord} from "./public-edition.ts";
export {registry,format} from "./public-edition.ts";

export function snapshot(id:string,topic:string,e:Edition,previous:string|null){
  const record=publicRecord(id,topic,e,previous);
  const digest=createHash("sha256").update(canonicalJson(record),"utf8").digest("hex");
  return {record,manifest:{algorithm:"SHA-256",canonicalization:CANONICALIZATION,digest}};
}

export function preview(issue:Issue){
  let previous:string|null=null;
  return issue.editions.map((edition,i)=>{
    if(edition.version!==i+1)throw Error("Missing or duplicate edition in "+issue.id);
    const item=snapshot(issue.id,issue.topic,edition,previous);
    previous=item.manifest.digest;
    return item;
  });
}

// A checked-in allowlist is a local regression guard. Anyone who controls
// both files could replace both. It does not attest to independent approval.
export function checkRelease(issues:readonly Issue[],pins:Record<string,string[]>){
  const ids=new Set(issues.map(i=>i.id));
  if(ids.size!==issues.length||Object.keys(pins).length!==ids.size)throw Error("Unexpected issue directory");
  for(const issue of issues){
    const expected=pins[issue.id];
    if(!expected?.length||expected.length!==issue.editions.length||
      preview(issue).some((item,i)=>item.manifest.digest!==expected[i]))
      throw Error("Issue preview differs from the local release for "+issue.id);
  }
}

// Called after archive restoration has checked each publication. The bundled
// prefix already ships with the client. Send public note and measurement fields beyond it.
export function noteEditions(issue:Issue, bundled:readonly string[]){
  let previous=bundled.at(-1)!;
  return issue.editions.slice(bundled.length).map(e=>{
    const {record,manifest}=snapshot(issue.id,issue.topic,e,previous);
    previous=manifest.digest;
    const {id,version,question,reason,dissent,assumption,sources}=record;
    return {id,version,question,reason,dissent,assumption,sources,digest:manifest.digest,
      previous:record.previous,kind:record.kind,measure:record.measure};
  });
}

export type WorkshopEdition=ReturnType<typeof noteEditions>[number];
