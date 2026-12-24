import {Prisma, type LabIssueEdition} from "@prisma/client";
import {hasIssueModels} from "../community-models.mjs";
import {CommunityUpdateRequired} from "../community-db";
import {canonicalJson} from "../public-record-schema.mjs";
import {WorkshopError} from "../workshop-error";
import {library} from "./library";
import {preview,snapshot} from "./edition";
import {labels,policy,type Patch} from "./correction-fields";
import type {Edition,Issue} from "./catalogue";

type Tx=Prisma.TransactionClient;
export type File=ReturnType<typeof snapshot>;
export const today=()=>new Date().toISOString().slice(0,10);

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
function correction(base:Edition,raw:unknown,date:string):Edition{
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

export function propose(issue:Issue,raw:unknown,expected:unknown){
  const previous=preview(issue).at(-1)!.manifest.digest;
  if(expected!==previous)throw new WorkshopError("This edition has changed. Reload and review the latest evidence.",409);
  return snapshot(issue.id,issue.topic,correction(issue.editions.at(-1)!,raw,today()),previous);
}

// Rebuild from permitted fields and compare the entire canonical document.
// Never return the parsed database value to a page or download.
export function readChange(issue:Issue,base:Edition,previous:string,document:string,digest:string){
  try{
    const r:File["record"]=JSON.parse(document).record;
    const s=r.sources.at(-1)!;
    const edition=correction(base,{title:r.title,reason:r.reason,impact:r.impact,experiment:r.experiment,next:r.next,
      observed:String(r.measure?.observed),sourceTitle:s.title,sourceDate:s.date,method:s.method,finding:s.finding,limit:s.limit},r.date);
    const file=snapshot(issue.id,issue.topic,edition,previous);
    if(file.manifest.digest===digest&&canonicalJson(file)===document)return {edition,file};
  }catch{/* Withhold invalid or private bytes. */}
  throw new WorkshopError("The local edition could not be checked. Review the archive before continuing.",503);
}

function restore(issue:Issue,rows:LabIssueEdition[]):Issue{
  if(!rows.length)return issue;
  const editions=[...issue.editions];
  let previous=preview(issue).at(-1)!.manifest.digest;
  for(const row of rows){
    if(row.version!==editions.length+1)throw new WorkshopError("Local issue history is incomplete.",503);
    const {edition}=readChange(issue,editions.at(-1)!,previous,row.document,row.digest);
    editions.push(edition);
    previous=row.digest;
  }
  return {...issue,editions};
}

export async function publishedLibrary(tx:Tx,id?:string){
  if(!hasIssueModels(tx))throw new CommunityUpdateRequired();
  const issues=library.filter(i=>id===undefined||i.id===id);
  try{
    const rows=await tx.labIssueEdition.findMany({where:{issueId:{in:issues.map(i=>i.id)}},orderBy:{version:"asc"}});
    return issues.map(issue=>restore(issue,rows.filter(r=>r.issueId===issue.id)));
  }catch(error){
    if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2021","P2022"].includes(error.code))
      throw new CommunityUpdateRequired();
    throw error;
  }
}

export function issueUnavailable(error:unknown):undefined{
  if(error instanceof WorkshopError&&error.status===503)return undefined;
  throw error;
}
