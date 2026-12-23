import type {LabCircleReview,Prisma} from "@prisma/client";
import {WorkshopError} from "./workshop-error";

export const restricted=(r:LabCircleReview|null)=>r?.decision==="Hide" && r.outcome!=="Restore";

// Only the designated peer can read a restricted question for an appeal.
// Recompute assignments when membership changes. Silence never decides a case.
export async function reviewQueue(tx:Prisma.TransactionClient,circleId:string,owner:string|null){
  const rows=await tx.labCircleLink.findMany({
    where:{circleId,joinedAt:{not:null},membership:{revokedAt:null}},
    select:{membershipId:true,reviewRole:true,question:true,questionKey:true,review:true},
    orderBy:[{joinedAt:"asc"},{id:"asc"}]
  });
  const cases=rows.filter(row=>row.review);
  if(!cases.length)return [];
  const peers=rows.map(row=>row.membershipId);
  const blocks=await tx.labMemberBlock.findMany({where:{blockerId:{in:peers},blockedId:{in:peers}}});
  return cases.map(row=>{
    const r=row.review!;
    const excluded=[row.membershipId,r.reporterId,r.reviewerId];
    const eligible=peers.filter(p=>!excluded.includes(p)&&!blocks.some(b=>
      (b.blockerId===p&&excluded.includes(b.blockedId))||(b.blockedId===p&&excluded.includes(b.blockerId))));
    const pending=!r.decision || (!!r.appeal&&!r.outcome);
    const moderator=rows.find(row=>row.reviewRole==="MODERATOR"&&eligible.includes(row.membershipId));
    const assigned=pending?(moderator?.membershipId??eligible.find(p=>p===owner)??eligible[0]):undefined;
    return {r,assigned,author:row.membershipId,text:row.question!};
  });
}

export function reviewCards(queue:Awaited<ReturnType<typeof reviewQueue>>,id:string){
  return queue.flatMap(({r,assigned,author,text})=>{
    const own=author===id,reviewing=assigned===id;
    if(!own&&!reviewing&&r.reporterId!==id)return [];
    return [{own,id:r.id,category:r.category,text:own||reviewing?text:null,
      decision:r.decision,reason:r.reason,appeal:r.appeal,outcome:r.outcome,explanation:r.explanation,
      waiting:!assigned&&(!r.decision||!!r.appeal&&!r.outcome),
      task:reviewing?(r.appeal?"resolve":"decide"):own&&restricted(r)&&!r.appeal?"appeal":null}];
  });
}

function choice(input:unknown,allowed:string[]){
  if(typeof input!=="string"||!allowed.includes(input))throw new WorkshopError("Choose one of the listed reasons.");
  return input;
}

// All callers hold the circle row lock. No workshop membership or turn is required.
export async function reviewAction(tx:Prisma.TransactionClient,circleId:string,owner:string|null,id:string,input:Record<string,unknown>){
  const unavailable=new WorkshopError("This review has changed or is unavailable to you.",409);
  if(input.action==="report"){
    if(typeof input.questionKey!=="string")throw unavailable;
    const post=await tx.labCircleLink.findFirst({where:{circleId,questionKey:input.questionKey,
      question:{not:null},joinedAt:{not:null},membership:{revokedAt:null},review:null}});
    if(!post||post.membershipId===id)throw unavailable;
    if(await tx.labMemberBlock.findFirst({where:{OR:[{blockerId:id,blockedId:post.membershipId},{blockedId:id,blockerId:post.membershipId}]}}))throw unavailable;
    await tx.labCircleReview.create({data:{linkId:post.id,reporterId:id,
      category:choice(input.category,["Harassment","Private information","Spam","Circle rules"])}});
    return;
  }
  const item=(await reviewQueue(tx,circleId,owner)).find(({r})=>r.id===input.caseId);
  if(!item)throw unavailable;
  const {r,assigned,author}=item;
  const where={id:r.id};
  if(input.action==="appeal"&&author===id&&restricted(r)&&!r.appeal){
    const appeal=choice(input.reason,["Rule misapplied","Context missing","Wrong question"]);
    await tx.labCircleReview.update({where,data:{appeal}});
    return;
  }
  if(assigned!==id)throw unavailable;
  if(input.action==="decide"&&!r.decision){
    const decision=choice(input.decision,["Hide","Keep"]);
    const reason=choice(input.reason,decision==="Hide"?["Rule applies"]:["No violation","Insufficient evidence"]);
    await tx.labCircleReview.update({where,data:{reviewerId:id,decision,reason}});
  }else if(input.action==="resolve"&&r.appeal&&!r.outcome){
    const outcome=choice(input.decision,["Restore","Uphold"]);
    const explanation=choice(input.reason,outcome==="Restore"?["Rule misapplied","Insufficient evidence"]:["Rule confirmed"]);
    await tx.labCircleReview.update({where,data:{appealReviewerId:id,outcome,explanation}});
  }else throw unavailable;
}
