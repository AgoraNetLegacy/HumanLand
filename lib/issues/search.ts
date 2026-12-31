import type {Issue, Measure} from "./catalogue";

const words=(value:string)=>value.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];

// Project only public display text into the directory. An unmeasured trial
// must stay distinct from a trial that reached zero people or places.
export function trialProgress(m:Measure|null){
  if(!m)return "No target set yet";
  if(m.observed===null)return "Awaiting results · Target "+m.target+" of "+m.total+" "+m.unit;
  return m.observed+" of "+m.total+" "+m.unit+" · "+(m.observed>=m.target?"Target met":(m.target-m.observed)+" short of target");
}

export function indexIssue(c:Issue){
  const current=c.editions.at(-1)!;
  const keywords=[c.id,c.topic,...c.editions.flatMap(e=>[e.title,e.question,e.reason,e.next,e.dissent,
    e.system,e.proposal,e.assumption,e.experiment,e.causes,e.impact,e.source.title,e.source.finding,e.source.method,e.source.limit])];
  return {id:c.id,topic:c.topic,title:current.title,question:current.question,version:current.version,
    kind:current.kind,progress:trialProgress(current.measure),date:current.date,next:current.next,assumption:current.assumption,
    proposal:current.proposal,reason:current.reason,keywords:[...new Set(words(keywords.join(" ")))]};
}

export function searchIssues(items:ReturnType<typeof indexIssue>[],query:string){
  const terms=words(query);
  if(query.trim()&&!terms.length)return [];
  return items.filter(item=>terms.every((word,i)=>i===terms.length-1
    ?item.keywords.some(token=>token.startsWith(word))
    :item.keywords.includes(word)));
}
