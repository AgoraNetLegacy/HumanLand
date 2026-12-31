"use client";
import type { Workshop } from "./panel";
type Contribution=Workshop["contributions"][number];
type Action=(e:React.FormEvent<HTMLFormElement>,action:string,extra?:Record<string,unknown>)=>void;
const reasons:Record<string,string>={RULE_APPLIES:"Rule applies",INSUFFICIENT_EVIDENCE:"Insufficient evidence",NOT_VIOLATION:"Rule does not apply",RULE_CONFIRMED:"Original decision supported",RULE_MISAPPLIED:"Rule was misapplied",NEW_INFORMATION:"New information"};
const rules:Record<string,string>={HARASSMENT:"Targeted harassment",THREAT:"Threat",PRIVATE_INFO:"Private information",SPAM:"Spam"};
export default function ModerationPanel({contribution,current,disabled,act}:{contribution:Contribution;current:Workshop;disabled:boolean;act:Action}){
 const c=contribution;
 return <div>
  {c.restricted&&<p><strong>Restricted in this fictional moderation exercise.</strong></p>}
  {c.moderation.map(m=><div className="challenge moderation-case" tabIndex={-1} id={"moderation-"+m.id} key={m.id}><p>Report: {rules[m.rule]||"Other"} · {m.status.toLowerCase()}{m.disposition?` · ${m.disposition.toLowerCase()}`:""}{m.reviewReason?` · ${reasons[m.reviewReason]||""}`:""}{m.reviewerName?` · reviewed by ${m.reviewerName}`:""}{m.appealStatus?` · appeal ${m.appealStatus.toLowerCase()}`:""}{m.appealReason?` · ${reasons[m.appealReason]||""}`:""}{m.appealReviewerName?` · appeal reviewed by ${m.appealReviewerName}`:""}</p>
   {m.canReview&&<form method="post" onSubmit={e=>act(e,"moderation-review",{caseId:m.id})}><label>Independent demo review<select name="disposition" required defaultValue=""><option value="">Choose outcome</option><option value="KEEP">Keep visible</option><option value="RESTRICT">Restrict visibility</option></select></label><label>Review reason<select name="reason" required defaultValue=""><option value="">Choose reason</option><option value="RULE_APPLIES">Rule applies (restrict)</option><option value="INSUFFICIENT_EVIDENCE">Insufficient evidence (keep)</option><option value="NOT_VIOLATION">Rule does not apply (keep)</option></select></label><button disabled={disabled}>Record review</button></form>}
   {m.canAppeal&&<form method="post" onSubmit={e=>act(e,"moderation-appeal",{caseId:m.id})}>
    <p>An appeal uses no speaking turn. A different participant must review it. If no independent reviewer is available, it stays pending.</p>
    <button className="outline" disabled={disabled}>Appeal this decision</button></form>}
   {m.canDecideAppeal&&<form method="post" onSubmit={e=>act(e,"moderation-appeal-decision",{caseId:m.id})}><label>Independent appeal review<select name="decision" required defaultValue=""><option value="">Choose outcome</option><option value="UPHELD">Uphold decision</option><option value="OVERTURNED">Overturn decision</option></select></label><label>Appeal reason<select name="reason" required defaultValue=""><option value="">Choose reason</option><option value="RULE_CONFIRMED">Original decision supported (uphold)</option><option value="RULE_MISAPPLIED">Rule misapplied (overturn)</option><option value="NEW_INFORMATION">New information (overturn)</option></select></label><button disabled={disabled}>Record appeal decision</button></form>}
   {m.status==="OPEN"&&<p>A participant who is neither the author nor reporter must review this report. If none is available, it remains open.</p>}
   {m.appealStatus==="PENDING"&&<p>The appeal needs a participant who was not the author, reporter, or original reviewer. If none is available, it remains pending.</p>}
  </div>)}
  {c.authorId!==current.memberId&&!c.restricted&&<details><summary>Report this fictional contribution</summary><p>Choose a rule without copying private or harmful text into the report.</p><form method="post" onSubmit={e=>act(e,"moderation-report",{contributionId:c.id})}><label>Demo rule<select name="rule" required defaultValue=""><option value="">Choose a rule</option>{Object.entries(rules).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button disabled={disabled}>Submit demo report</button></form></details>}
 </div>;
}
