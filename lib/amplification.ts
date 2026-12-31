import {available,groupIdeas,type IdeaInput} from "./idea-map";
import {visibleCitations,type Citations,type Reading} from "./issues/workshop-origins";

// Restrict the input before indexing it. Only literal URL attachments enter
// these counts. Research-note records are traced separately in Examine.
export function citationRound<T extends IdeaInput>(items:readonly T[],phase:string,cycleKey:string){
  const entries=items.filter(c=>available(c)&&c.phase===phase&&c.cycleKey===cycleKey&&c.sourceUrl);
  const refs=visibleCitations(entries,new Set(entries.map(c=>c.id)),[],"urls");
  return {entries,refs};
}

// Count only the contributions that cite a URL on these paths.
export function amplification<T extends IdeaInput>(entries:readonly T[],paths:Citations){
  const urls=new Set(paths.map(p=>p.title));
  const uses=entries.filter(c=>available(c)&&c.sourceUrl&&urls.has(c.sourceUrl));
  const cards=groupIdeas(uses);
  return {uses:uses.length,cards,links:new Set(uses.map(c=>c.sourceUrl)).size,
    challenges:uses.filter(c=>c.sourceRole==="DISPUTES").length,
    repeated:cards.filter(card=>card.originals.length>1)};
}

// Only offered for the built-in water exercise. The URLs are invented.
export function waterHypothesis(refs:Citations):Reading|undefined{
  const root=refs.find(r=>/^https:\/\/water\.example\/round\/[1-5]$/.test(r.title));
  if(!root)return;
  const reading:Reading={[root.id]:{target:"original",reason:"Assume the water report contains the original survey."}};
  for(const suffix of ["/brief","/news"]){
    const copy=refs.find(r=>r.title===root.title+suffix);
    if(!copy)return;
    reading[copy.id]={target:root.id,reason:"Assume this article quotes the survey without collecting new data."};
  }
  return reading;
}
