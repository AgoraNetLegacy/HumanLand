import type {Issue} from "./catalogue";

const words=(value:string)=>value.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];

export function indexIssue(c:Issue){
  const current=c.editions.at(-1)!;
  const keywords=[c.id,c.topic,...c.editions.flatMap(e=>[e.title,e.question,e.reason,e.next,e.dissent,
    e.system,e.proposal,e.assumption,e.experiment,e.causes,e.impact,e.source.title,e.source.finding,e.source.method,e.source.limit])];
  return {id:c.id,topic:c.topic,title:current.title,question:current.question,version:current.version,
    kind:current.kind,date:current.date,next:current.next,assumption:current.assumption,
    proposal:current.proposal,reason:current.reason,keywords:[...new Set(words(keywords.join(" ")))]};
}

export function searchIssues(items:ReturnType<typeof indexIssue>[],query:string){
  const terms=words(query);
  if(query.trim()&&!terms.length)return [];
  return items.filter(item=>terms.every((word,i)=>i===terms.length-1
    ?item.keywords.some(token=>token.startsWith(word))
    :item.keywords.includes(word)));
}
