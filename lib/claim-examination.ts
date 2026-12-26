import {disclosure} from "./assistance";
import {correctionImpact} from "./issues/correction-impact";
import type {WorkshopEdition} from "./issues/edition";
import {visibleCitations} from "./issues/workshop-origins";
import {available,groupIdeas,type IdeaInput} from "./idea-map";
import {CLAIM_TYPES,SOURCE_ROLES,isClaimType,isSourceRole,intentText} from "./claim-types";

type Entry=IdeaInput & {alias?:string};

// Project only fields already readable alongside the original. Don't copy
// member IDs, private moderation records or the workshop's other metadata.
function describe(c:Entry,index:number,lab:boolean){
  // An edit stores the previous wording. A correction adds a note to the
  // revealed wording, so it must never silently replace the original text.
  const edits=c.revisions.filter(r=>r.kind==="EDIT").length;
  let previous=0,corrections=0;
  const history=c.revisions.flatMap(r=>{
    if(r.kind!=="CORRECTION" && r.kind!=="EDIT")return [];
    const edit=r.kind==="EDIT";
    return [{label:edit?"Earlier wording":"Author correction",
      version:edit?"Wording "+(++previous):"Correction "+(++corrections),
      disclosure:disclosure(r.assistance),text:r.body||"Wording unavailable"}];
  });
  return {
    disclosure:disclosure(c.assistance),intent:intentText(c.claimType),turn:c.kind==="RESPONSE"?"Response":"Initial turn",
    wording:edits+1,corrections,history,
    name:lab&&c.alias?c.alias:"Original "+(index+1),
    text:c.body,
    label:isClaimType(c.claimType)?CLAIM_TYPES[c.claimType]:"Contribution",
    source:c.sourceUrl||null,
    role:c.sourceUrl&&isSourceRole(c.sourceRole)?c.sourceRole:null,
  };
}
export type Original=ReturnType<typeof describe>;
export function roleText(role:Original["role"]){
  return role?SOURCE_ROLES[role]:"Relationship unspecified";
}

export function examineClaim(items:readonly Entry[],id:string,lab=false,editions:readonly WorkshopEdition[]=[]){
  const selected=items.find(c=>c.id===id&&available(c));
  if(!selected)return;
  const round=items.filter(c=>available(c)&&c.phase===selected.phase&&c.cycleKey===selected.cycleKey);
  const group=groupIdeas(round).find(g=>g.originals.some(c=>c.id===id));
  if(!group)return;
  const originals=group.originals.map((c,i)=>describe(c,i,lab));
  const subjects=new Set(group.originals.map(c=>c.id));
  const citations=new Map<string,number[]>();
  originals.forEach((c,i)=>{
    if(!c.source)return;
    const indices=citations.get(c.source)??[];
    indices.push(i);
    citations.set(c.source,indices);
  });
  // Keep contrary uses accessible even after many copies of identical wording.
  // URL equality tells us nothing about the underlying dataset or its accuracy.
  const sources=Array.from(citations,([url,indices])=>{
    const roles=[...new Set(indices.map(i=>originals[i].role))];
    const challenge=indices.find(i=>originals[i].role==="DISPUTES");
    return {url,indices,roles,challenge,conflict:challenge!==undefined&&roles.includes("SUPPORTS")};
  });
  sources.sort((a,b)=>Number(b.challenge!==undefined)-Number(a.challenge!==undefined));

  // A source role describes the author's own words, never the parent claim.
  const replies=selected.kind==="PRIMARY"?round.filter(c=>c.kind==="RESPONSE"&&c.replyToId&&subjects.has(c.replyToId))
    .map((c,i)=>({...describe(c,i,lab),counter:c.claimType==="COUNTERARGUMENT"})):[];
  const parent=selected.kind==="RESPONSE"?round.find(c=>c.id===selected.replyToId&&c.kind==="PRIMARY"):undefined;
  return {
    phase:selected.phase,impact:correctionImpact(round,subjects,editions),originals,sources,replies,citations:visibleCitations(round,subjects,editions),
    selectedIndex:group.originals.indexOf(selected),
    response:selected.kind==="RESPONSE",
    parent:parent?describe(parent,0,lab):null,
    assumption:selected.claimType==="ASSUMPTION",
    conflict:sources.some(s=>s.conflict),
    repeated:sources.some(s=>s.indices.length>1)
  };
}
export type Examination=NonNullable<ReturnType<typeof examineClaim>>;

export function readingQuestions(claim:Examination){
  const next=claim.conflict?"Which passage supports each reading of the same source? What independent observation could settle the disagreement?"
    :claim.sources.length?"What separate observation could confirm or contradict this? Check whether the sources rely on the same underlying data."
    :"What record or firsthand observation could we look for? What result would change our minds?";
  return [
    {label:"Assumptions",text:claim.assumption?"Where might this assumption fail? Whose experience could provide a counterexample?"
      :"What must be true for this claim to hold? Where might it fail?"},
    {label:"Incentives",text:"Who benefits if the claim is accepted? What interests might shape how the evidence is presented?"},
    {label:"Consequences",text:"If this is wrong, who bears the cost? Which decision should we pause or revisit first?"},
    {label:"Next test",text:next}
  ];
}
