"use client";

import {useMemo} from "react";
import {correctionTrails,type TrailInput} from "@/lib/correction-trails";
import {measurementLine,measurements} from "@/lib/issues/correction-impact";
import {useNoteLibrary} from "../components/note-library";
import s from "./correction-trails.module.css";

type Trail=ReturnType<typeof correctionTrails>;
type Change=Trail["reviews"][number]["citations"][number];

function Changes({rows}:{rows:Change[]}){
 return <>{rows.map(({measurement:m,editions,reasons},index)=><div className={s.measure} key={index}>
  <strong>{m.issue} · {m.field==="target"?"Target":"Observed"} · {m.unit}</strong>
  <p><a href={"/challenges/"+m.issue+"?edition="+m.edition}>Edition {m.edition}</a> · {m.value}{editions.map(e=><span key={e.edition}> → Edition {e.edition} · {e.measure[m.field]}</span>)}</p>
  {editions.map(e=><p key={e.edition}><a href={"/challenges/"+m.issue+"?edition="+e.edition}>Edition {e.edition}</a> · {e.reason}</p>)}
  {m.latest>editions[editions.length-1].edition&&<a href={"/challenges/"+m.issue+"?edition="+m.latest}>Latest edition · {m.latest}</a>}
  {reasons.map(reason=><p key={reason}>Why it mattered · {reason}</p>)}
 </div>)}</>;
}

function TrailView({trail,workshopId}:{trail:Trail;workshopId?:string}){
 const {claims,reviews,publication,project}=trail;
 const lab=!workshopId;
 return <div className={s.flow}>
  {claims.map((c,i)=><div key={c.id}>
   <strong>Statement {i+1} · {c.phase}</strong>
   <p>{c.body.split(/\r?\n/).filter(line=>!line.startsWith("Measurement · ")).join("\n").slice(0,240)||"See the cited measurement."}</p>
   {c.citations.map((change,j)=><section key={j}>
     {change.version>1&&<small>Introduced in correction {change.version-1}</small>}
     <Changes rows={[change]}/>
   </section>)}
   {c.corrections>0&&<p>Author corrections · {c.corrections}. Check whether the author already addressed the issue.</p>}
   {c.endorsedVersion!==null&&<p className={s.support}>You endorsed version {c.endorsedVersion}. Your choice stays with that version.</p>}
   {!lab&&<a href={"#contribution-"+c.id}>Review statement and corrections</a>}
  </div>)}
  {reviews.map(r=><div key={r.id}>
   <strong>{r.status==="APPROVED"?"Approved":"Proposed"} finding · {r.phase}</strong>
   {r.linked.length>0&&<p>References {r.linked.map(id=>"statement "+(claims.findIndex(c=>c.id===id)+1)).join(", ")}. Does the reasoning still hold?</p>}
   {lab&&<p>The town missed its target.</p>}
   <Changes rows={r.citations}/>
   {!lab&&<a href={r.status==="PENDING"?"#pending-review":"#phase-record-"+r.id}>Read the finding and objections</a>}
  </div>)}
  {publication&&<div>
   <strong>Published conclusion · Version {publication.version}</strong>
   {publication.prior!==null&&<p>Corrects version {publication.prior}. {publication.note}</p>}
   {!publication.citations.length&&publication.prior===null&&<p>Context check only. A phase finding needs review. The publication has no direct link to the changed measurement.</p>}
   {lab?<p>The conclusion cites the same route count and recommends reaching nine more homes.</p>:<Changes rows={publication.citations}/>}
   {!lab&&<a href={"#finding-"+publication.version}>Check the published wording</a>}
  </div>}
  {project&&<div>
   <strong>Project · Version {project.version}</strong>
   {project.sourceCorrections.length>0&&<p>The project used finding {project.sourceVersion}. Later corrections · {project.sourceCorrections.join(", ")}.</p>}
   {project.usesPublication&&<p>The project used finding {project.sourceVersion}, which cites a changed measurement.</p>}
   {lab&&<p>The plan is to open another tap to reach nine more homes.</p>}
   <Changes rows={project.citations}/>
   <p>Would the original plan still work with the corrected evidence?</p>
   {!lab&&<a href={"/projects?w="+encodeURIComponent(workshopId)}>Review the project</a>}
  </div>}
 </div>;
}

export function CorrectionTrails({current}:{current:TrailInput&{id:string}}){
 const extra=useNoteLibrary();
 const trail=useMemo(()=>correctionTrails(current,extra),[current,extra]);
 if(!trail.claims.length&&!trail.reviews.length&&!trail.publication&&!trail.project)return null;
 return <details className={s.panel}>
   <summary>Review changes to the evidence</summary>
   <p>These references may deserve another look. An author correction may already resolve the issue. Opening this list leaves all decisions unchanged.</p>
   <TrailView trail={trail} workshopId={current.id}/>
 </details>;
}

function example():TrailInput{
 const count=measurements.find(m=>m.issue==="HL-WATER-0001"&&m.edition===5&&m.field==="observed")!;
 const cite=measurementLine(count,"Depends on","Subtract the route count from the target of 90.");
 const scope={phase:"Evaluate",cycleKey:"trial"};
 return {
  contributions:[{...scope,id:"gap",kind:"PRIMARY",body:"Nine more homes would meet the target.\n"+cite,
   claimType:"EVIDENCE",shared:true,replyToId:null,sourceRole:null,sourceUrl:null,revisions:[],
   endorsement:{current:true,correctionCount:0}}],
  reviews:[{...scope,id:"trial",status:"APPROVED",evidenceIds:["gap"],summary:"The town missed its target.",dissent:"Check the gate."}],
  findings:[{version:1,summary:"The town missed its target.",nextStep:"Reach nine more homes.\n"+cite,
   dissent:"Check the gate.",publishedAt:"2026-06-02",invalidatedAt:null}],
  publishedProject:{version:1,sourceVersion:1,ruleChange:"Open another tap",experiment:"Reach nine homes",evidence:"Route survey"}
 };
}

export function CorrectionExample(){
 const trail=useMemo(()=>correctionTrails(example()),[]);
 return <section id="correction-trail" className={s.panel} aria-label="Correction exercise">
  <h2>What changes when the evidence changes?</h2>
  <p>Fictional exercise · Imagine you endorsed a plan to reach nine more homes. A walking audit found a locked gate.</p>
  <details>
   <summary>Follow the correction</summary>
   <TrailView trail={trail}/>
   <details className={s.answer}>
    <summary>Compare the two conclusions</summary>
    <p>The target stayed at 90. The gap grew from 9 homes to 18. The finding that the town missed its target still holds. A plan to reach only nine more homes now falls short.</p>
   </details>
   <p>This example uses an invented endorsement. No account decision is recorded.</p>
  </details>
 </section>;
}
