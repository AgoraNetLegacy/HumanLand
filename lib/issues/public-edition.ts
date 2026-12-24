// Shared by publication, the browser and Node's strip-types offline reader.
// Keep database modules and server state out of the reader.
import {WorkshopError} from "../workshop-error.ts";
import {labels,policy,type Patch} from "./correction-fields.ts";
import type {Edition} from "./catalogue";

export const registry="humanland-fictional";
export const format="humanland-issue-v1";

// Select public fields explicitly, including nested values. This record is
// separate from the consented workshop export and its v2/v3 verifier.
export function publicRecord(id:string,topic:string,e:Edition,previous:string|null){
  const {version,title,date,kind,reason,question,impact,assumption,causes,system,proposal,experiment,dissent,next}=e;
  const measure=e.measure&&{unit:e.measure.unit,total:e.measure.total,target:e.measure.target,observed:e.measure.observed};
  const sources=e.sources.map(({title,date,method,finding,limit})=>({title,date,method,finding,limit}));
  return {format,registry,fictional:true,id,topic,version,previous,title,date,kind,reason,question,impact,
    assumption,causes,system,proposal,experiment,measure,dissent,next,sources,...(e.policy?{policy:e.policy}:{})};
}

function plain(value:unknown,max=500){
  if(typeof value!=="string"||!value.trim()||value.length>max)
    throw new WorkshopError("Fill in each text field within its length limit.");
  // A first screen only. Both reviewing accounts still check every field.
  if(/[\p{Cc}\p{Cf}\p{Cs}<>@]|:\/\/|\bwww\.|\b[\w-]+\.[a-z]{2,}\b|(?:\d[\s()+.-]*){7}|[A-Za-z0-9_-]{32,}/iu.test(value.replace(/\r?\n/g," ")))
    throw new WorkshopError("Use plain fictional text. Remove links, contact details, codes and hidden characters.");
  return value.trim();
}

function validDay(value:unknown):value is string{
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const d=new Date(value);
  return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===value;
}

// The form can add one source and correct a result. The predecessor supplies
// the baseline, target, dissent, other source notes and every protected field.
export function correction(base:Edition,raw:unknown,date:string):Edition{
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new WorkshopError("Provide a correction.");
  const p=raw as Patch;
  if(Object.keys(p).some(k=>!Object.hasOwn(labels,k)&&k!=="observed"&&k!=="sourceDate"))
    throw new WorkshopError("Only the correction fields can change.");
  if(!validDay(date)||date<base.date||!validDay(p.sourceDate)||p.sourceDate>date)
    throw new WorkshopError("Check the source date and edition date.");
  if(!base.measure||typeof p.observed!=="string"||!/^(0|[1-9]\d{0,5})$/.test(p.observed)||Number(p.observed)>base.measure.total)
    throw new WorkshopError("Enter a whole result between zero and the original total.");
  const source={title:plain(p.sourceTitle,120),date:p.sourceDate,method:plain(p.method),finding:plain(p.finding),limit:plain(p.limit)};
  if(base.sources.some(s=>s.title.toLowerCase()===source.title.toLowerCase()))
    throw new WorkshopError("Give the new source a distinct title.");
  return {...base,kind:"Correction",version:base.version+1,policy,date,
    title:plain(p.title,120),reason:plain(p.reason),impact:plain(p.impact),experiment:plain(p.experiment),next:plain(p.next),
    measure:{...base.measure,observed:Number(p.observed)},source,sources:[...base.sources,source]};
}

// Reconstruct a correction from its permitted changes only. Callers must
// compare the resulting public record with the complete input.
export function rebuildCorrection(base:Edition,r:ReturnType<typeof publicRecord>){
  const s=r.sources.at(-1)!;
  return correction(base,{title:r.title,reason:r.reason,impact:r.impact,experiment:r.experiment,next:r.next,
      observed:String(r.measure?.observed),sourceTitle:s.title,sourceDate:s.date,method:s.method,finding:s.finding,limit:s.limit},r.date);
}
