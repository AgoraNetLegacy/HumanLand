import {catalogue} from "./catalogue.ts";
import pins from "./releases.json" with {type:"json"};
import {reviewStatus} from "./claim-review.ts";
import type {IdeaInput} from "../idea-map";

// Only the pinned fictional catalogue is available to the offline reader.
// A pasted reference is a declaration by the writer, never proof of reliance.
export const measurements=catalogue.flatMap(issue=>{
  const hashes=(pins as Record<string,string[]>)[issue.id];
  return issue.editions.flatMap((edition,i)=>{
    const measure=edition.measure;
    const digest=hashes?.[i];
    if(!measure||!digest)return [];
    const next=issue.editions[i+1];
    const correction=next?.kind==="Correction"&&next.version===edition.version+1&&
      hashes[i+1]&&next.measure&&next.measure.unit===measure.unit&&next.measure.total===measure.total
      ?{digest:hashes[i+1],previous:digest,measure:next.measure,reason:next.reason,edition:next.version}:null;
    return (["observed","target"] as const).flatMap(field=>{
      const value=measure[field];
      if(value===null)return [];
      const title=issue.id+" · Edition "+edition.version+" · "+(field==="observed"?"Observed":"Target")+" "+value+" "+measure.unit;
      const status=correction?reviewStatus({citation:digest,field,value},{digest,measure},correction):"Outside correction";
      return [{title,digest,field,value,issue:issue.id,edition:edition.version,unit:measure.unit,
        latest:issue.editions.length,correction,status}];
    });
  });
});
type Measurement=typeof measurements[number];
export type Relation="Depends on"|"Background";
const prefix="Measurement · ";
export function measurementLine(m:Measurement,relation:Relation,why:string){
  const reason=why.trim();
  if(!reason||reason.length>180||/[\r\n]/.test(reason))return "";
  return prefix+relation+" · "+m.title+" · "+m.digest+" · "+reason;
}

const references=new Map(measurements.map(m=>[m.title+" · "+m.digest,m]));
function parse(line:string){
  const parts=line.slice(prefix.length).split(" · ");
  const relation=parts.shift();
  if(relation!=="Depends on"&&relation!=="Background")return;
  const m=references.get(parts.splice(0,4).join(" · "));
  const reason=parts.join(" · ");
  if(!m||!reason||measurementLine(m,relation,reason)!==line)return;
  return {m,relation,reason};
}

type Affected={
  text:string;wording:number;corrections:number;selected:boolean;
  reasons:string[];
};
// The caller supplies one authorized phase and cycle. Rebuild from current
// wording on every read. Never follow replies or infer reliance from a URL.
export function correctionImpact(round:readonly IdeaInput[],subjects:ReadonlySet<string>){
  const groups=new Map<Measurement,Map<string,Affected>>();
  const selected=new Set<Measurement>();
  let unmatched=false;
  const background=new Set<Measurement>();
  for(const c of round){
    const chosen=subjects.has(c.id);
    for(const line of c.body.split(/\r?\n/)){
      if(!line.startsWith(prefix))continue;
      const ref=parse(line);
      if(!ref){if(chosen)unmatched=true;continue;}
      const {m,relation,reason}=ref;
      if(relation==="Background"){if(chosen)background.add(m);continue;}
      if(chosen)selected.add(m);
      if(m.status!=="Review needed")continue;
      let rows=groups.get(m);
      if(!rows){rows=new Map();groups.set(m,rows);}
      const wording=1+c.revisions.filter(r=>r.kind==="EDIT").length;
      const corrections=c.revisions.filter(r=>r.kind==="CORRECTION").length;
      const key=JSON.stringify([c.id,wording,corrections]);
      let row=rows.get(key);
      if(!row){
        row={text:c.body,wording,corrections,selected:chosen,reasons:[]};
        rows.set(key,row);
      }
      if(!row.reasons.includes(reason))row.reasons.push(reason);
    }
  }
  return {unmatched,background:[...background].map(m=>m.title),
    checks:[...selected].map(m=>({measurement:m,
      affected:[...(groups.get(m)?.values()??[])].sort((a,b)=>Number(b.selected)-Number(a.selected))}))};
}
