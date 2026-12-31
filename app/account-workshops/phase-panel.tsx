"use client";
import { PublicationPanel } from "./publication-panel";
import type { Workshop } from "./panel";

import { PHASES as phases } from "@/lib/discussion-steps";
import { EvidencePicker, EvidenceReferences, ReviewGaps } from "../components/evidence-links";
import { LocalTime } from "../components/local-time";
import { ReviewCriteria } from "../components/discussion-coach";

type Action=(e:React.FormEvent<HTMLFormElement>,action:string,extra?:Record<string,unknown>)=>void;
export default function PhasePanel({current,disabled,act}:{current:Workshop;disabled:boolean;act:Action}){
 const review=current.reviews.find(r=>r.status==="PENDING"),completed=current.reviews.filter(r=>r.status==="APPROVED");
 const facilitator=current.role==="facilitator";
 return <>
  {current.reviews.filter(r=>r.status!=="PENDING").length>0&&<details className="review-box"><summary>Earlier phase findings</summary>{current.reviews.filter(r=>r.status!=="PENDING").map(r=><article key={r.id} id={"phase-record-"+r.id} tabIndex={-1}><h4>{r.phase} · {r.status.toLowerCase()}</h4><p>{r.summary}</p><p>Disagreement: {r.dissent}</p><EvidenceReferences ids={r.evidenceIds} contributions={current.contributions}/>{r.challenges.map(c=><p key={c.id}>Objection: {c.body} · {c.status.toLowerCase()}{c.resolution&&` · ${c.resolution}`}</p>)}</article>)}</details>}
  {facilitator&&current.round?.kind==="RESPONSE"&&<form id="proposal" tabIndex={-1} method="post" className="review-box" onSubmit={e=>act(e,"propose",{roundId:current.round?.id})}><h3>Propose a finding</h3><p>Another participant must review the finding after objections are addressed.</p><ReviewCriteria phase={current.round.phase}/><label>Proposed finding<textarea name="summary" required maxLength={4000}/></label><label>Disagreement or uncertainty<textarea name="dissent" required maxLength={4000}/></label><EvidencePicker contributions={current.contributions.filter(c=>c.phase===current.round?.phase&&c.cycleKey===current.round?.cycleKey)}/><button disabled={disabled||current.round.waitingForTurns}>Propose finding for review</button></form>}
  {review&&<section id="pending-review" tabIndex={-1} className="review-box"><h3>Review: {review.phase}</h3><ReviewCriteria phase={review.phase}/>
   <ReviewGaps contributions={current.contributions.filter(c=>c.phase===review.phase&&c.cycleKey===review.cycleKey)} selected={review.evidenceIds}/><p>{review.summary}</p><p>Disagreement: {review.dissent}</p><EvidenceReferences ids={review.evidenceIds} contributions={current.contributions}/><p>Challenge period ends <LocalTime iso={review.challengeUntil}/>.{review.windowShortened?" Ended early for the demo.":""}</p>
   {review.challenges.map(c=><article className="challenge" key={c.id}><strong>Objection · {c.status.toLowerCase()}</strong><p>{c.body}</p>{c.resolution&&<p>Response: {c.resolution}</p>}{facilitator&&c.status==="OPEN"&&<form method="post" onSubmit={e=>act(e,"resolve",{reviewId:review.id,challengeId:c.id,preserve:true})}><label>Response or reason to preserve<textarea name="resolution" required maxLength={4000}/></label><button disabled={disabled}>Preserve and address</button></form>}</article>)}
   {review.revisions.length>0&&<details><summary>Earlier proposed versions</summary>{review.revisions.map(r=><div key={r.id}><p>{r.summary}</p><p>{r.dissent}</p><EvidenceReferences ids={r.evidenceIds} contributions={current.contributions}/></div>)}</details>}
   {facilitator&&<details><summary>Revise proposed finding</summary><form method="post" onSubmit={e=>act(e,"revise",{reviewId:review.id})}><label>Revised finding<textarea name="summary" defaultValue={review.summary} required maxLength={4000}/></label><label>Disagreement or uncertainty<textarea name="dissent" defaultValue={review.dissent} required maxLength={4000}/></label><EvidencePicker selected={review.evidenceIds} contributions={current.contributions.filter(c=>c.phase===review.phase&&c.cycleKey===review.cycleKey)}/><button disabled={disabled}>Save revision</button></form></details>}
   <form method="post" onSubmit={e=>act(e,"challenge",{reviewId:review.id})}><label>Raise an objection<textarea name="body" required maxLength={4000}/></label><button disabled={disabled}>Record objection</button></form>
   {facilitator&&<form method="post" onSubmit={e=>act(e,"finish-demo",{reviewId:review.id})}><p>For this local fictional demonstration, the 24-hour challenge period can be ended early.</p><button disabled={disabled}>End challenge period for demo</button></form>}
   {current.memberId!==review.proposerId&&<form method="post" onSubmit={e=>act(e,"approve",{reviewId:review.id})}><p>Approval requires the challenge period to end and all objections to be addressed.</p><button disabled={disabled}>Approve and continue</button></form>}
  </section>}
  {facilitator&&completed.length>0&&<details className="review-box"><summary>Revisit an earlier phase</summary><p>Later findings are marked for review and any publication preview is superseded.</p><form method="post" onSubmit={e=>act(e,"reopen")}><label>Phase<select name="phase" required>{completed.map(r=><option key={r.id} value={r.phase}>{r.phase}</option>)}</select></label><label>Reason<textarea name="reason" required maxLength={4000}/></label><button disabled={disabled||current.round?.waitingForTurns}>Reopen phase</button></form></details>}
  {current.reopenings.length>0&&<details className="review-box"><summary>Reopened phases</summary>{current.reopenings.map(r=><p key={r.id}>{r.phase}: {r.reason}</p>)}</details>}
  <PublicationPanel current={current} disabled={disabled} act={act} canPrepare={facilitator&&completed.length===phases.length&&!current.round}/>
 </>;
}
