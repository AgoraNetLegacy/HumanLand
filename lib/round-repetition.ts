import {available,groupIdeas,type IdeaInput} from "./idea-map";
import {branches} from "./reasoning";

// One authorized round. Preserve original order, roles and corrections.
// URL equality is literal. A shared citation can be used to argue either side.
export function roundRepetition<T extends IdeaInput>(items:readonly T[],phase:string,cycleKey:string){
 const entries=items.filter(c=>available(c)&&c.phase===phase&&c.cycleKey===cycleKey);
 const ideas=groupIdeas(entries);
 const links=new Map<string,T[]>();
 for(const c of entries){
  if(!c.sourceUrl)continue;
  const uses=links.get(c.sourceUrl)??[];
  uses.push(c);
  links.set(c.sourceUrl,uses);
 }
 return {
  total:entries.length, cards:ideas.length, urls:links.size,
  repeats:ideas.filter(node=>node.originals.length>1),
  reused:[...links].filter(([,uses])=>uses.length>1),
  challenges:entries.filter(c=>c.sourceRole==="DISPUTES"||c.claimType==="COUNTERARGUMENT"),
  questions:ideas.filter(node=>node.originals.length===1&&branches(node).includes("Questions")).map(node=>node.first)
 };
}
