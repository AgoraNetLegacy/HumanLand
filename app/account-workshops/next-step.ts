import {PHASES} from "../../lib/discussion-steps";
import type {Workshop} from "./panel";

type Snapshot={
  role:string;memberId:string;used:boolean;
  round:Pick<NonNullable<Workshop["round"]>,"kind"|"expired"|"waitingForTurns">|null;
  members:readonly string[];
  reviews:readonly {status:string;phase:string;proposerId:string;challenges:readonly {status:string}[]}[];
  polls:readonly {closed:boolean;eligible:boolean;voted:boolean}[];
  publication:{consents:readonly {decision:string}[]}|null;
  findings:readonly {invalidatedAt:unknown}[];
};

export function workshopStep(w:Snapshot,targets:number){
 const r=w.round, response=r?.kind==="RESPONSE", facilitator=w.role==="facilitator";
 const review=w.reviews.find(item=>item.status==="PENDING");
 const allReviewed=PHASES.every(phase=>w.reviews.some(item=>item.status==="APPROVED"&&item.phase===phase));
 const solo=w.members.length===1;
 if(r&&!w.used&&!r.expired){
  if(!response)return {title:"Share your idea",body:"Write one contribution for this round. Your idea stays private until responses open.",label:"Write now",target:"write"};
  if(!targets)return {title:"No ideas available to reply to",body:"You can pass this turn if there’s nothing to respond to. Passing uses your turn.",label:"See turn options",target:"round-controls"};
  return {title:"Respond to an idea",body:targets===1?"Your reply will go under the one available idea.":"Choose a contribution and write a reply.",label:"Write now",target:"write"};
 }
 if(r&&facilitator&&!response&&!r.waitingForTurns&&w.used)
  return {title:"Open the response round",body:"This ends initial turns and reveals the ideas to participants. Check that everyone is ready.",label:"Open responses",target:"advance"};
 if(w.polls.some(p=>!p.closed&&p.eligible&&!p.voted))
  return {title:"Review an open poll",body:"Read the options before confirming your vote.",label:"View poll",target:"polls"};
 if(r?.waitingForTurns&&facilitator)
  return {title:"Wait for the remaining turns",body:"Participants still have time to contribute. Review the ideas while you wait.",label:"Read ideas",target:"ideas"};
 if(r?.expired&&!w.used&&facilitator)
  return {title:"The round has ended",body:"Extend the deadline if participants need another chance to use an open turn.",label:"Review the deadline",target:"extend-round"};
 if(solo&&facilitator&&(response||review))
  return {title:"You’ve reached the solo review limit",body:"A different participant must approve the finding. Invitations have closed here. To practice all seven steps on your own, use the guided workshop.",label:"Try the guided workshop",target:"/workshop"};
 if(response&&facilitator)
  return {title:"Propose a finding",body:"Summarize the evidence and preserve disagreements. Another participant will review your proposal.",label:"Draft a finding",target:"proposal"};
 if(review){
  if(facilitator&&review.challenges.some(c=>c.status==="OPEN"))
   return {title:"Address open objections",body:"Read each objection and record your response before approval.",label:"Review objections",target:"pending-review"};
  return {title:review.proposerId===w.memberId?"Awaiting another participant’s review":"Review the proposed finding",body:"Check the evidence and unresolved questions. Approval requires the challenge period to end.",label:"View review",target:"pending-review"};
 }
 if(!r&&w.publication){
  const ready=facilitator&&w.publication.consents.length>0&&w.publication.consents.every(c=>c.decision==="CONSENTED");
  return {title:ready?"Review before publishing":"Review the public preview",body:ready?"Everyone has consented to this version. Check the exact text before publishing.":"Read the proposed text and check each participant’s consent.",label:"View preview",target:"consent"};
 }
 if(!r&&allReviewed){
  if(w.findings[0]&&!w.findings[0].invalidatedAt)
   return {title:"Put the finding to work",body:"Use the published finding to plan a project or check its progress.",label:"See project options",target:"project-options"};
  if(facilitator)return {title:"Prepare a public preview",body:"Choose what to share. Publication requires every participant’s consent.",label:"Draft preview",target:"prepare-preview"};
  return {title:"All seven steps reviewed",body:"The facilitator can now prepare a public preview for everyone to review.",label:"View findings",target:"review"};
 }
 return {title:"Catch up on the discussion",body:r?.expired?"This round has ended.":w.used?"You’ve used this turn. You can still read the discussion.":"Check for updates from your workshop.",label:"Read ideas",target:"ideas"};
}
