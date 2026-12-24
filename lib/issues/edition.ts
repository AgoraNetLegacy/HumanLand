import {createHash} from "node:crypto";
import {canonicalJson,CANONICALIZATION} from "../public-record-schema.mjs";
import type {Issue,Edition} from "./catalogue";

export const registry="humanland-fictional";
export const format="humanland-issue-v1";

// Select public fields explicitly, including nested values. This record is
// separate from the consented workshop export and its v2/v3 verifier.
export function snapshot(id:string,topic:string,e:Edition,previous:string|null){
  const {version,title,date,kind,reason,question,impact,assumption,causes,system,proposal,experiment,dissent,next}=e;
  const measure=e.measure&&{unit:e.measure.unit,total:e.measure.total,target:e.measure.target,observed:e.measure.observed};
  const sources=e.sources.map(({title,date,method,finding,limit})=>({title,date,method,finding,limit}));
  const record={format,registry,fictional:true,id,topic,version,previous,title,date,kind,reason,question,impact,
    assumption,causes,system,proposal,experiment,measure,dissent,next,sources,...(e.policy?{policy:e.policy}:{})};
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
