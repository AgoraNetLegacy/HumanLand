import {available,type IdeaInput} from "./idea-map";
import {dependencyChanges} from "./issues/correction-impact";
import type {WorkshopEdition} from "./issues/edition";
import type {PublicFinding} from "./public-record.mjs";

type Claim=IdeaInput&{endorsement?:{current:boolean;correctionCount:number|null}|null};
type Review={id:string;status:string;phase:string;cycleKey:string|null;evidenceIds:string[];summary:string;dissent:string};
type Project={version:number;sourceVersion:number;ruleChange:string;evidence:string;experiment:string};
export type TrailInput={contributions:Claim[];reviews:Review[];findings:PublicFinding[];publishedProject:Project|null};

// One member's existing workshop projection only. No private references are
// inserted into published findings. Approval alone never proves dependence.
export function correctionTrails(input:TrailInput,extra:readonly WorkshopEdition[]=[]){
 const changes=dependencyChanges(extra);
 const claims=new Map<string,ReturnType<typeof inspect>>();
 function inspect(c:Claim){
  const later=c.revisions.filter(r=>r.kind==="CORRECTION");
  const versions=[c.body,...later.map(r=>r.body??"")];
  const citations=versions.flatMap((text,index)=>changes(text).map(change=>({...change,version:index+1})));
  const support=c.endorsement?.correctionCount;
  const endorsed=support!=null&&(!c.endorsement?.current||citations.some(x=>x.version<=support+1));
  return {id:c.id,phase:c.phase,cycleKey:c.cycleKey,body:c.body,corrections:later.length,citations,
    endorsedVersion:endorsed&&support!=null?support+1:null};
 }
 for(const c of input.contributions){
  if(!available(c)||claims.has(c.id))continue;
  const row=inspect(c);
  if(row.citations.length||row.corrections)claims.set(c.id,row);
 }
 const reviews=input.reviews.flatMap(r=>{
  if(!r.cycleKey||!["PENDING","APPROVED"].includes(r.status))return [];
  const linked=[...new Set(r.evidenceIds)].filter(id=>{
   const c=claims.get(id);
   return c&&c.phase===r.phase&&c.cycleKey===r.cycleKey;
  });
  const citations=changes([r.summary,r.dissent].join("\n"));
  return linked.length||citations.length?[{id:r.id,status:r.status,phase:r.phase,linked,citations}]:[];
 });
 const linked=new Set(reviews.flatMap(r=>r.linked));
 const visible=[...claims.values()].filter(c=>c.citations.length||c.endorsedVersion||linked.has(c.id));
 const latest=input.findings[0];
 const finding=latest&&!latest.invalidatedAt?latest:null;
 const project=input.publishedProject;
 const publication=finding?changes([finding.summary,finding.dissent,finding.nextStep].join("\n")):[];
 const plan=project?changes([project.ruleChange,project.evidence,project.experiment].join("\n")):[];
 const context=reviews.some(r=>r.status==="APPROVED");
 const compare=finding?.tracking?.kind==="CORRECTION"&&finding.tracking.baseVersion===finding.version-1&&
  input.findings.some(f=>f.version===finding.version-1&&!f.invalidatedAt);
 // Only step between consecutive, active, explicitly corrected versions.
 const byVersion=new Map(input.findings.map(f=>[f.version,f]));
 const sourceCorrections:number[]=[];
 if(project&&finding){
  let cursor=byVersion.get(project.sourceVersion);
  while(cursor&&!cursor.invalidatedAt&&cursor.version<finding.version){
   const next:PublicFinding|undefined=byVersion.get(cursor.version+1);
   if(!next||next.invalidatedAt||next.tracking?.kind!=="CORRECTION"||next.tracking.baseVersion!==cursor.version)break;
   sourceCorrections.push(next.version);
   cursor=next;
  }
 }
 const sourceChanged=sourceCorrections.length>0;
 const usesPublication=!!(project&&finding&&project.sourceVersion===finding.version&&publication.length);
 return {claims:visible,reviews,
  publication:finding&&(publication.length||context||compare)?
    {version:finding.version,citations:publication,prior:compare?finding.version-1:null,note:compare?finding.tracking?.note:null}:null,
  project:project&&(plan.length||sourceChanged||usesPublication)?
    {version:project.version,sourceVersion:project.sourceVersion,citations:plan,sourceCorrections,usesPublication}:null};
}
