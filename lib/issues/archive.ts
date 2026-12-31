import {Prisma, type LabIssueEdition} from "@prisma/client";
import {hasIssueModels} from "../community-models.mjs";
import {CommunityUpdateRequired} from "../community-db";
import {canonicalJson} from "../public-record-schema.mjs";
import {WorkshopError} from "../workshop-error";
import {library} from "./library";
import pins from "./releases.json";
import {noteEditions,preview,snapshot} from "./edition";
import {correction,rebuildCorrection} from "./public-edition";
import type {Edition,Issue} from "./catalogue";

type Tx=Prisma.TransactionClient;
export type File=ReturnType<typeof snapshot>;
export const today=()=>new Date().toISOString().slice(0,10);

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
    const edition=rebuildCorrection(base,r);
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

// No participant text, query fragments or proposed editions enter this lookup.
// One unavailable public history must not disable unrelated workshop turns.
export async function workshopNotes(tx:Tx){
  const groups=await Promise.all(library.map(async ({id})=>{
    const issues=await publishedLibrary(tx,id).catch(issueUnavailable);
    return {id,editions:issues?.flatMap(issue=>noteEditions(issue,(pins as Record<string,string[]>)[id]))};
  }));
  return {editions:groups.flatMap(g=>g.editions??[]),unavailable:groups.filter(g=>!g.editions).map(g=>g.id)};
}
