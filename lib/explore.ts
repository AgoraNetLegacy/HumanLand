import {topics} from "./circle-topics.mjs";
import {searchIssues,type indexIssue} from "./issues/search";

// Editorial settings for the fictional examples, outside the edition archive.
// Regions describe the setting of an example. They never identify a reader.
export const areas=["Coastal","Inland","Metropolitan"];
export const regions:Record<string,string>={
  "HL-WATER-0001":"Coastal","HL-HOUSING-0001":"Metropolitan","HL-GOVERNANCE-0001":"Inland"
};
export type Filters={topics:string[];region:string|null;newest:boolean};
export type Preferences=Filters&{revision:string|null;pinnedIssue:string|null;pinnedVersion:number|null};
export const defaults:Filters={topics:[],region:null,newest:false};
export const initialPreferences:Preferences={...defaults,revision:null,pinnedIssue:null,pinnedVersion:null};

export function validFilters(value:unknown):value is Filters{
  if(!value||typeof value!=="object"||Array.isArray(value))return false;
  const f=value as Filters;
  return Object.keys(f).every(key=>Object.hasOwn(defaults,key))&&
    Array.isArray(f.topics)&&f.topics.length<=topics.length&&new Set(f.topics).size===f.topics.length&&
    f.topics.every(t=>topics.includes(t))&&(f.region===null||areas.includes(f.region))&&typeof f.newest==="boolean";
}

type Item=ReturnType<typeof indexIssue>;
export function discover(items:Item[],query:string,filters:Filters){
  const matches=searchIssues(items,query).filter(item=>
    (!filters.topics.length||filters.topics.includes(item.topic))&&
    (!filters.region||regions[item.id]===filters.region));
  if(filters.newest)matches.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
  return matches;
}

type Circle={id:string;valueIds?:string[];topic:string;name:string;starter:string;joined?:boolean;saved?:boolean;following?:boolean};
export function suggestCircles(available:Circle[],selected:string[],interests:string[],muted:string[],activity:{id:string;posted:string}[]=[]){
  const known=new Set<string>();
  const candidates=available.filter(c=>{
    if(known.has(c.id)||muted.includes(c.id)||selected.length&&!selected.includes(c.topic))return false;
    known.add(c.id);
    return true;
  });
  // Only the viewer’s already-visible followed questions supply activity.
  const latest=(c:Circle)=>activity.find(a=>a.id===c.id)?.posted;
  const rank=(c:Circle)=>latest(c)?0:c.joined||c.saved?1:interests.includes(c.topic)?2:3;
  return candidates.sort((a,b)=>rank(a)-rank(b)||(latest(b)??"").localeCompare(latest(a)??"")).slice(0,3).map(c=>({...c,
    reason:latest(c)?"Question · "+latest(c)!.slice(0,10):c.joined||c.saved?"Your circle":selected.length?"Chosen topic":interests.includes(c.topic)?"Profile interest":"Fictional example"}));
}
