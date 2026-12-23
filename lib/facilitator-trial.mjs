// Same selected-node view as the browser. Only the fixed fixture enters the lab.
import { waterTrial } from "./water-trial.ts";
import { branches, createReader } from "./reasoning.ts";
import { groupIdeas } from "./idea-map.ts";

export function measureTrial(){
  const {items,pairs,sentinels,districts}=waterTrial();
  const groups=groupIdeas(items);
  const compare=createReader(groups);
  const index=new Map(groups.flatMap(group=>group.originals.map(c=>[c.id,group])));
  const results=pairs.map(({left,right,expected})=>{
    const a=index.get(left),b=index.get(right);
    const candidates=compare(a);
    const found=candidates.some(link=>link.idea===b);
    return {left:a.first.body,right:b.first.body,expected,found,
      otherSuggestions:candidates.length-Number(found)};
  });
  const checks=sentinels.map(({id,role})=>{
    const group=index.get(id);
    if(role==="minority")return branches(group).includes("Questions");
    if(role==="counterexample")return branches(group).includes("Challenges")&&
      group.originals.some(c=>c.id===id&&c.sourceRole==="DISPUTES");
    return group.originals.length===26&&group.sources.size===1;
  });
  // A second, easier slice covers every pair of templated district reports.
  // The topic index is withheld from the map, as are all reference labels.
  const audit={related:0,hits:0,controls:0,extra:0};
  for(const reports of districts){
    for(const [i,a] of reports.entries()){
      const links=new Set(compare(index.get(a.id)).map(l=>l.idea));
      for(const b of reports.slice(i+1)){
        const found=links.has(index.get(b.id));
        if(a.topic===b.topic){
          audit.related++;
          if(found)audit.hits++;
        }else{
          audit.controls++;
          if(found)audit.extra++;
        }
      }
    }
  }
  /** @type {Record<string,{suggested:number,total:number}>} */
  const counts={};
  for(const kind of ["PARAPHRASE","DISPUTE","UNRELATED"]){
    const subset=results.filter(r=>r.expected===kind);
    counts[kind]={suggested:subset.filter(r=>r.found).length,total:subset.length};
  }
  return {counts,audit,results,checksPassed:checks.filter(Boolean).length,checksTotal:checks.length,
    participants:new Set(items.map(c=>c.alias)).size,originals:index.size,ideas:groups.length,
    rounds:new Set(items.map(c=>c.phase)).size};
}
