import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { listPublicRecords } from "../lib/discovery";
import { addDemoParticipant, advanceRound, createWorkshop, editFrame, safeSourceUrl, submitContribution, reviseContribution } from "../lib/workshop";
import { PHASES, proposeReview, reviseReview, addChallenge, resolveChallenge, approveReview, finishChallengeDemo, reopenPhase, preparePublication, decidePublication, publishFinding } from "../lib/phases";
const db=new PrismaClient();
let alice:string,ben:string,casey:string,workshop:string,round:string;
const frame={title:"Public commitments",question:"How can residents follow a commitment?",solving:"Unclear accountability",needToKnow:"What was promised",success:"A clear next step"};
beforeAll(async()=>{
 process.env.DEMO_MODE="true";
 if (process.env.NODE_ENV === "production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname !== "/humanland_test") throw new Error("Tests require an isolated humanland_test database outside production.");
});
beforeEach(async()=>{
 await db.contribution.deleteMany();await db.turnUse.deleteMany();await db.round.deleteMany();await db.workshopMember.deleteMany();await db.frameRevision.deleteMany();await db.workshop.deleteMany();await db.member.deleteMany();
 const a=await db.member.create({data:{handle:"alice",displayName:"Alice"}}),b=await db.member.create({data:{handle:"ben",displayName:"Ben"}}),c=await db.member.create({data:{handle:"casey",displayName:"Casey"}});
 alice=a.id;ben=b.id;casey=c.id;
 const w=await createWorkshop(db,alice,frame);workshop=w.id;
 await db.workshopMember.createMany({data:[{workshopId:workshop,memberId:ben,role:"participant"},{workshopId:workshop,memberId:casey,role:"participant"}]});
 round=(await db.round.findFirstOrThrow({where:{workshopId:workshop,state:"OPEN"}})).id;
});
afterAll(async()=>{await db.$disconnect()});
describe("a real PostgreSQL workshop",()=>{
 it("lets the facilitator add fictional participants before discussion starts",async()=>{
  const fresh=await createWorkshop(db,alice,{title:"New workshop",question:"What helps?",solving:"A problem",needToKnow:"Evidence",success:"A plan"});
  await expect(addDemoParticipant(db,fresh.id,ben,"casey")).rejects.toThrow("facilitator");
  await expect(addDemoParticipant(db,fresh.id,alice,"unknown")).rejects.toThrow("fictional");
  await addDemoParticipant(db,fresh.id,alice,"ben");
  await addDemoParticipant(db,fresh.id,alice,"ben");
  expect(await db.workshopMember.count({where:{workshopId:fresh.id}})).toBe(2);
  const start=await db.round.findFirstOrThrow({where:{workshopId:fresh.id,state:"OPEN"}});
  await submitContribution(db,{workshopId:fresh.id,roundId:start.id,memberId:ben,body:"My first contribution",requestId:"fresh-1111"});
  await expect(addDemoParticipant(db,fresh.id,alice,"casey")).rejects.toThrow("before the first contribution");
  expect(await db.workshopMember.count({where:{workshopId:fresh.id}})).toBe(2);
  vi.stubEnv("NODE_ENV","production");
  try {await expect(addDemoParticipant(db,fresh.id,alice,"casey")).rejects.toThrow("local development")} finally {vi.unstubAllEnvs()}
 });
 it("preserves previous wording before reveal and appends corrections after reveal",async()=>{
  const post=await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Original wording",requestId:"revision-1111"});
  const input={workshopId:workshop,contributionId:post.contribution.id,memberId:ben,body:"Revised wording"};
  await expect(reviseContribution(db,{...input,memberId:casey})).rejects.toThrow("Only the author");
  expect((await reviseContribution(db,input)).kind).toBe("EDIT");
  expect((await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Original wording",requestId:"revision-1111"})).replayed).toBe(true);
  expect((await db.contribution.findUniqueOrThrow({where:{id:post.contribution.id}})).body).toBe("Revised wording");
  expect((await db.contributionRevision.findFirstOrThrow({where:{contributionId:post.contribution.id}})).body).toBe("Original wording");
  await advanceRound(db,workshop,alice,round);
  expect((await reviseContribution(db,{...input,body:"A later correction"})).kind).toBe("CORRECTION");
  expect((await db.contribution.findUniqueOrThrow({where:{id:post.contribution.id}})).body).toBe("Revised wording");
  expect((await db.contributionRevision.findFirstOrThrow({where:{contributionId:post.contribution.id,kind:"CORRECTION"}})).body).toBe("A later correction");
  expect(await db.turnUse.count({where:{memberId:ben}})).toBe(1);
 });
 it("requires all framing fields and permits only http(s) sources",async()=>{
  await expect(createWorkshop(db,alice,{...frame,solving:"  "})).rejects.toThrow("what you are solving");
  const extra={...frame,id:"caller-chosen-workshop-id",unexpected:{private:"ignored"}};
  const allowlisted=await createWorkshop(db,alice,extra);
  expect(allowlisted.id).not.toBe(extra.id);
  expect(allowlisted.title).toBe(frame.title);
  expect(safeSourceUrl("https://example.com/report")).toBe("https://example.com/report");
  expect(()=>safeSourceUrl("javascript:alert(1)")).toThrow();
 });
 it("keeps the framing history and restricts revisions to the facilitator",async()=>{
  const change={solving:"A clearer problem",needToKnow:"Records",success:"A visible next step"};
  await expect(editFrame(db,workshop,ben,change)).rejects.toThrow("facilitator");
  await editFrame(db,workshop,alice,change);
  expect((await db.workshop.findUniqueOrThrow({where:{id:workshop}})).solving).toBe("A clearer problem");
  const history=await db.frameRevision.findMany({where:{workshopId:workshop}});
  expect(history.map(h=>h.solving)).toContain("Unclear accountability");
  expect(history.map(h=>h.solving)).toContain("A clearer problem");
 });
 it("does not advance an empty round",async()=>{
  await expect(advanceRound(db,workshop,alice,round)).rejects.toThrow("Add a contribution");
  expect((await db.round.findUniqueOrThrow({where:{id:round}})).state).toBe("OPEN");
 });
 it("allows one turn when simultaneous requests arrive and preserves another member's turn",async()=>{
  const base={workshopId:workshop,roundId:round,memberId:ben,body:"One sourced explanation"};
  const results=await Promise.allSettled([submitContribution(db,{...base,requestId:"request-1111"}),submitContribution(db,{...base,requestId:"request-2222"})]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(await db.contribution.count({where:{memberId:ben}})).toBe(1);
  const next=await submitContribution(db,{...base,memberId:casey,requestId:"request-3333"});
  expect(next.contribution.memberId).toBe(casey);
 });
 it("returns the original result on retry and rejects a changed request",async()=>{
  const base={workshopId:workshop,roundId:round,memberId:ben,body:"One idea",requestId:"request-1111"};
  const first=await submitContribution(db,base),repeat=await submitContribution(db,base);
  expect(repeat.replayed).toBe(true);expect(repeat.contribution.id).toBe(first.contribution.id);
  await expect(submitContribution(db,{...base,body:"Different idea"})).rejects.toThrow("different submission");
 });
 it("rejects nonmembers and rolls back a failed contribution write",async()=>{
  const outsider=await db.member.create({data:{handle:"outsider",displayName:"Outsider"}});
  const input={workshopId:workshop,roundId:round,memberId:outsider.id,body:"Attempt",requestId:"request-1111"};
  await expect(submitContribution(db,input)).rejects.toThrow("Join this workshop");
  await db.$executeRawUnsafe('ALTER TABLE "Contribution" ADD CONSTRAINT "test_no_fail" CHECK (body <> \'FAIL\')');
  try {
   await expect(submitContribution(db,{...input,memberId:ben,body:"FAIL"})).rejects.toThrow();
   expect(await db.turnUse.count({where:{memberId:ben}})).toBe(0);
  } finally {await db.$executeRawUnsafe('ALTER TABLE "Contribution" DROP CONSTRAINT "test_no_fail"')}
  expect((await submitContribution(db,{...input,memberId:ben,body:"Recovery"})).contribution.body).toBe("Recovery");
 });
 it("only permits the facilitator to open responses, and the response uses its own turn",async()=>{
  const first=await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Initial",requestId:"request-1111"});
  await expect(advanceRound(db,workshop,ben,round)).rejects.toThrow("facilitator");
  const second=await submitContribution(db,{workshopId:workshop,roundId:round,memberId:alice,body:"Another thread",requestId:"request-9999"});
  const response=await advanceRound(db,workshop,alice,round);
  await expect(submitContribution(db,{workshopId:workshop,roundId:round,memberId:casey,body:"Late",requestId:"request-2222"})).rejects.toThrow("closed");
  expect((await submitContribution(db,{workshopId:workshop,roundId:response.id,memberId:casey,body:"I challenge that",replyToId:first.contribution.id,requestId:"request-3333"})).contribution.kind).toBe("RESPONSE");
  await expect(submitContribution(db,{workshopId:workshop,roundId:response.id,memberId:casey,body:"Again in another thread",replyToId:second.contribution.id,requestId:"request-4444"})).rejects.toThrow("already used");
 });

 it("holds a timed review, preserves objections, and advances exactly once",async()=>{
  await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Original evidence",requestId:"request-1111"});
  const response=await advanceRound(db,workshop,alice,round);
  const review=await proposeReview(db,{workshopId:workshop,memberId:alice,roundId:response.id,summary:"A finding",dissent:"Uncertainty remains"});
  const objection=await addChallenge(db,{reviewId:review.id,memberId:ben,body:"Missing context"});
  await expect(approveReview(db,{reviewId:review.id,memberId:alice})).rejects.toThrow("different participant");
  await expect(approveReview(db,{reviewId:review.id,memberId:casey})).rejects.toThrow("challenge period");
  await expect(reviseReview(db,{reviewId:review.id,memberId:ben,summary:"Changed",dissent:"Disagreement"})).rejects.toThrow("facilitator");
  await reviseReview(db,{reviewId:review.id,memberId:alice,summary:"Revised finding",dissent:"Uncertainty remains"});
  expect((await db.reviewRevision.findFirstOrThrow({where:{reviewId:review.id}})).summary).toBe("A finding");
  await expect(finishChallengeDemo(db,{reviewId:review.id,memberId:ben})).rejects.toThrow("facilitator");
  await finishChallengeDemo(db,{reviewId:review.id,memberId:alice});
  await expect(addChallenge(db,{reviewId:review.id,memberId:ben,body:"Late"})).rejects.toThrow("period has ended");
  await expect(approveReview(db,{reviewId:review.id,memberId:casey})).rejects.toThrow("open objections");
  await resolveChallenge(db,{challengeId:objection.id,memberId:alice,resolution:"Preserved for the next phase",preserve:true});
  const results=await Promise.allSettled([approveReview(db,{reviewId:review.id,memberId:ben}),approveReview(db,{reviewId:review.id,memberId:casey})]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(await db.round.count({where:{workshopId:workshop,state:"OPEN",phase:"Establish evidence"}})).toBe(1);
  expect((await db.phaseChallenge.findUniqueOrThrow({where:{id:objection.id}})).status).toBe("PRESERVED");
  expect((await db.phaseReview.findUniqueOrThrow({where:{id:review.id}})).windowShortened).toBe(true);
 });
 it("restarts the 24-hour challenge period after a revision and blocks production shortcut",async()=>{
  await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Start",requestId:"request-1111"});
  const response=await advanceRound(db,workshop,alice,round);
  const review=await proposeReview(db,{workshopId:workshop,memberId:alice,roundId:response.id,summary:"First",dissent:"None"});
  await finishChallengeDemo(db,{reviewId:review.id,memberId:alice});
  await reviseReview(db,{reviewId:review.id,memberId:alice,summary:"Changed",dissent:"None"});
  const changed=await db.phaseReview.findUniqueOrThrow({where:{id:review.id}});
  expect(changed.challengeUntil.getTime()).toBeGreaterThan(Date.now()+23*60*60*1000);
  expect(changed.windowShortened).toBe(false);
  process.env.DEMO_MODE="false";
  try {await expect(finishChallengeDemo(db,{reviewId:review.id,memberId:alice})).rejects.toThrow("local demonstration");}
  finally {process.env.DEMO_MODE="true";}
 });
 it("requires consent to an exact preview and marks a published finding when a phase reopens",async()=>{
  await expect(preparePublication(db,{workshopId:workshop,memberId:alice,summary:"Public",dissent:"None",nextStep:"Review"})).rejects.toThrow("seven");
  let current=round;
  const phasePrimaries:string[]=[];
  for(let i=0;i<PHASES.length;i++){
   const contribution=await submitContribution(db,{workshopId:workshop,roundId:current,memberId:ben,body:"Private material "+i,requestId:"request-cycle-"+i});
   phasePrimaries.push(contribution.contribution.id);
   const response=await advanceRound(db,workshop,alice,current);
   const review=await proposeReview(db,{workshopId:workshop,memberId:alice,roundId:response.id,summary:"Working finding "+i,dissent:"Unresolved"});
   await finishChallengeDemo(db,{reviewId:review.id,memberId:alice});
   const next=await approveReview(db,{reviewId:review.id,memberId:casey});
   if("roundId" in next && next.roundId)current=next.roundId;
  }
  expect(await listPublicRecords(db)).toEqual([]);
  const preview=await preparePublication(db,{workshopId:workshop,memberId:alice,summary:"Approved public text",dissent:"Some uncertainty",nextStep:"Check next month"});
  await expect(publishFinding(db,{draftId:preview.id,memberId:alice})).rejects.toThrow("consent");
  expect(await listPublicRecords(db)).toEqual([]);
  await decidePublication(db,{draftId:preview.id,memberId:alice,agree:true});
  await decidePublication(db,{draftId:preview.id,memberId:ben,agree:false});
  await decidePublication(db,{draftId:preview.id,memberId:casey,agree:true});
  await expect(publishFinding(db,{draftId:preview.id,memberId:alice})).rejects.toThrow("consent");
  await decidePublication(db,{draftId:preview.id,memberId:ben,agree:true});
  await expect(publishFinding(db,{draftId:preview.id,memberId:ben})).rejects.toThrow("facilitator");
  const finding=await publishFinding(db,{draftId:preview.id,memberId:alice});
  expect(finding.summary).toBe("Approved public text");
  expect(JSON.stringify(finding)).not.toContain("Private material");
  expect(await listPublicRecords(db)).toEqual([{id:workshop,title:frame.title,question:frame.question,version:1,publishedAt:finding.publishedAt.toISOString(),underReview:false}]);
  await createWorkshop(db,alice,{...frame,title:"Private workshop must not appear"});
  expect(await listPublicRecords(db)).toHaveLength(1);
  const nextDraft=await preparePublication(db,{workshopId:workshop,memberId:alice,summary:"New version",dissent:"None",nextStep:"Check again"});
  await decidePublication(db,{draftId:nextDraft.id,memberId:alice,agree:true});
  const revised=await preparePublication(db,{workshopId:workshop,memberId:alice,summary:"Revised public text",dissent:"None",nextStep:"Check again"});
  expect((await db.publicationConsent.findMany({where:{draftId:revised.id}})).every(c=>c.decision==="PENDING")).toBe(true);
  await expect(decidePublication(db,{draftId:nextDraft.id,memberId:ben,agree:true})).rejects.toThrow("no longer open");
  await expect(reopenPhase(db,{workshopId:workshop,memberId:ben,phase:"Trace causes",reason:"New evidence"})).rejects.toThrow("facilitator");
  const reopened=await reopenPhase(db,{workshopId:workshop,memberId:alice,phase:"Trace causes",reason:"New evidence"});
  expect((await listPublicRecords(db))[0].underReview).toBe(true);
  expect(reopened.phase).toBe("Trace causes");
  expect(await db.phaseReview.count({where:{workshopId:workshop,status:"APPROVED"}})).toBe(2);
  expect(await db.phaseReview.count({where:{workshopId:workshop,status:"SUPERSEDED"}})).toBe(5);
  expect((await db.finding.findUniqueOrThrow({where:{id:finding.id}})).invalidatedAt).not.toBeNull();
  expect((await db.publicationDraft.findUniqueOrThrow({where:{id:revised.id}})).status).toBe("SUPERSEDED");
  await expect(preparePublication(db,{workshopId:workshop,memberId:alice,summary:"Premature",dissent:"None",nextStep:"Check"})).rejects.toThrow("seven");
  await submitContribution(db,{workshopId:workshop,roundId:reopened.id,memberId:casey,body:"New evidence",requestId:"request-reopen-1"});
  const secondResponse=await advanceRound(db,workshop,alice,reopened.id);
  await expect(submitContribution(db,{workshopId:workshop,roundId:secondResponse.id,memberId:ben,body:"Old branch",replyToId:phasePrimaries[2],requestId:"request-reopen-2"})).rejects.toThrow("not in this workshop");
 });

 it("serializes reopening against a contribution to the phase being replaced",async()=>{
  await submitContribution(db,{workshopId:workshop,roundId:round,memberId:ben,body:"Start",requestId:"request-race-1"});
  const response=await advanceRound(db,workshop,alice,round);
  const review=await proposeReview(db,{workshopId:workshop,memberId:alice,roundId:response.id,summary:"First finding",dissent:"None"});
  await finishChallengeDemo(db,{reviewId:review.id,memberId:alice});
  const next=await approveReview(db,{reviewId:review.id,memberId:casey});
  if(!("roundId" in next) || !next.roundId) throw new Error("Expected next round.");
  const outcomes=await Promise.allSettled([
   reopenPhase(db,{workshopId:workshop,memberId:alice,phase:"Define the problem",reason:"New source"}),
   submitContribution(db,{workshopId:workshop,roundId:next.roundId,memberId:casey,body:"Another thought",requestId:"request-race-2"})
  ]);
  expect(outcomes[0].status).toBe("fulfilled");
  const open=await db.round.findMany({where:{workshopId:workshop,state:"OPEN"}});
  expect(open).toHaveLength(1);expect(open[0].phase).toBe("Define the problem");
  expect((await db.round.findUniqueOrThrow({where:{id:next.roundId}})).state).toBe("SUPERSEDED");
 });

});

it("binds retries, edits and corrections to the author's disclosure for each version",async()=>{
  const input={workshopId:workshop,roundId:round,memberId:ben,body:"Initial",assistance:"AI_EDIT",requestId:"disclosure-1111"};
  await expect(submitContribution(db,{...input,assistance:"VERIFIED"})).rejects.toThrow("disclosure");
  const post=await submitContribution(db,input);
  const patch={workshopId:workshop,memberId:ben,contributionId:post.contribution.id,body:input.body};
  await expect(reviseContribution(db,{...patch,assistance:"UNKNOWN"})).rejects.toThrow("disclosure");
  expect((await reviseContribution(db,{...patch,assistance:"AI_BOTH"})).kind).toBe("EDIT");
  expect((await submitContribution(db,input)).replayed).toBe(true);
  await expect(submitContribution(db,{...input,assistance:"OWN"})).rejects.toThrow("already used");
  await reviseContribution(db,{...patch,body:"New wording"});
  await advanceRound(db,workshop,alice,round);
  await reviseContribution(db,{...patch,body:"Additional detail",assistance:"OWN"});
  await reviseContribution(db,{...patch,body:"Another detail"});
  const row=await db.contribution.findUniqueOrThrow({where:{id:patch.contributionId},include:{revisions:true}});
  expect(row.assistance).toBe("AI_BOTH");
  expect(row.revisions).toEqual(expect.arrayContaining([
    expect.objectContaining({kind:"EDIT",assistance:"AI_EDIT"}),
    expect.objectContaining({kind:"EDIT",assistance:"AI_BOTH"}),
    expect.objectContaining({kind:"CORRECTION",body:"Additional detail",assistance:"OWN"}),
    expect.objectContaining({kind:"CORRECTION",body:"Another detail",assistance:"UNDECLARED"})
  ]));
});
