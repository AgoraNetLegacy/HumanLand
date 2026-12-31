import {expect,it} from "vitest";
import {correctionTrails,type TrailInput} from "../lib/correction-trails";
import {measurementLine,measurements} from "../lib/issues/correction-impact";
const source=measurements.find(m=>m.issue==="HL-WATER-0001"&&m.edition===5&&m.field==="observed")!;
const line=measurementLine(source,"Depends on","Estimate the gap");
const scope={phase:"Evaluate",cycleKey:"first"};
const claim={id:"turn",body:line,kind:"PRIMARY",replyToId:null,claimType:"EVIDENCE",shared:true,sourceUrl:null,
 sourceRole:null,revisions:[],endorsement:{current:true,correctionCount:0},...scope};
const review={...scope,id:"review",status:"APPROVED",summary:"Check routes",dissent:"Unknown",evidenceIds:["turn","turn"]};
const finding={version:1,invalidatedAt:null,summary:"Check routes",dissent:"Unknown",nextStep:"Measure",publishedAt:"2026-12-01"};
const project={version:3,sourceVersion:1,ruleChange:"Check routes",experiment:"Measure",evidence:"Unknown"};
const sample:TrailInput={contributions:[claim],reviews:[review],findings:[finding],publishedProject:project};
it("separates an endorsed claim and linked review from possible public relevance",()=>{
 const r=correctionTrails(sample);
 expect(r.claims).toMatchObject([{endorsedVersion:1,citations:[{version:1,editions:[{edition:6}]}]}]);
 expect(r.reviews[0].linked).toEqual(["turn"]);
 expect(r.publication?.citations).toEqual([]);
 expect(r.project).toBeNull();
 const direct=correctionTrails({...sample,findings:[{...finding,nextStep:line}]});
 expect(direct.project).toMatchObject({usesPublication:true,sourceVersion:1});
 expect(correctionTrails({...sample,publishedProject:{...project,evidence:line}}).project?.citations).toHaveLength(1);
});
it("ignores restrictions, private turns, superseded reviews, different cycles and removed support",()=>{
 for(const patch of [{shared:false},{restricted:true},{canView:false},{body:measurementLine(source,"Background","context")},
    {body:"81 homes"},{body:line.replace(source.digest,"bad")}]){
  const result=correctionTrails({...sample,contributions:[{...claim,...patch}]});
  expect(result).toEqual({claims:[],reviews:[],publication:null,project:null});
 }
 for(const patch of [{cycleKey:"new"},{status:"SUPERSEDED"},{phase:"Other"}]){
  const r=correctionTrails({...sample,reviews:[{...review,...patch}],contributions:[{...claim,endorsement:null}]});
  expect(r.reviews).toEqual([]);
  expect(r.claims[0].endorsedVersion).toBeNull();
  expect(r.publication).toBeNull();
 }
});
it("keeps appended changes separate from pre-reveal edits and avoids treating a correction as support",()=>{
 const row={...claim,body:"Original",revisions:[{kind:"EDIT",body:line},{kind:"CORRECTION",body:line}],
  endorsement:{current:false,correctionCount:0}};
 const r=correctionTrails({...sample,contributions:[row]});
 expect(r.claims[0]).toMatchObject({corrections:1,endorsedVersion:1,citations:[{version:2}]});
});
it("follows only consecutive explicit publication corrections from a project's actual source",()=>{
 const update=(version:number)=>({...finding,version,tracking:{kind:"CORRECTION",baseVersion:version-1,note:"Updated",reviewAt:"2026-12-31"}});
 const run=(findings:TrailInput["findings"])=>correctionTrails({...sample,findings,reviews:[]});
 expect(run([update(3),update(2),finding]).project?.sourceCorrections).toEqual([2,3]);
 expect(run([update(3),finding]).project).toBeNull();
 expect(run([update(2),{...finding,invalidatedAt:"2026-12-01"}]).project).toBeNull();
 expect(run([{...update(2),tracking:undefined},finding]).project).toBeNull();
});
