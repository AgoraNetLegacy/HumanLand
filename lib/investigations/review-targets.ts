import {dependencyQuestions} from "./dependencies";
import {linksFor} from "./links";
import {categories,promptId} from "./categories";
import {evidenceFor,nearby,rate} from "./evidence";
import {regions,type Place} from "./place";

export const issues=categories.flatMap(group=>group.issues.map(([label,question])=>({
  topic:promptId(label),label,question,category:group.title
})));
export const kinds={source:"Propose a source",dependency:"Examine a dependency",connection:"Assess a proposed connection",challenge:"Challenge evidence",correction:"Suggest a correction"};
export const decisions={recommend:"Recommend for editorial review",changes:"Request changes",decline:"Decline"};
export const states={draft:"Private draft",pending:"Awaiting review",withdrawn:"Withdrawn",
  recommend:"Recommended for editorial review",changes:"Changes requested",decline:"Declined"};

export function targets(label:string){
  const data=evidenceFor(label);
  if(!data)return [];
  const items=new Set<string>();
  for(const [country,series] of [["Canada",data.canada],["U.S. city average",data.us]] as const){
    series.rates.forEach((value,i)=>items.add([country,series.measure,"Nov "+(2025+i),rate(value),series.sources[i]].join(" · ")));
  }
  const add=(place:Place)=>{
    const row=nearby(label,place);
    if(row)items.add([row.area,row.metric,row.period,row.value,row.url].join(" · "));
  };
  for(const country of ["Canada","United States"] as const)
    for(const region of regions[country])add({country,region,city:""});
  add({country:"Canada",region:"British Columbia",city:"New Westminster"});
  add({country:"United States",region:"Washington",city:"Seattle"});
  return [...items];
}

export function currentTarget(topic:string,kind:string,target:string){
  const issue=issues.find(item=>item.topic===topic);
  return !!issue && (kind==="source"?target==="":
    kind==="dependency"?dependencyQuestions(issue.label).some(q=>q.reference===target):
    kind==="connection"?linksFor(issue.label).some(item=>item.reference===target):
    (kind==="challenge"||kind==="correction")&&targets(issue.label).includes(target));
}
