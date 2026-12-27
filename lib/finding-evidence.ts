import {available,groupIdeas,reviewSignals,type IdeaInput} from "./idea-map";
import {visibleCitations} from "./issues/workshop-origins";
import type {Material} from "./issues/research";

// The caller supplies the authorized phase and cycle. Count a selected turn once
// even if the same source occurs in several editions of its research notes.
export function findingEvidence<T extends IdeaInput>(round:readonly T[],ids:readonly string[],extra:readonly Material[]=[]){
 const visible=[...new Map(round.filter(available).map(c=>[c.id,c])).values()];
 const selected=new Set(ids);
 const linked=visible.filter(c=>selected.has(c.id));
 const groups=groupIdeas(linked);
 const refs=visibleCitations(linked,selected,extra);
 const records=new Map<string,{title:string;uses:number}>();
 for(const c of linked){
  const seen=new Set<string>();
  for(const {record} of visibleCitations([c],selected,extra)){
   if(!record||seen.has(record.id))continue;
   seen.add(record.id);
   const row=records.get(record.id)??{title:record.title,uses:0};
   row.uses++;
   records.set(record.id,row);
  }
 }
 const urls=refs.filter(r=>!r.record&&linked.some(c=>c.sourceUrl===r.title));
 const disputes=linked.filter(c=>c.claimType==="COUNTERARGUMENT"||c.sourceRole==="DISPUTES");
 return {linked,groups,refs,urls,records:[...records.values()],disputes,
  missing:selected.size>linked.length,unresolved:refs.length>urls.length+refs.filter(r=>r.record).length,
  ...reviewSignals(visible,ids)};
}
