import {busModel,departures,type Plan,type Route} from "../last-bus";
import {registerModel,type Policy} from "./seven-days";
import type {Model} from "./model";
import {trial,type Trial} from "./trial";

// Decode against an explicit v1 allowlist, independent of control order.
// Preserve the old codec or reject old links if modelling assumptions change.
const routes:Route[]=["local","express","bridge"];
const busPlans:Plan[]=routes.flatMap(route=>departures.map(departure=>({route,departure})));
const policies:Policy[]=[{rule:"wait"},{rule:"meeting"},{rule:"fallback"}];

function decode<P extends object,C extends number>(model:Model<P,C>,plans:P[],code:string){
  const [,slug,a,b,d]=code.split(".");
  if(slug!==model.listing.slug)return;
  const plan=plans.find(p=>model.planKey(p)===a);
  const reference=plans.find(p=>model.planKey(p)===b);
  const condition=model.conditions.find(c=>String(c)===d);
  if(!plan||!reference||condition===undefined)return;
  const start={plan,reference,condition};
  const snapshot=trial(model,start);
  if(snapshot.code===code)return {...snapshot,start,title:model.listing.title};
}

export function readTrial(code:unknown){
  if(typeof code!=="string"||code.length>80||!code.startsWith("v1."))return;
  const bus=decode(busModel,busPlans,code);
  if(bus)return {...bus,slug:"last-bus" as const};
  const register=decode(registerModel,policies,code);
  if(register)return {...register,slug:"seven-days" as const};
}
export type Replay=NonNullable<ReturnType<typeof readTrial>>;

// Only offer a rerun for a whole, unchanged block. Surrounding text
// belongs to the author. No input is ever interpreted as a link or HTML.
export function replays(body:string){
  const results=new Map<string,Replay>();
  if(body.length>4000)return [];
  for(const match of body.matchAll(/^\[trial ([a-z0-9.-]{1,80})\]$/gm)){
    const code=match[1];
    if(results.has(code))continue;
    const item=readTrial(code);
    if(item&&("\n"+body+"\n").includes("\n"+item.note+"\n"))results.set(code,item);
  }
  return [...results.values()];
}

export function appendTrial(body:string,item:Trial){
  if(body.includes(item.note))return {error:"This comparison is already in your draft."};
  const next=body+(body?"\n\n":"")+item.note;
  if(next.length>4000)return {error:"This would exceed 4,000 characters. Shorten your draft first."};
  return {body:next};
}
