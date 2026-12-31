import {catalogue} from "./catalogue.ts";
import pins from "./releases.json" with {type:"json"};
import {reviewStatus} from "./claim-review.ts";
import type {WorkshopEdition} from "./edition";
import type {IdeaInput} from "../idea-map";

// Offline readers have just the pinned prefix. In a workshop, accept only
// the contiguous public history validated by the archive for this issue.
type Row=Pick<WorkshopEdition,"version"|"digest"|"previous"|"kind"|"measure"|"reason">;
function history(issue:typeof catalogue[number],extra:readonly WorkshopEdition[]){
  const hashes=(pins as Record<string,string[]>)[issue.id];
  const rows:Row[]=issue.editions.map((e,i)=>({
    version:e.version,kind:e.kind,measure:e.measure,reason:e.reason,
    digest:hashes[i],previous:hashes[i-1]??null
  }));
  const added=extra.filter(e=>e.id===issue.id);
  for(const [i,next] of added.entries()){
    const last=rows.at(-1)!;
    if(next.kind!=="Correction"||next.version!==last.version+1||next.previous!==last.digest||
        added[i+1]?.version===next.version||!next.measure||!last.measure||
        next.measure.unit!==last.measure.unit||next.measure.total!==last.measure.total)break;
    rows.push(next);
  }
  return rows;
}

export function measurementsFor(extra:readonly WorkshopEdition[]){
  return catalogue.flatMap(issue=>{
    const rows=history(issue,extra);
    return rows.flatMap(({measure,digest,version},i)=>{
      if(!measure||!digest)return [];
      const next=rows[i+1];
      const correction=next?.kind==="Correction"&&next.version===version+1&&next.previous===digest&&
        next.measure&&next.measure.unit===measure.unit&&next.measure.total===measure.total
        ?{digest:next.digest,previous:next.previous,measure:next.measure,reason:next.reason,edition:next.version}:null;
      return (["observed","target"] as const).flatMap(field=>{
        const value=measure[field];
        if(value===null)return [];
        const title=issue.id+" · Edition "+version+" · "+(field==="observed"?"Observed":"Target")+" "+value+" "+measure.unit;
        const status=correction?reviewStatus({citation:digest,field,value},{digest,measure},correction):"Outside correction";
        return [{title,digest,field,value,issue:issue.id,edition:version,unit:measure.unit,
          latest:rows.at(-1)!.version,correction,status}];
      });
    });
  });
}
export const measurements=measurementsFor([]);
type Measurement=typeof measurements[number];
export type Relation="Depends on"|"Background";
const prefix="Measurement · ";
export function measurementLine(m:Measurement,relation:Relation,why:string){
  const reason=why.trim();
  if(!reason||reason.length>180||/[\r\n]/.test(reason))return "";
  return prefix+relation+" · "+m.title+" · "+m.digest+" · "+reason;
}

function parse(line:string,references:ReadonlyMap<string,Measurement>){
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
export function correctionImpact(round:readonly IdeaInput[],subjects:ReadonlySet<string>,extra:readonly WorkshopEdition[]=[]){
  const items=extra.length?measurementsFor(extra):measurements;
  const references=new Map(items.map(m=>[m.title+" · "+m.digest,m]));
  const groups=new Map<Measurement,Map<string,Affected>>();
  const selected=new Set<Measurement>();
  let unmatched=false;
  const background=new Set<Measurement>();
  for(const c of round){
    const chosen=subjects.has(c.id);
    for(const line of c.body.split(/\r?\n/)){
      if(!line.startsWith(prefix))continue;
      const ref=parse(line,references);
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

// Index once per workshop. Only follow contiguous corrections for the
// same cited field. An unchanged intermediate edition can precede a change.
export function dependencyChanges(extra:readonly WorkshopEdition[]=[]){
  const items=extra.length?measurementsFor(extra):measurements;
  const refs=new Map(items.map(m=>[m.title+" · "+m.digest,m]));
  const fields=new Map(items.map(m=>[m.digest+"."+m.field,m]));
  return (text:string)=>{
    const changes=new Map<string,{measurement:Measurement;editions:NonNullable<Measurement["correction"]>[];reasons:string[]}>();
    for(const line of text.split(/\r?\n/)){
      if(!line.startsWith(prefix))continue;
      const ref=parse(line,refs);
      if(ref?.relation!=="Depends on")continue;
      const key=ref.m.digest+"."+ref.m.field;
      const prior=changes.get(key);
      if(prior){
        if(!prior.reasons.includes(ref.reason))prior.reasons.push(ref.reason);
        continue;
      }
      const editions=[];
      let m:Measurement|undefined=ref.m;
      while(m?.correction){
        if(m.status==="Unknown")break;
        if(m.status==="Review needed")editions.push(m.correction);
        const next:Measurement|undefined=fields.get(m.correction.digest+"."+m.field);
        if(!next||next.edition!==m.edition+1)break;
        m=next;
      }
      if(editions.length)changes.set(key,{measurement:ref.m,editions,reasons:[ref.reason]});
    }
    return [...changes.values()];
  };
}
