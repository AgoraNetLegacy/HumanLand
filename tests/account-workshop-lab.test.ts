import {projectInbox} from "../lib/inbox";
import {workshopEndorsement} from "../lib/account-workshop-lab";
import {projectWorkspace,projectAction,publishedProjects} from "../lib/institution-projects";
import {meetsTarget} from "../lib/project-fields";
import {acknowledge,contributionBoard} from "../lib/useful-contributions";
import {enforceLabBudgets} from "../lib/lab-request-budget";
import {sendWorkshopInvitation,respondToInvitation,workshopInbox} from "../lib/workshop-invitations";
import { ideaThreads, reviewSignals } from "../lib/idea-map";
import { readPublicRecord } from "../lib/public-finding";
import { createPublicRecord } from "../lib/public-record.mjs";
import {presenceFixture} from "./presence-fixture";
import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { tokenHash } from "../lib/passkey-lab";
import { revokeLabMembership } from "../lib/invitation-lab";
import { createWorkshop } from "../lib/workshop";
import { selectedRound } from "../lib/participation-checkpoints";
import { useRoundAccessWindow,accountWorkshopCheckpointAction,createAccountWorkshop,submitAccountWorkshopContribution,advanceAccountWorkshop,extendAccountWorkshopRound,getAccountWorkshop,listAccountWorkshops,accountWorkshopPhaseAction,accountWorkshopPollAction,accountWorkshopModerationAction,reviseAccountWorkshopContribution,passAccountWorkshopRound } from "../lib/account-workshop-lab";
import { PHASES } from "../lib/phases";
const db=new PrismaClient(),sessions=["p".repeat(43),"q".repeat(43),"r".repeat(43),"s".repeat(43)];
let accounts:string[]=[];
async function addAccountWorkshopMember(db:PrismaClient,secret:string,id:string,handle:string){
 const expectedHandle="labfixture"+sessions.indexOf(secret);
 await sendWorkshopInvitation(db,secret,id,{handle,expectedHandle});
 const recipient=sessions[Number(handle.slice(-1))];
 const [invite]=await workshopInbox(db,recipient,handle);
 await respondToInvitation(db,recipient,{invitationId:invite.id,action:"accept-invite",expectedHandle:handle});
}
const frame={title:"Local test",question:"What should change?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable step"};
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 // Keep the older fictional workshop flows separate from the V1 policy suite.
 process.env.HUMANLAND_ASSURANCE_FIXTURE="1";
 await db.contribution.deleteMany();await db.turnUse.deleteMany();await db.workshop.deleteMany();await db.passkeyLabAccount.deleteMany();await db.member.deleteMany();accounts=[];
 for(let i=0;i<4;i++){
  const a=await db.passkeyLabAccount.create({data:{handle:`labfixture${i}`,credentialId:`labcredential${i}`,publicKey:Buffer.from([i+1])}});
  await db.passkeyLabMembership.create({data:{accountId:a.id}});
  await db.passkeyLabSession.create({data:{id:tokenHash(sessions[i]),accountId:a.id,expiresAt:new Date(Date.now()+60000)}});accounts.push(a.id);
 }
});
afterAll(async()=>{await db.$disconnect()});
describe("account-backed fictional workshop",()=>{
 it("shows each signed-in participant their own turn status",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const alice=await getAccountWorkshop(db,sessions[0],w.id);if(!alice.round)throw Error("Missing round");
  expect((await listAccountWorkshops(db,sessions[0]))[0]).toMatchObject({turn:"available",reminders:[{kind:"turn",dueAt:alice.round.closesAt}]});
  await passAccountWorkshopRound(db,sessions[0],{workshopId:w.id,roundId:alice.round.id,requestId:"overview-pass"});
  expect((await listAccountWorkshops(db,sessions[0]))[0]).toMatchObject({turn:"used",reminders:[]});
  expect((await listAccountWorkshops(db,sessions[1]))[0].turn).toBe("available");
  expect(await listAccountWorkshops(db,sessions[2])).toEqual([]);
  await db.round.update({where:{id:alice.round.id},data:{closesAt:new Date(Date.now()-1000)}});
  expect((await listAccountWorkshops(db,sessions[1]))[0]).toMatchObject({turn:"expired",reminders:[]});
  expect((await listAccountWorkshops(db,sessions[0]))[0].reminders).toContainEqual({kind:"extension",label:"Consider extending the expired round",dueAt:null});
 });
 it("records an expired-round extension without resetting used turns",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing round");
  const roundId=view.round.id;
  await passAccountWorkshopRound(db,sessions[0],{workshopId:w.id,roundId,requestId:"extension-pass"});
  await expect(extendAccountWorkshopRound(db,sessions[0],w.id,roundId,"Too early")).rejects.toThrow("Only an expired round");
  await db.round.update({where:{id:roundId},data:{closesAt:new Date(Date.now()-1000)}});
  await expect(extendAccountWorkshopRound(db,sessions[1],w.id,roundId,"Not facilitator")).rejects.toThrow("Only the facilitator");
  await expect(extendAccountWorkshopRound(db,sessions[0],w.id,roundId," ")).rejects.toThrow("reason");
  const attempts=await Promise.allSettled([extendAccountWorkshopRound(db,sessions[0],w.id,roundId,"Give people time"),extendAccountWorkshopRound(db,sessions[0],w.id,roundId,"Give people time")]);
  expect(attempts.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  const reopened=await getAccountWorkshop(db,sessions[0],w.id);
  expect(reopened.round?.expired).toBe(false);expect(reopened.round?.extensions.map(e=>e.reason)).toEqual(["Give people time"]);expect(reopened.used).toBe(true);
  await expect(submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId,body:"Second turn",requestId:"extension-submit"})).rejects.toThrow("already used");
  await passAccountWorkshopRound(db,sessions[1],{workshopId:w.id,roundId,requestId:"extension-peer"});
  await advanceAccountWorkshop(db,sessions[0],w.id,roundId);
  expect((await getAccountWorkshop(db,sessions[0],w.id)).round?.kind).toBe("RESPONSE");
 });
 it("requires active membership and restricts workshop creation to the lab",async()=>{
  await expect(createAccountWorkshop(db,"no-session",frame)).rejects.toThrow("Sign in");
  await revokeLabMembership(db,sessions[2]);
  await expect(createAccountWorkshop(db,sessions[2],frame)).rejects.toThrow("active demo membership");
  const w=await createAccountWorkshop(db,sessions[0],frame);
  expect(await db.passkeyLabWorkshop.count({where:{workshopId:w.id}})).toBe(1);
  expect((await listAccountWorkshops(db,sessions[0])).map(x=>x.id)).toContain(w.id);
  await expect(getAccountWorkshop(db,sessions[1],w.id)).rejects.toThrow("not a workshop participant");
 });
 it("uses passkey sessions for a private initial turn and a separate response",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await expect(addAccountWorkshopMember(db,sessions[1],w.id,"labfixture2")).rejects.toThrow("facilitator");
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const ben=await getAccountWorkshop(db,sessions[1],w.id);if(!ben.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:ben.round.id,body:"Ben's private first thought",requestId:"account-req-1"});
  await expect(addAccountWorkshopMember(db,sessions[0],w.id,"labfixture2")).rejects.toThrow("before the first contribution");
  const alice=await getAccountWorkshop(db,sessions[0],w.id);
  expect(alice.contributions).toHaveLength(0);
  await expect(submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:ben.round.id,body:"Another thought",requestId:"account-req-2"})).rejects.toThrow("already used");
  await advanceAccountWorkshop(db,sessions[0],w.id,ben.round.id);
  const reveal=await getAccountWorkshop(db,sessions[0],w.id);
  expect(reveal.contributions[0].body).toBe("Ben's private first thought");
  if(!reveal.round)throw Error("Missing response round");
  await submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId:reveal.round.id,body:"A response",replyToId:reveal.contributions[0].id,requestId:"account-req-3"});
  expect((await getAccountWorkshop(db,sessions[0],w.id)).used).toBe(true);
 });
 it("prevents this authentication path from changing an ordinary demo workshop",async()=>{
  await createAccountWorkshop(db,sessions[0],frame);
  const member=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[0]}});if(!member.memberId)throw Error("Missing member");
  const ordinary=await createWorkshop(db,member.memberId,frame);
  const round=await db.round.findFirstOrThrow({where:{workshopId:ordinary.id}});
  await expect(submitAccountWorkshopContribution(db,sessions[0],{workshopId:ordinary.id,roundId:round.id,body:"Wrong workshop",requestId:"account-req-4"})).rejects.toThrow("Lab workshop not found");
 });
 it("stores declared intent for each turn without creating an endorsement",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const initial=await getAccountWorkshop(db,sessions[1],w.id);
  const first={workshopId:w.id,roundId:initial.round!.id,body:"I walked this route.",requestId:"intent-firsthand-turn",claimType:"FIRSTHAND"};
  await submitAccountWorkshopContribution(db,sessions[1],first);
  expect((await getAccountWorkshop(db,sessions[0],w.id)).contributions).toHaveLength(0);
  await advanceAccountWorkshop(db,sessions[0],w.id,first.roundId);
  const revealed=await getAccountWorkshop(db,sessions[0],w.id);
  const parent=revealed.contributions[0];
  expect(parent.claimType).toBe("FIRSTHAND");
  const reply={workshopId:w.id,roundId:revealed.round!.id,body:"Was the gate open?",requestId:"intent-question-turn",replyToId:parent.id,claimType:"QUESTION"};
  await expect(submitAccountWorkshopContribution(db,sessions[0],{...reply,claimType:"ENDORSE"})).rejects.toThrow("contribution type");
  expect((await getAccountWorkshop(db,sessions[0],w.id)).used).toBe(false);
  await submitAccountWorkshopContribution(db,sessions[0],reply);
  expect((await submitAccountWorkshopContribution(db,sessions[0],reply)).replayed).toBe(true);
  const read=await getAccountWorkshop(db,sessions[1],w.id);
  expect(read.contributions.filter(c=>c.replyToId===parent.id).map(c=>c.claimType)).toEqual(["QUESTION"]);
  expect(await db.labAcknowledgement.count({where:{contributionId:parent.id}})).toBe(0);
  await expect(db.contribution.update({where:{id:parent.id},data:{claimType:"ENDORSE"}})).rejects.toThrow();
 });
 it("lets only the author revise before reveal and add a correction afterwards",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  let view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing round");
  const claim={workshopId:w.id,roundId:view.round.id,body:"Original idea",sourceUrl:"https://example.org/evidence",claimType:"EVIDENCE",sourceRole:"SUPPORTS",requestId:"editable-turn"};
  await expect(submitAccountWorkshopContribution(db,sessions[1],{...claim,claimType:"VERIFIED_TRUE"})).rejects.toThrow("contribution type");
  await expect(submitAccountWorkshopContribution(db,sessions[1],{...claim,sourceUrl:null})).rejects.toThrow("relationship");
  await expect(submitAccountWorkshopContribution(db,sessions[1],{...claim,sourceRole:"CERTIFIES"})).rejects.toThrow("relationship");
  expect((await getAccountWorkshop(db,sessions[1],w.id)).used).toBe(false);
  await submitAccountWorkshopContribution(db,sessions[1],claim);
  expect((await submitAccountWorkshopContribution(db,sessions[1],claim)).replayed).toBe(true);
  await expect(submitAccountWorkshopContribution(db,sessions[1],{...claim,claimType:"ASSUMPTION"})).rejects.toThrow("different submission");

  view=await getAccountWorkshop(db,sessions[1],w.id);const contribution=view.contributions[0];
  await expect(reviseAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,contributionId:contribution.id,body:"Not my idea"})).rejects.toThrow("Only the author");
  await reviseAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,contributionId:contribution.id,body:"Revised idea"});
  expect((await getAccountWorkshop(db,sessions[0],w.id)).contributions).toHaveLength(0);
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round!.id);
  await reviseAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,contributionId:contribution.id,body:"A later correction"});
  const revealed=(await getAccountWorkshop(db,sessions[0],w.id)).contributions[0];
  expect(revealed.body).toBe("Revised idea");expect(revealed.sourceUrl).toBe("https://example.org/evidence");
  expect(revealed.revisions.map(r=>({kind:r.kind,body:r.body}))).toEqual([{kind:"EDIT",body:"Original idea"},{kind:"CORRECTION",body:"A later correction"}]);
  await revokeLabMembership(db,sessions[1]);
  await expect(reviseAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,contributionId:contribution.id,body:"Revoked edit"})).rejects.toThrow("active demo membership");
 });
 it("records a pass as the same round allowance and progresses when everyone passes",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing round");
  const pass={workshopId:w.id,roundId:view.round.id,requestId:"alice-pass-request"};
  expect((await passAccountWorkshopRound(db,sessions[0],pass)).replayed).toBe(false);
  expect((await passAccountWorkshopRound(db,sessions[0],pass)).replayed).toBe(true);
  await expect(submitAccountWorkshopContribution(db,sessions[0],{...pass,requestId:"after-pass-request",body:"Too late"})).rejects.toThrow("already used");
  await expect(advanceAccountWorkshop(db,sessions[0],w.id,view.round.id)).rejects.toThrow("every participant has passed");
  const competing=await Promise.allSettled([
   passAccountWorkshopRound(db,sessions[1],{...pass,requestId:"ben-pass-request"}),
   submitAccountWorkshopContribution(db,sessions[1],{...pass,requestId:"ben-submit-request",body:"Concurrent thought"})
  ]);
  expect(competing.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);
  expect((await getAccountWorkshop(db,sessions[0],w.id)).round?.kind).toBe("RESPONSE");
 });
 it("opens responses without a contribution if all participants explicitly pass",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing round");
  await passAccountWorkshopRound(db,sessions[0],{workshopId:w.id,roundId:view.round.id,requestId:"alice-all-pass"});
  await passAccountWorkshopRound(db,sessions[1],{workshopId:w.id,roundId:view.round.id,requestId:"ben-all-pass"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);
  expect((await getAccountWorkshop(db,sessions[0],w.id)).round?.kind).toBe("RESPONSE");
 });
 it("does not permit a revoked account to submit, even when revocation races a request",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing round");
  const submit={workshopId:w.id,roundId:view.round.id,body:"Race submission",requestId:"account-race-1"};
  const outcomes=await Promise.allSettled([submitAccountWorkshopContribution(db,sessions[1],submit),revokeLabMembership(db,sessions[1])]);
  expect(outcomes[1].status).toBe("fulfilled");
  await expect(submitAccountWorkshopContribution(db,sessions[1],{...submit,requestId:"account-race-2"})).rejects.toThrow("active demo membership");
  const account=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[1]}});expect(account.revokedAt).not.toBeNull();
  expect(await db.contribution.count({where:{workshopId:w.id}})).toBeLessThanOrEqual(1);
 });
 async function publicationFixture(){
  const {id}=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],id,"labfixture1");
  const {memberId}=await getAccountWorkshop(db,sessions[0],id);
  await db.round.updateMany({where:{workshopId:id},data:{state:"CLOSED"}});
  await db.phaseReview.createMany({data:PHASES.map((phase,i)=>({
   workshopId:id,phase,roundId:"fictional-"+i,status:"APPROVED",summary:"Private review",dissent:"Private dissent",proposerId:memberId
  }))});
  const act=(who:number,action:string,input:Record<string,unknown>={})=>accountWorkshopPhaseAction(db,sessions[who],id,action,input);
  const preview=async()=> (await getAccountWorkshop(db,sessions[0],id)).publication!;
  const publish=async()=>{
   const draftId=(await preview()).id;
   for(const who of [0,1])await act(who,"consent",{draftId,agree:true});
   await act(0,"publish",{draftId,changeNote:"Never copy fields at publish time"});
  };
  const text={summary:"Public result",dissent:"One open question",nextStep:"Check the date"};
  await act(0,"prepare",text);
  await publish();
  return {id,act,preview,publish,update:{...text,baseVersion:1,changeKind:"CORRECTION",changeNote:"Fixed the date"}};
 }
 it("requires an explicit change and fresh consent while keeping previews out of public records",async()=>{
  const {id,act,preview,publish,update}=await publicationFixture();
  const before=await readPublicRecord(db,id);
  expect(before?.findings[0].tracking?.kind).toBe("ORIGINAL");
  await expect(act(1,"prepare",update)).rejects.toThrow("facilitator");
  await expect(act(2,"prepare",update)).rejects.toThrow();
  await expect(act(0,"prepare",{...update,baseVersion:null})).rejects.toThrow("changed");
  await expect(act(0,"prepare",{...update,changeKind:"REVISED"})).rejects.toThrow("update type");
  await expect(act(0,"prepare",{...update,changeNote:"   "})).rejects.toThrow("Describe");
  const race=await Promise.allSettled([act(0,"prepare",update),act(0,"prepare",update)]);
  expect(race.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const draftId=(await preview()).id;
  await act(0,"consent",{draftId,agree:true});
  await act(1,"consent",{draftId,agree:false});
  await expect(act(0,"publish",{draftId})).rejects.toThrow("All members");
  expect(await readPublicRecord(db,id)).toEqual(before);
  await act(0,"prepare",{...update,changeNote:"Corrected the month",expectedDraftId:draftId});
  expect((await preview()).consents.every(c=>c.decision==="PENDING")).toBe(true);
  await expect(act(1,"consent",{draftId,agree:true})).rejects.toThrow("no longer open");
  await publish();
  const after=await readPublicRecord(db,id);
  expect(after?.findings).toHaveLength(2);
  expect(after?.findings[1]).toEqual(before?.findings[0]);
  expect(after?.findings[0].tracking).toEqual({kind:"CORRECTION",baseVersion:1,note:"Corrected the month",reviewAt:before?.findings[0].tracking?.reviewAt});
  expect(JSON.stringify(after)).not.toMatch(/Private|labfixture|Never copy|Fixed the date|fictional problem/);
  await expect(act(0,"prepare",update)).rejects.toThrow("changed");
 });
 it("keeps overdue reminders through corrections, renews on follow-up and retires on reopening",async()=>{
  const {id,act,publish,update,preview}=await publicationFixture();
  const reminders=async()=> (await listAccountWorkshops(db,sessions[1]))[0].reminders.filter(r=>r.kind==="follow-up");
  const overdue=async(version:number)=>db.finding.update({where:{workshopId_version:{workshopId:id,version}},
   data:{publishedAt:new Date("2020-01-01T00:00:00Z"),reviewAt:new Date("2020-01-31T00:00:00Z")}});
  expect(await reminders()).toEqual([]);
  await overdue(1);
  expect(await reminders()).toMatchObject([{target:"finding-1"}]);
  await act(0,"prepare",update);await publish();
  expect(await reminders()).toMatchObject([{target:"finding-2",dueAt:"2020-01-31T00:00:00.000Z"}]);
  await act(0,"prepare",{...update,baseVersion:2,changeKind:"FOLLOW_UP",changeNote:"Trial started"});
  expect(await reminders()).toHaveLength(1);
  await publish();
  const record=await readPublicRecord(db,id);
  expect(createPublicRecord(record!).format).toBe("humanland-public-record-v3");
  expect(record?.findings[0].tracking?.kind).toBe("FOLLOW_UP");
  expect(await reminders()).toEqual([]);
  await overdue(3);
  expect(await reminders()).toMatchObject([{target:"finding-3"}]);
  await act(0,"prepare",{...update,baseVersion:3,changeNote:"Private pending correction"});
  const draftId=(await preview()).id;
  await act(0,"reopen",{phase:PHASES[0],reason:"Private new evidence"});
  expect(await reminders()).toEqual([]);
  await expect(act(0,"publish",{draftId})).rejects.toThrow("no longer open");
  expect((await readPublicRecord(db,id))?.findings.every(f=>f.invalidatedAt)).toBe(true);
  expect(JSON.stringify(await readPublicRecord(db,id))).not.toContain("Private");
 });
 it("requires a reviewed revision after reopening and carries the invalidation into the export",async()=>{
  const {id,act,publish,update}=await publicationFixture();
  const phase=PHASES[PHASES.length-1];
  await act(0,"reopen",{phase,reason:"Private reassessment"});
  await expect(act(0,"prepare",update)).rejects.toThrow("seven");
  const workshop=()=>getAccountWorkshop(db,sessions[0],id);
  const round=(await workshop()).round!;
  await submitAccountWorkshopContribution(db,sessions[0],{workshopId:id,roundId:round.id,body:"Private test change",requestId:"version-reconsidered"});
  await advanceAccountWorkshop(db,sessions[0],id,round.id);
  await act(0,"propose",{roundId:(await workshop()).round!.id,summary:"Revised proposal",dissent:"Uncertain"});
  const reviewId=(await workshop()).reviews.find(r=>r.status==="PENDING")!.id;
  await act(0,"finish-demo",{reviewId});
  await act(1,"approve",{reviewId});
  await expect(act(0,"prepare",update)).rejects.toThrow("update type");
  await act(0,"prepare",{...update,changeKind:"REVISED",changeNote:"Reconsidered after review"});
  await publish();
  const {record}=createPublicRecord((await readPublicRecord(db,id))!);
  expect(record.findings[0]).toMatchObject({invalidatedAt:null,tracking:{kind:"REVISED",baseVersion:1}});
  expect(record.findings[1].invalidatedAt).toBeTruthy();
  expect(JSON.stringify(record)).not.toContain("Private");
 });
 it("runs all phases with independent review, objections, consent, publication and reopening",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const other=await createAccountWorkshop(db,sessions[0],frame);
  const act=(who:number,action:string,input:Record<string,unknown>={})=>accountWorkshopPhaseAction(db,sessions[who],w.id,action,input);
  for(const [index,phase] of PHASES.entries()){
   let view=await getAccountWorkshop(db,sessions[0],w.id);expect(view.round?.phase).toBe(phase);if(!view.round)throw Error("Missing primary round");
   await submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId:view.round.id,body:`Initial thought ${index}`,requestId:`phase-initial-${index}`});
   await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);
   view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing response round");
   await act(0,"propose",{roundId:view.round.id,summary:`Finding ${index}`,dissent:"None raised"});
   view=await getAccountWorkshop(db,sessions[0],w.id);const review=view.reviews.find(r=>r.status==="PENDING");if(!review)throw Error("Missing review");
   expect((await listAccountWorkshops(db,sessions[1])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).toContain("challenge");
   await expect(act(0,"approve",{reviewId:review.id})).rejects.toThrow("different participant");
   await expect(act(1,"approve",{reviewId:review.id})).rejects.toThrow("challenge period");
   if(index===0){
    await expect(accountWorkshopPhaseAction(db,sessions[0],other.id,"finish-demo",{reviewId:review.id})).rejects.toThrow("Lab workshop not found");
    await expect(act(2,"challenge",{reviewId:review.id,body:"Outsider objection"})).rejects.toThrow("Join this workshop");
    await act(1,"challenge",{reviewId:review.id,body:"Important uncertainty"});
    expect((await listAccountWorkshops(db,sessions[0])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).toContain("objections");
    const challenged=await getAccountWorkshop(db,sessions[0],w.id);const challenge=challenged.reviews.find(r=>r.id===review.id)?.challenges[0];if(!challenge)throw Error("Missing challenge");
    await act(0,"finish-demo",{reviewId:review.id});
    await expect(act(1,"approve",{reviewId:review.id})).rejects.toThrow("open objections");
    await act(0,"resolve",{challengeId:challenge.id,resolution:"Uncertainty preserved",preserve:true});
   }else await act(0,"finish-demo",{reviewId:review.id});
   expect((await listAccountWorkshops(db,sessions[1])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).toContain("review");
   expect((await listAccountWorkshops(db,sessions[0])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).not.toContain("review");
   await act(1,"approve",{reviewId:review.id});
  }
  let view=await getAccountWorkshop(db,sessions[0],w.id);expect(view.reviews.filter(r=>r.status==="APPROVED")).toHaveLength(7);expect(view.round).toBeNull();
  await act(0,"prepare",{summary:"Public conclusion",dissent:"Uncertainty",nextStep:"Review later"});
  view=await getAccountWorkshop(db,sessions[0],w.id);const draft=view.publication;if(!draft)throw Error("Missing publication draft");
  expect((await listAccountWorkshops(db,sessions[1])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).toContain("consent");
  await act(0,"consent",{draftId:draft.id,agree:true});await expect(act(0,"publish",{draftId:draft.id})).rejects.toThrow("All members");
  await act(1,"consent",{draftId:draft.id,agree:true});
  expect((await listAccountWorkshops(db,sessions[0])).find(x=>x.id===w.id)?.reminders.map(r=>r.kind)).toContain("publish");
  expect((await listAccountWorkshops(db,sessions[1])).find(x=>x.id===w.id)?.reminders).toEqual([]);
  await act(0,"publish",{draftId:draft.id});
  view=await getAccountWorkshop(db,sessions[0],w.id);expect(view.findings[0]).toMatchObject({summary:"Public conclusion",invalidatedAt:null});
  await act(0,"reopen",{phase:PHASES[0],reason:"New evidence"});view=await getAccountWorkshop(db,sessions[0],w.id);
  expect(view.round?.phase).toBe(PHASES[0]);expect(view.reviews.filter(r=>r.status==="APPROVED")).toHaveLength(0);expect(view.findings[0].invalidatedAt).not.toBeNull();
 });
 it("keeps unrevealed contributions private if a later phase is superseded",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  let view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing primary round");
  await submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId:view.round.id,body:"Earlier visible thought",requestId:"privacy-earlier-turn"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing response round");
  await accountWorkshopPhaseAction(db,sessions[0],w.id,"propose",{roundId:view.round.id,summary:"Finding",dissent:"None"});
  view=await getAccountWorkshop(db,sessions[0],w.id);const review=view.reviews.find(r=>r.status==="PENDING");if(!review)throw Error("Missing review");
  await accountWorkshopPhaseAction(db,sessions[0],w.id,"finish-demo",{reviewId:review.id});await accountWorkshopPhaseAction(db,sessions[1],w.id,"approve",{reviewId:review.id});
  view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing next phase");
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:view.round.id,body:"Never revealed thought",requestId:"privacy-later-turn"});
  const own=await getAccountWorkshop(db,sessions[1],w.id);const privateId=own.contributions.find(c=>c.body==="Never revealed thought")?.id;if(!privateId)throw Error("Missing private thought");
  await accountWorkshopPhaseAction(db,sessions[0],w.id,"reopen",{phase:PHASES[0],reason:"Revisit earlier evidence"});
  expect((await getAccountWorkshop(db,sessions[0],w.id)).contributions.some(c=>c.body==="Never revealed thought")).toBe(false);
  expect((await getAccountWorkshop(db,sessions[1],w.id)).contributions.some(c=>c.body==="Never revealed thought")).toBe(true);
  await expect(accountWorkshopModerationAction(db,sessions[0],w.id,"moderation-report",{contributionId:privateId,rule:"SPAM"})).rejects.toThrow("before reveal");
 });
 it("rejects phase actions after membership revocation",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  let view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId:view.round.id,body:"Initial idea",requestId:"revoked-review-turn"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);view=await getAccountWorkshop(db,sessions[0],w.id);if(!view.round)throw Error("Missing round");
  await accountWorkshopPhaseAction(db,sessions[0],w.id,"propose",{roundId:view.round.id,summary:"Finding",dissent:"None"});
  view=await getAccountWorkshop(db,sessions[0],w.id);const review=view.reviews.find(r=>r.status==="PENDING");if(!review)throw Error("Missing review");
  await revokeLabMembership(db,sessions[1]);
  await expect(accountWorkshopPhaseAction(db,sessions[1],w.id,"challenge",{reviewId:review.id,body:"Revoked"})).rejects.toThrow("active demo membership");
  expect(await db.phaseChallenge.count({where:{reviewId:review.id}})).toBe(0);
 });
 it("freezes poll eligibility, hides interim totals and prevents concurrent duplicate votes",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const poll=(who:number,action:string,input:Record<string,unknown>)=>accountWorkshopPollAction(db,sessions[who],w.id,action,input);
  await expect(poll(1,"poll-create",{question:"Question?",options:["One","Two"]})).rejects.toThrow("facilitator");
  await expect(poll(0,"poll-create",{question:"Question?",options:["One","one"]})).rejects.toThrow("distinct");
  await poll(0,"poll-create",{question:"What next?",options:["One","Two"]});
  expect((await listAccountWorkshops(db,sessions[1]))[0].reminders.map(r=>r.kind)).toContain("poll");
  let view=await getAccountWorkshop(db,sessions[0],w.id);const id=view.polls[0].id;expect(view.polls[0].results).toBeNull();
  await expect(poll(2,"poll-vote",{pollId:id,choice:0,requestId:"outside-vote"})).rejects.toThrow("Join this workshop");
  await expect(poll(1,"poll-vote",{pollId:id,choice:9,requestId:"invalid-vote"})).rejects.toThrow("Choose a poll option");
  const extra="t".repeat(43);await db.passkeyLabSession.create({data:{id:tokenHash(extra),accountId:accounts[1],expiresAt:new Date(Date.now()+60000)}});
  const results=await Promise.allSettled([poll(1,"poll-vote",{pollId:id,choice:0,requestId:"ben-first-vote"}),accountWorkshopPollAction(db,extra,w.id,"poll-vote",{pollId:id,choice:1,requestId:"ben-second-vote"})]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect((await listAccountWorkshops(db,sessions[1]))[0].reminders.map(r=>r.kind)).not.toContain("poll");
  view=await getAccountWorkshop(db,sessions[0],w.id);expect(view.polls[0].results).toBeNull();expect(view.polls[0].voted).toBe(false);
  expect(await poll(0,"poll-vote",{pollId:id,choice:1,requestId:"alice-vote"})).toEqual({replayed:false});
  expect(await poll(0,"poll-vote",{pollId:id,choice:1,requestId:"alice-vote"})).toEqual({replayed:true});
  await poll(0,"poll-close",{pollId:id});
  view=await getAccountWorkshop(db,sessions[0],w.id);expect(view.polls[0].results?.eligible).toBe(2);expect(view.polls[0].results?.votes).toBe(2);expect(view.polls[0].results?.counts.reduce((a,b)=>a+b,0)).toBe(2);
  await expect(poll(1,"poll-vote",{pollId:id,choice:0,requestId:"late-vote"})).rejects.toThrow("already voted");
 });
 it("reads only the current voter status and separates closed aggregates from the next poll",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const act=(action:string,input:Record<string,unknown>)=>accountWorkshopPollAction(db,sessions[0],w.id,action,input);
  const create=()=>act("poll-create",{question:"Which proposal?",options:["A","B","C"]});
  await create();
  const pollId=(await getAccountWorkshop(db,sessions[0],w.id)).polls[0].id;
  await act("poll-vote",{pollId,choice:1,requestId:"never-return-to-browser"});
  const logs:string[]=[];
  const observed=new PrismaClient({log:[{level:"query",emit:"event"}]});
  observed.$on("query",event=>{if(event.query.includes("LabPollVoter"))logs.push(event.query)});
  try{
   const open=await getAccountWorkshop(observed,sessions[1],w.id);
   expect(open.polls[0]).toMatchObject({eligible:true,voted:false,results:null});
   expect(logs.length).toBeGreaterThan(0);
   expect(logs.join(" ")).not.toMatch(/"choice"|"requestId"/);
   await act("poll-close",{pollId});
   await create();
   const view=await getAccountWorkshop(observed,sessions[1],w.id);
   expect(view.polls.find(p=>p.id===pollId)?.results).toEqual({eligible:2,votes:1,counts:[0,1,0]});
   expect(view.polls.find(p=>p.id!==pollId)?.results).toBeNull();
   expect(JSON.stringify(view)).not.toContain("never-return-to-browser");
  }finally{await observed.$disconnect()}
 });
 it("rejects late votes and references to another lab workshop's poll",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame),other=await createAccountWorkshop(db,sessions[0],frame);
  await accountWorkshopPollAction(db,sessions[0],w.id,"poll-create",{question:"Question?",options:["Yes","No"]});
  const id=(await getAccountWorkshop(db,sessions[0],w.id)).polls[0].id;
  await expect(accountWorkshopPollAction(db,sessions[0],other.id,"poll-vote",{pollId:id,choice:0,requestId:"wrong-poll"})).rejects.toThrow("Poll not found");
  await db.labPoll.update({where:{id},data:{closesAt:new Date(0)}});
  await expect(accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",{pollId:id,choice:0,requestId:"expired-poll"})).rejects.toThrow("poll is closed");
  expect((await getAccountWorkshop(db,sessions[0],w.id)).polls[0].results?.votes).toBe(0);
 });
 it("does not add later participants to an existing poll electorate",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await accountWorkshopPollAction(db,sessions[0],w.id,"poll-create",{question:"Question?",options:["Yes","No"]});
  const id=(await getAccountWorkshop(db,sessions[0],w.id)).polls[0].id;
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  expect((await getAccountWorkshop(db,sessions[1],w.id)).polls[0].eligible).toBe(false);
  await expect(accountWorkshopPollAction(db,sessions[1],w.id,"poll-vote",{pollId:id,choice:0,requestId:"late-member-vote"})).rejects.toThrow("frozen poll electorate");
  await revokeLabMembership(db,sessions[0]);
  await expect(accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",{pollId:id,choice:0,requestId:"revoked-vote"})).rejects.toThrow("active demo membership");
 });
 it("groups only revealed ideas and preserves each source, reply target and correction independently",async()=>{
  const {id}=await createAccountWorkshop(db,sessions[0],frame);
  for(const handle of ["labfixture1","labfixture2"])await addAccountWorkshopMember(db,sessions[0],id,handle);
  const read=(i:number)=>getAccountWorkshop(db,sessions[i],id);
  const roundId=(await read(0)).round!.id;
  const base={workshopId:id,roundId,body:"Compare the treatment plans.",claimType:"PROPOSAL",sourceUrl:"https://example.org/plans"};
  const first=await submitAccountWorkshopContribution(db,sessions[1],{...base,requestId:"idea-first",sourceRole:"SUPPORTS"});
  expect(ideaThreads((await read(1)).contributions)).toEqual([]);
  expect((await read(0)).contributions).toEqual([]);
  const second=await submitAccountWorkshopContribution(db,sessions[2],{...base,requestId:"idea-second",sourceRole:"DISPUTES"});
  await advanceAccountWorkshop(db,sessions[0],id,roundId);
  const revealed=await read(0);
  const reply=await submitAccountWorkshopContribution(db,sessions[0],{workshopId:id,roundId:revealed.round!.id,body:"What would disprove this?",claimType:"COUNTERARGUMENT",replyToId:second.contribution.id,requestId:"idea-response"});
  const rows=(await read(1)).contributions;
  const threads=ideaThreads(rows);
  expect(threads).toHaveLength(1);
  expect(threads[0].idea.sources.get(base.sourceUrl)).toEqual(new Set(["SUPPORTS","DISPUTES"]));
  expect(threads[0].responses[0].first.id).toBe(reply.contribution.id);
  expect(reviewSignals(rows,[first.contribution.id]).unlinkedChallenges.map(c=>c.id)).toEqual([second.contribution.id,reply.contribution.id]);
  await reviseAccountWorkshopContribution(db,sessions[2],{workshopId:id,contributionId:second.contribution.id,body:"Only compare the first two plans."});
  const updated=ideaThreads((await read(0)).contributions);
  expect(updated).toHaveLength(2);
  expect(updated.find(t=>t.idea.first.id===second.contribution.id)?.responses[0].first.id).toBe(reply.contribution.id);
  expect(await readPublicRecord(db,id)).toBeNull();
 });
 it("links only revealed, current-cycle evidence and preserves links through revision",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  for(const handle of ["labfixture1","labfixture2"])await addAccountWorkshopMember(db,sessions[0],w.id,handle);
  const other=await createAccountWorkshop(db,sessions[0],{...frame,title:"Other workshop"});
  const otherView=await getAccountWorkshop(db,sessions[0],other.id);
  const otherEvidence=await submitAccountWorkshopContribution(db,sessions[0],{workshopId:other.id,roundId:otherView.round!.id,body:"Private evidence elsewhere",requestId:"other-evidence-turn"});
  let view=await getAccountWorkshop(db,sessions[1],w.id);
  const contribution=await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:view.round!.id,body:"First phase evidence",requestId:"evidence-turn-1"});
  const id=contribution.contribution.id;
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round!.id);
  view=await getAccountWorkshop(db,sessions[0],w.id);
  const act=(who:number,action:string,data:Record<string,unknown>)=>accountWorkshopPhaseAction(db,sessions[who],w.id,action,data);
  const proposal={roundId:view.round!.id,summary:"Proposed finding",dissent:"Uncertainty"};
  await expect(act(0,"propose",{...proposal,evidenceIds:[otherEvidence.contribution.id]})).rejects.toThrow("available contributions");
  await expect(act(0,"propose",{...proposal,evidenceIds:[id,id]})).rejects.toThrow("distinct evidence");
  expect((await getAccountWorkshop(db,sessions[0],w.id)).round?.kind).toBe("RESPONSE");
  await act(0,"propose",{...proposal,evidenceIds:[id]});
  const review=(await getAccountWorkshop(db,sessions[2],w.id)).reviews.find(r=>r.status==="PENDING")!;
  expect(review.evidenceIds).toEqual([id]);
  await accountWorkshopModerationAction(db,sessions[0],w.id,"moderation-report",{contributionId:id,rule:"SPAM"});
  const caseId=(await getAccountWorkshop(db,sessions[0],w.id)).contributions.find(c=>c.id===id)!.moderation[0].id;
  await accountWorkshopModerationAction(db,sessions[2],w.id,"moderation-review",{caseId,disposition:"RESTRICT",reason:"RULE_APPLIES"});
  await act(0,"finish-demo",{reviewId:review.id});
  await expect(act(1,"approve",{reviewId:review.id})).rejects.toThrow("restricted references");
  await expect(act(0,"revise",{reviewId:review.id,summary:"Updated",dissent:"Missing evidence"})).rejects.toThrow("restricted references");
  await act(0,"revise",{reviewId:review.id,summary:"Updated",dissent:"Missing evidence",evidenceIds:[]});
  const revised=(await getAccountWorkshop(db,sessions[0],w.id)).reviews.find(r=>r.id===review.id)!;
  expect(revised.evidenceIds).toEqual([]);
  expect(revised.revisions[0].evidenceIds).toEqual([id]);
  expect(revised.windowShortened).toBe(false);
  await act(0,"finish-demo",{reviewId:review.id});await act(1,"approve",{reviewId:review.id});
  await act(0,"reopen",{phase:PHASES[0],reason:"New evidence available"});
  view=await getAccountWorkshop(db,sessions[0],w.id);
  const newContribution=await submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId:view.round!.id,body:"New cycle evidence",requestId:"evidence-turn-2"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round!.id);
  view=await getAccountWorkshop(db,sessions[0],w.id);
  await expect(act(0,"propose",{roundId:view.round!.id,summary:"New finding",dissent:"Uncertain",evidenceIds:[id]})).rejects.toThrow("available contributions");
  await act(0,"propose",{roundId:view.round!.id,summary:"New finding",dissent:"Uncertain",evidenceIds:[newContribution.contribution.id]});
  expect((await getAccountWorkshop(db,sessions[0],w.id)).reviews.find(r=>r.status==="PENDING")?.evidenceIds).toEqual([newContribution.contribution.id]);
 });
 it("requires independent moderation and a separate reviewer for an appeal",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  for(const handle of ["labfixture1","labfixture2","labfixture3"])await addAccountWorkshopMember(db,sessions[0],w.id,handle);
  let view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:view.round.id,body:"Fictional report target",requestId:"reported-turn"});
  view=await getAccountWorkshop(db,sessions[1],w.id);const id=view.contributions[0].id;
  const action=(who:number,name:string,input:Record<string,unknown>)=>accountWorkshopModerationAction(db,sessions[who],w.id,name,input);
  await expect(action(0,"moderation-report",{contributionId:id,rule:"SPAM"})).rejects.toThrow("before reveal");
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round!.id);
  await expect(action(1,"moderation-report",{contributionId:id,rule:"SPAM"})).rejects.toThrow("own contribution");
  expect(await action(0,"moderation-report",{contributionId:id,rule:"SPAM"})).toEqual({replayed:false});
  expect(await action(0,"moderation-report",{contributionId:id,rule:"SPAM"})).toEqual({replayed:true});
  view=await getAccountWorkshop(db,sessions[0],w.id);const caseId=view.contributions[0].moderation[0].id;
  for(const who of [0,1])await expect(action(who,"moderation-review",{caseId,disposition:"RESTRICT",reason:"RULE_APPLIES"})).rejects.toThrow("independent participant");
  await expect(action(2,"moderation-review",{caseId,disposition:"RESTRICT",reason:"NOT_VIOLATION"})).rejects.toThrow("consistent with the review outcome");
  await action(2,"moderation-review",{caseId,disposition:"RESTRICT",reason:"RULE_APPLIES"});
  const ordinary=await getAccountWorkshop(db,sessions[3],w.id);expect(ordinary.contributions[0].canView).toBe(false);expect(ordinary.contributions[0].body).not.toContain("Fictional report target");
  expect((await getAccountWorkshop(db,sessions[1],w.id)).contributions[0].canView).toBe(true);
  if(!ordinary.round)throw Error("Missing response round");
  await expect(submitAccountWorkshopContribution(db,sessions[3],{workshopId:w.id,roundId:ordinary.round.id,replyToId:id,body:"A response",requestId:"restricted-reply"})).rejects.toThrow("restricted");
  await expect(action(0,"moderation-appeal",{caseId})).rejects.toThrow("affected participant");
  await action(1,"moderation-appeal",{caseId});
  for(const who of [0,1,2])await expect(action(who,"moderation-appeal-decision",{caseId,decision:"OVERTURNED",reason:"RULE_MISAPPLIED"})).rejects.toThrow("uninvolved participant");
  expect((await getAccountWorkshop(db,sessions[3],w.id)).contributions[0].canView).toBe(true);
  await action(3,"moderation-appeal-decision",{caseId,decision:"OVERTURNED",reason:"RULE_MISAPPLIED"});
  view=await getAccountWorkshop(db,sessions[3],w.id);expect(view.contributions[0].restricted).toBe(false);expect(view.contributions[0].body).toBe("Fictional report target");
 });
 it("leaves an appeal pending when the reviewer is revoked",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);for(const handle of ["labfixture1","labfixture2","labfixture3"])await addAccountWorkshopMember(db,sessions[0],w.id,handle);
  let view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:view.round.id,body:"Fictional target",requestId:"moderation-turn-two"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);view=await getAccountWorkshop(db,sessions[0],w.id);const id=view.contributions[0].id;
  const action=(who:number,name:string,input:Record<string,unknown>)=>accountWorkshopModerationAction(db,sessions[who],w.id,name,input);
  await action(0,"moderation-report",{contributionId:id,rule:"THREAT"});view=await getAccountWorkshop(db,sessions[0],w.id);const caseId=view.contributions[0].moderation[0].id;
  await action(2,"moderation-review",{caseId,disposition:"KEEP",reason:"INSUFFICIENT_EVIDENCE"});await action(0,"moderation-appeal",{caseId});await revokeLabMembership(db,sessions[3]);
  await expect(action(3,"moderation-appeal-decision",{caseId,decision:"OVERTURNED",reason:"RULE_MISAPPLIED"})).rejects.toThrow("active demo membership");
  expect((await getAccountWorkshop(db,sessions[0],w.id)).contributions[0].moderation[0].appealStatus).toBe("PENDING");
 });
 it("can overturn a keep-visible decision and restrict the contribution",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);for(const handle of ["labfixture1","labfixture2","labfixture3"])await addAccountWorkshopMember(db,sessions[0],w.id,handle);
  let view=await getAccountWorkshop(db,sessions[1],w.id);if(!view.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:view.round.id,body:"Fictional target",requestId:"moderation-turn-three"});
  await advanceAccountWorkshop(db,sessions[0],w.id,view.round.id);view=await getAccountWorkshop(db,sessions[0],w.id);const id=view.contributions[0].id;
  const action=(who:number,name:string,input:Record<string,unknown>)=>accountWorkshopModerationAction(db,sessions[who],w.id,name,input);
  await action(0,"moderation-report",{contributionId:id,rule:"SPAM"});view=await getAccountWorkshop(db,sessions[0],w.id);const caseId=view.contributions[0].moderation[0].id;
  await action(2,"moderation-review",{caseId,disposition:"KEEP",reason:"NOT_VIOLATION"});await action(0,"moderation-appeal",{caseId});
  await action(3,"moderation-appeal-decision",{caseId,decision:"OVERTURNED",reason:"NEW_INFORMATION"});
  view=await getAccountWorkshop(db,sessions[3],w.id);expect(view.contributions[0].restricted).toBe(true);expect(view.contributions[0].moderation[0].appealReason).toBe("NEW_INFORMATION");
 });
 it("is disabled in production",async()=>{
  vi.stubEnv("NODE_ENV","production");
  try {await expect(createAccountWorkshop(db,sessions[0],frame)).rejects.toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});


describe("scoped participation freshness",()=>{
 it("reports an unavailable workshop without a server failure",async()=>{
  await expect(accountWorkshopPollAction(db,sessions[0],"absent-workshop","poll-create",{})).rejects.toMatchObject({status:404});
  await expect(accountWorkshopPollAction(db,sessions[0],"","poll-create",{})).rejects.toMatchObject({status:400});
 });
 it("keeps random selection stable, prevents direct submission bypass, and permits idempotent retries",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],{...frame,participationChecks:true});
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const first=await getAccountWorkshop(db,sessions[0],w.id),roundId=first.round!.id;
  const peer=await getAccountWorkshop(db,sessions[1],w.id);
  const seed=Array.from({length:1000},(_,i)=>i.toString(16).padStart(64,"0")).find(s=>selectedRound(s,first.memberId,roundId)&&!selectedRound(s,peer.memberId,roundId))!;
  expect(seed).toBeTruthy();
  await db.passkeyLabWorkshop.update({where:{workshopId:w.id},data:{checkpointSeed:seed}});
  const input={workshopId:w.id,roundId,body:"An initial contribution",requestId:"checkpoint-turn-1"};
  for(let i=0;i<3;i++){
   expect((await getAccountWorkshop(db,sessions[0],w.id)).roundCheck).toEqual({provider:"PUZZLE",verifiedUntil:null});
   await expect(submitAccountWorkshopContribution(db,sessions[0],input)).rejects.toThrow("fresh participation check");
  }
  expect(await db.turnUse.count()).toBe(0);
  const scope={kind:"ROUND",scopeId:roundId},check=(a:string,b:Record<string,unknown>={})=>accountWorkshopCheckpointAction(db,sessions[0],w.id,a,{...scope,...b});
  const start=await check("checkpoint-start") as {nonce:string;prompt:string};
  await useRoundAccessWindow(db,sessions[0],w.id,roundId);
  await expect(submitAccountWorkshopContribution(db,sessions[0],input)).rejects.toThrow("fresh participation check");
  expect((await check("checkpoint-start") as {nonce:string}).nonce).toBe(start.nonce);
  const numbers=start.prompt.match(/\d+/g)!.map(Number);
  await expect(check("checkpoint-verify",{nonce:start.nonce,response:"99"})).rejects.toThrow("does not match");
  expect(await db.turnUse.count()).toBe(0);
  await expect(check("checkpoint-verify",{nonce:"0".repeat(32),response:String(numbers[0]+numbers[1])})).rejects.toThrow("does not belong");
  await check("checkpoint-verify",{nonce:start.nonce,response:String(numbers[0]+numbers[1])});
  await submitAccountWorkshopContribution(db,sessions[0],input);
  await db.labParticipationCheckpoint.updateMany({data:{verifiedUntil:new Date(Date.now()-1),expiresAt:new Date(Date.now()-1)}});
  expect((await submitAccountWorkshopContribution(db,sessions[0],input)).replayed).toBe(true);
  await expect(submitAccountWorkshopContribution(db,sessions[0],{...input,requestId:"checkpoint-turn-2"})).rejects.toThrow("already used");
  expect((await getAccountWorkshop(db,sessions[1],w.id)).roundCheck).toBeNull();
  await submitAccountWorkshopContribution(db,sessions[1],{...input,requestId:"peer-turn"});
  expect(await db.turnUse.count()).toBe(2);
 });
 it("binds fresh passkey checks to the current session and vote without spending the vote",async()=>{
  const {assertion,...credential}=presenceFixture();
  await db.passkeyLabAccount.update({where:{id:accounts[0]},data:credential});
  const other="z".repeat(43);
  await db.passkeyLabSession.create({data:{id:tokenHash(other),accountId:accounts[0],expiresAt:new Date(Date.now()+60000)}});
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const poll=await accountWorkshopPollAction(db,sessions[0],w.id,"poll-create",{question:"Use the new plan?",options:["Yes","No"],passkeyPresence:true}) as {id:string};
  const scope={kind:"POLL",scopeId:poll.id};
  const vote=(session:string)=>accountWorkshopPollAction(db,session,w.id,"poll-vote",{pollId:poll.id,choice:0,requestId:"passkey-vote"});
  const start=(session:string)=>accountWorkshopCheckpointAction(db,session,w.id,"checkpoint-start",scope) as Promise<{nonce:string;options:{challenge:string};expiresAt:string}>;
  const verify=(session:string,nonce:string,response:unknown)=>accountWorkshopCheckpointAction(db,session,w.id,"checkpoint-verify",{...scope,nonce,response});
  await expect(vote(sessions[0])).rejects.toThrow("fresh participation");
  const failed=await start(sessions[0]);
  expect(failed).toMatchObject({provider:"PASSKEY",prompt:null,options:{challenge:failed.nonce,userVerification:"required"}});
  expect(JSON.stringify(failed)).not.toContain(tokenHash(sessions[0]));
  await expect(verify(sessions[0],failed.nonce,assertion(failed.nonce,{flags:1}))).rejects.toThrow("Could not verify");
  await expect(verify(sessions[0],failed.nonce,assertion(failed.nonce))).rejects.toThrow("does not belong");
  const c=await start(sessions[0]);
  expect(c.nonce).not.toBe(failed.nonce);
  const signed=assertion(c.nonce);
  await expect(verify(other,c.nonce,signed)).rejects.toThrow("does not belong");
  await expect(verify(sessions[1],c.nonce,signed)).rejects.toThrow("does not belong");
  const results=await Promise.allSettled([verify(sessions[0],c.nonce,signed),verify(sessions[0],c.nonce,signed)]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const row=await db.labParticipationCheckpoint.findUniqueOrThrow({where:{nonce:c.nonce}});
  expect(row.verifiedUntil!.getTime()).toBeLessThanOrEqual(Date.parse(c.expiresAt));
  expect((await db.passkeyLabAccount.findUniqueOrThrow({where:{id:accounts[0]}})).counter).toBe(1n);
  expect(await db.labPollVoter.count({where:{pollId:poll.id,votedAt:{not:null}}})).toBe(0);
  expect((await getAccountWorkshop(db,other,w.id)).polls[0].checkpoint?.verifiedUntil).toBeNull();
  await expect(vote(other)).rejects.toThrow("fresh participation");
  await expect(vote(sessions[0])).resolves.toEqual({replayed:false});
  await expect(vote(sessions[0])).resolves.toEqual({replayed:true});
  expect(await db.labParticipationCheckpoint.findUnique({where:{nonce:c.nonce}})).toBeNull();
  const pending=await start(sessions[1]);
  await db.passkeyLabSession.delete({where:{id:tokenHash(sessions[1])}});
  expect(await db.labParticipationCheckpoint.findUnique({where:{nonce:pending.nonce}})).toBeNull();
  expect(await db.labPollVoter.count({where:{pollId:poll.id,votedAt:{not:null}}})).toBe(1);
 });
 it("preserves a frozen passkey round and rejects expired challenges without spending a turn",async()=>{
  const {assertion,...credential}=presenceFixture();
  await db.passkeyLabAccount.update({where:{id:accounts[0]},data:credential});
  vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","PASSKEY");
  try{
   const w=await createAccountWorkshop(db,sessions[0],{...frame,participationChecks:true});
   vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","PUZZLE");
   const view=await getAccountWorkshop(db,sessions[0],w.id),roundId=view.round!.id;
   let n=0;
   while(!selectedRound(n.toString(16).padStart(64,"0"),view.memberId,roundId))n++;
   await db.passkeyLabWorkshop.update({where:{workshopId:w.id},data:{checkpointSeed:n.toString(16).padStart(64,"0")}});
   const scope={kind:"ROUND",scopeId:roundId};
   const start=()=>accountWorkshopCheckpointAction(db,sessions[0],w.id,"checkpoint-start",scope) as Promise<{nonce:string;provider:string}>;
   const verify=(nonce:string)=>accountWorkshopCheckpointAction(db,sessions[0],w.id,"checkpoint-verify",{...scope,nonce,response:assertion(nonce)});
   const c=await start();
   expect(c.provider).toBe("PASSKEY");
   await db.labParticipationCheckpoint.update({where:{nonce:c.nonce},data:{expiresAt:new Date(0)}});
   await expect(verify(c.nonce)).rejects.toThrow("expired");
   const action=()=>submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId,body:"Testable proposal",requestId:"presence-turn"});
   await expect(action()).rejects.toThrow("fresh participation");
   const fresh=await start();
   await verify(fresh.nonce);
   await expect(submitAccountWorkshopContribution(db,sessions[0],{workshopId:w.id,roundId,body:"Premature reply",requestId:"presence-fail",replyToId:"missing"})).rejects.toThrow("Responses open");
   expect((await getAccountWorkshop(db,sessions[0],w.id)).roundCheck?.verifiedUntil).toBeTruthy();
   await action();
   expect(await db.labParticipationCheckpoint.findUnique({where:{nonce:fresh.nonce}})).toBeNull();
   expect((await getAccountWorkshop(db,sessions[0],w.id)).used).toBe(true);
  }finally{vi.unstubAllEnvs()}
 });
 it("requires a new per-voter check for major polls and rejects expired, foreign and revoked checks",async()=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  const poll=await accountWorkshopPollAction(db,sessions[0],w.id,"poll-create",{question:"Major change?",options:["Yes","No"],major:true}) as {id:string};
  const vote={pollId:poll.id,choice:0,requestId:"major-vote-1"};
  const scope={kind:"POLL",scopeId:poll.id};
  const start=(session:string)=>accountWorkshopCheckpointAction(db,session,w.id,"checkpoint-start",scope) as Promise<{nonce:string;prompt:string}>;
  const verify=(session:string,c:{nonce:string;prompt:string})=>accountWorkshopCheckpointAction(db,session,w.id,"checkpoint-verify",{...scope,nonce:c.nonce,response:String(c.prompt.match(/\d+/g)!.map(Number).reduce((a,b)=>a+b,0))});
  expect((await getAccountWorkshop(db,sessions[0],w.id)).polls[0]).toMatchObject({major:true,checkpoint:{provider:"PUZZLE",verifiedUntil:null}});
  await expect(accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",vote)).rejects.toThrow("fresh participation check");
  await expect(start(sessions[2])).rejects.toThrow("Join this workshop");
  const a=await start(sessions[0]);await start(sessions[1]);
  await expect(verify(sessions[1],a)).rejects.toThrow("does not belong");
  await db.labParticipationCheckpoint.updateMany({where:{nonce:a.nonce},data:{expiresAt:new Date(Date.now()-1)}});
  await expect(verify(sessions[0],a)).rejects.toThrow("expired");
  const renewed=await start(sessions[0]);expect(renewed.nonce).not.toBe(a.nonce);
  await verify(sessions[0],renewed);
  await db.labParticipationCheckpoint.updateMany({where:{nonce:renewed.nonce},data:{expiresAt:new Date(Date.now()-1),verifiedUntil:new Date(Date.now()-1)}});
  await expect(accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",vote)).rejects.toThrow("fresh participation check");
  const fresh=await start(sessions[0]);await verify(sessions[0],fresh);
  const results=await Promise.all([accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",vote),accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",vote)]);
  expect(results).toContainEqual({replayed:true});expect(results).toContainEqual({replayed:false});
  await expect(accountWorkshopPollAction(db,sessions[1],w.id,"poll-vote",{...vote,requestId:"major-vote-peer"})).rejects.toThrow("fresh participation check");
  const ben=await start(sessions[1]);await verify(sessions[1],ben);await revokeLabMembership(db,sessions[1]);
  await expect(accountWorkshopPollAction(db,sessions[1],w.id,"poll-vote",{...vote,requestId:"major-vote-peer"})).rejects.toThrow("active demo membership");
  expect(await db.labPollVoter.count({where:{pollId:poll.id,votedAt:{not:null}}})).toBe(1);
  await accountWorkshopPollAction(db,sessions[0],w.id,"poll-close",{pollId:poll.id});
  const p2=await accountWorkshopPollAction(db,sessions[0],w.id,"poll-create",{question:"Second major change?",options:["Yes","No"],major:true}) as {id:string};
  await expect(accountWorkshopPollAction(db,sessions[0],w.id,"poll-vote",{pollId:p2.id,choice:0,requestId:"second-major"})).rejects.toThrow("fresh participation check");
  await expect(accountWorkshopCheckpointAction(db,sessions[0],w.id,"checkpoint-verify",{kind:"POLL",scopeId:p2.id,nonce:fresh.nonce,response:"20"})).rejects.toThrow("does not belong");
 });
});

describe("time to recover from a major poll check problem",()=>{
 async function setup(major=true){
  const w=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture1");
  await addAccountWorkshopMember(db,sessions[0],w.id,"labfixture2");
  const act=(i:number,action:string,extra:Record<string,unknown>)=>accountWorkshopPollAction(db,sessions[i],w.id,action,extra);
  const {id}=await act(0,"poll-create",{major,question:"More time?",options:["Yes","No"]}) as {id:string};
  const view=async(i:number)=>(await getAccountWorkshop(db,sessions[i],w.id)).polls[0];
  const run=(i:number,action:string)=>act(i,action,{pollId:id});
  return {w,id,act,run,view};
 }
 it("groups repeated requests and keeps both the requester and ballot out of the facilitator reminder",async()=>{
  const {run,view,w,id}=await setup();
  await expect(run(3,"poll-request-time")).rejects.toThrow("Join this workshop");
  await expect(run(1,"poll-extend")).rejects.toThrow("facilitator");
  const participantBefore=await view(2);
  const before=await db.labPoll.findUniqueOrThrow({where:{id}});
  await Promise.all([run(1,"poll-request-time"),run(1,"poll-request-time"),run(2,"poll-request-time")]);
  expect(await db.labPoll.findUniqueOrThrow({where:{id}})).toEqual({...before,extensionRequested:true});
  await expect(run(0,"poll-close")).rejects.toThrow("time request protects voting");
  expect(await view(2)).toEqual(participantBefore);
  expect(await view(0)).toMatchObject({timeRequested:true,results:null});
  expect((await listAccountWorkshops(db,sessions[0]))[0].reminders).toContainEqual({
   kind:"poll-extension",target:"poll-"+id,label:"Review a request for extra voting time",dueAt:before.closesAt.toISOString()
  });
  await revokeLabMembership(db,sessions[1]);
  await expect(run(1,"poll-request-time")).rejects.toThrow("active demo membership");
  expect(await db.labPollVoter.count({where:{pollId:id,votedAt:{not:null}}})).toBe(0);
  expect(await db.labParticipationCheckpoint.count({where:{workshopId:w.id}})).toBe(0);
 });
 it("adds one shared day without changing checks, ballots, electorate or exposing results",async()=>{
  const {run,view,w,id,act}=await setup();
  const old=await view(1);
  const scope={kind:"POLL",scopeId:id};
  const challenge=await accountWorkshopCheckpointAction(db,sessions[0],w.id,"checkpoint-start",scope) as {nonce:string;prompt:string};
  const response=String(challenge.prompt.match(/\d+/g)!.map(Number).reduce((a,b)=>a+b,0));
  await accountWorkshopCheckpointAction(db,sessions[0],w.id,"checkpoint-verify",{...scope,nonce:challenge.nonce,response});
  const vote={pollId:id,choice:1,requestId:"vote-before-extension"};
  await act(0,"poll-vote",vote);
  await expect(run(0,"poll-request-time")).rejects.toThrow("unused vote");
  await run(1,"poll-request-time");
  expect((await listAccountWorkshops(db,sessions[0]))[0].reminders.map(r=>r.kind)).toContain("poll-extension");
  const before=await db.labPollVoter.findMany({where:{pollId:id},orderBy:{memberId:"asc"}});
  const attempts=await Promise.allSettled([run(0,"poll-extend"),run(0,"poll-extend")]);
  expect(attempts.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(await db.labPollVoter.findMany({where:{pollId:id},orderBy:{memberId:"asc"}})).toEqual(before);
  const closesAt=new Date(Date.parse(old.closesAt)+86400000).toISOString();
  for(const i of [0,1,2])expect(await view(i)).toMatchObject({extension:{from:old.closesAt},closesAt,timeRequested:false,voted:i===0,results:null});
  expect((await listAccountWorkshops(db,sessions[0]))[0].reminders.map(r=>r.kind)).not.toContain("poll-extension");
  expect((await listAccountWorkshops(db,sessions[1]))[0].reminders).toContainEqual(expect.objectContaining({kind:"poll",target:"poll-"+id,dueAt:closesAt}));
  await expect(run(0,"poll-close")).rejects.toThrow("must remain open");
  await expect(run(1,"poll-request-time")).rejects.toThrow("already been extended");
  await expect(act(1,"poll-vote",vote)).rejects.toThrow("fresh participation check");
  await expect(act(0,"poll-vote",{...vote,choice:0})).rejects.toThrow("already voted");
 });
 it("never extends an ordinary poll or reopens disclosed results",async()=>{
  const ordinary=await setup(false);
  await expect(ordinary.run(0,"poll-extend")).rejects.toThrow("only for major");
  await expect(ordinary.run(1,"poll-request-time")).rejects.toThrow("only for major");
  for(const early of [false,true]){
   const {run,view,id}=await setup();
   if(early)await run(0,"poll-close");
   else await db.labPoll.update({where:{id},data:{closesAt:new Date(Date.now()-1000)}});
   const closed=await view(1);
   expect(closed.results).not.toBeNull();
   await expect(run(0,"poll-extend")).rejects.toThrow("closed");
   await expect(run(1,"poll-request-time")).rejects.toThrow("closed");
   expect(await view(1)).toEqual(closed);
  }
 });
});

describe("private moderation reminders",()=>{
 it.each(["RESTRICT","KEEP"])("routes %s decisions and appeals after a spent turn without exposing evidence",async disposition=>{
  const w=await createAccountWorkshop(db,sessions[0],frame);
  for(const handle of ["labfixture1","labfixture2","labfixture3"])await addAccountWorkshopMember(db,sessions[0],w.id,handle);
  const initial=(await getAccountWorkshop(db,sessions[1],w.id)).round!;
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId:w.id,roundId:initial.id,body:"Private review material",requestId:"review-fixture"});
  await advanceAccountWorkshop(db,sessions[0],w.id,initial.id);
  const view=await getAccountWorkshop(db,sessions[0],w.id);
  const affected=disposition==="RESTRICT"?1:0;
  await passAccountWorkshopRound(db,sessions[affected],{workshopId:w.id,roundId:view.round!.id,requestId:"passed-before-appeal"});
  const run=(i:number,action:string,data:Record<string,unknown>)=>accountWorkshopModerationAction(db,sessions[i],w.id,action,data);
  async function tasks(i:number){
   const entry=(await listAccountWorkshops(db,sessions[i]))[0];
   if(i===affected)expect(entry.turn).toBe("used");
   expect(JSON.stringify(entry)).not.toMatch(/Private review material|labfixture|PRIVATE_INFO/);
   return entry.reminders.filter(r=>r.target).map(r=>[r.kind,r.target]);
  }
  await run(0,"moderation-report",{contributionId:view.contributions[0].id,rule:"PRIVATE_INFO"});
  const caseId=(await getAccountWorkshop(db,sessions[0],w.id)).contributions[0].moderation[0].id;
  const target="moderation-"+caseId;
  expect(await tasks(0)).toEqual([]);
  expect(await tasks(1)).toEqual([]);
  expect(await tasks(2)).toEqual([["report-review",target]]);
  await run(2,"moderation-review",{caseId,disposition,reason:disposition==="KEEP"?"NOT_VIOLATION":"RULE_APPLIES"});
  for(const i of [0,1,2,3])expect(await tasks(i)).toEqual(i===affected?[["appeal",target]]:[]);
  await run(affected,"moderation-appeal",{caseId});
  for(const i of [0,1,2,3])expect(await tasks(i)).toEqual(i===3?[["appeal-review",target]]:[]);
  await run(3,"moderation-appeal-decision",{caseId,decision:"UPHELD",reason:"RULE_CONFIRMED"});
  for(const i of [0,1,2,3])expect(await tasks(i)).toEqual([]);
 });
});

describe("common access windows for account workshop rounds",()=>{
 async function setup(){
  const {id}=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],id,"labfixture1");
  const view=(who=0)=>getAccountWorkshop(db,sessions[who],id);
  const first=(await view()).round!;
  const extend=(who:number,roundId=first.id)=>useRoundAccessWindow(db,sessions[who],id,roundId);
  const pass=(who:number,roundId=first.id)=>passAccountWorkshopRound(db,sessions[who],{workshopId:id,roundId,requestId:"pass-"+roundId});
  const contribute=()=>submitAccountWorkshopContribution(db,sessions[0],{workshopId:id,roundId:first.id,body:"Private fictional claim",requestId:"private-turn"});
  const advance=()=>advanceAccountWorkshop(db,sessions[0],id,first.id);
  return {id,first,extend,pass,contribute,advance,view};
 }
 it("adds a single day under concurrent requests and preserves the hidden contribution until all turns are used",async()=>{
  const {id,first,view,extend,pass,contribute,advance}=await setup();
  const results=await Promise.all([extend(1),extend(0),extend(1)]);
  expect(results.filter(r=>!r.replayed)).toHaveLength(1);
  const expected=new Date(Date.parse(first.closesAt)+86400000).toISOString();
  for(const result of results)expect(result.closesAt.toISOString()).toBe(expected);
  expect(await db.turnUse.count()).toBe(0);
  expect((await view(1)).round).toMatchObject({accessWindow:{previousDeadline:first.closesAt},closesAt:expected});
  await contribute();
  await expect(extend(0)).rejects.toMatchObject({status:403});
  expect((await view()).round?.waitingForTurns).toBe(true);
  await expect(advance()).rejects.toThrow("extended deadline");
  expect((await view(1)).contributions).toEqual([]);
  const reminders=(await listAccountWorkshops(db,sessions[1]))[0].reminders;
  expect(reminders).toContainEqual(expect.objectContaining({kind:"turn",dueAt:expected,target:"time-"+first.id}));
  expect(JSON.stringify(reminders)).not.toContain("Private fictional claim");
  await pass(1);
  expect((await view()).round?.waitingForTurns).toBe(false);
  await advance();
  expect((await view(1)).contributions[0].body).toBe("Private fictional claim");
  await expect(extend(1)).rejects.toThrow("no longer open");
 });
 it("refuses outsiders, revoked accounts, foreign rounds and expired rounds",async()=>{
  const {id,first,extend}=await setup();
  await expect(extend(2)).rejects.toMatchObject({status:403});
  const other=await createAccountWorkshop(db,sessions[0],frame);
  await expect(useRoundAccessWindow(db,sessions[0],other.id,first.id)).rejects.toMatchObject({status:409});
  await revokeLabMembership(db,sessions[1]);
  await expect(extend(1)).rejects.toMatchObject({status:403});
  await db.round.update({where:{id:first.id},data:{closesAt:new Date(0)}});
  await expect(extend(0)).rejects.toThrow("deadline passed");
  await extendAccountWorkshopRound(db,sessions[0],id,first.id,"Scheduled maintenance");
  await expect(extend(0)).rejects.toThrow("facilitator has already extended");
  expect((await db.round.findUniqueOrThrow({where:{id:first.id}})).accessExtendedAt).toBeNull();
 });
 it("protects responses and prevents reopening another phase to bypass the shared deadline",async()=>{
  const {id,first,extend,pass,contribute,advance,view}=await setup();
  await contribute();await advance();
  const response=(await view()).round!;
  const phase=(action:string,data:Record<string,unknown>)=>accountWorkshopPhaseAction(db,sessions[0],id,action,data);
  const propose=()=>phase("propose",{roundId:response.id,summary:"A result",dissent:"Still disputed"});
  await extend(1,response.id);
  await expect(propose()).rejects.toThrow("extended deadline");
  await pass(1,response.id);await pass(0,response.id);
  await propose();
  const reviewId=(await view()).reviews[0].id;
  await phase("finish-demo",{reviewId});
  await accountWorkshopPhaseAction(db,sessions[1],id,"approve",{reviewId});
  const next=(await view()).round!;
  await extend(1,next.id);
  const reopen=()=>phase("reopen",{phase:first.phase,reason:"New material"});
  await expect(reopen()).rejects.toThrow("extended deadline");
  await pass(0,next.id);
  await revokeLabMembership(db,sessions[1]);
  await reopen();
  expect((await view()).round?.phase).toBe(first.phase);
 });
 it("allows transition after expiry even if a participant never returned",async()=>{
  const {first,extend,contribute,advance,view}=await setup();
  await contribute();await extend(1);
  await db.round.update({where:{id:first.id},data:{accessExtendedAt:new Date(0),accessOriginalDeadline:new Date(1000),closesAt:new Date(86401000)}});
  await advance();
  expect((await view()).round?.kind).toBe("RESPONSE");
 });
 it("serializes reveal against a time request so both cannot succeed",async()=>{
  const {extend,contribute,advance,view}=await setup();
  await contribute();
  const [time,reveal]=await Promise.allSettled([extend(1),advance()]);
  expect([time,reveal].filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const peer=await view(1);
  if(time.status==="fulfilled"){
   expect(peer.round?.kind).toBe("PRIMARY");
   expect(peer.contributions).toEqual([]);
  }else expect(peer.round?.kind).toBe("RESPONSE");
 });
});

describe("useful contributions in private workshops",()=>{
 const board=(i:number)=>contributionBoard(db,sessions[i]);
 async function setup(){
  const {id:workshopId}=await createAccountWorkshop(db,sessions[0],frame);
  for(const i of [1,2])await addAccountWorkshopMember(db,sessions[0],workshopId,"labfixture"+i);
  const roundId=(await getAccountWorkshop(db,sessions[0],workshopId)).round!.id;
  await submitAccountWorkshopContribution(db,sessions[1],{workshopId,roundId,claimType:"COUNTERARGUMENT",
    sourceRole:"DISPUTES",sourceUrl:"https://example.org/challenge",body:"Never display this early.",requestId:"fixture-objection"});
  const contributionId=(await getAccountWorkshop(db,sessions[1],workshopId)).contributions[0].id;
  const mark=(i:number,override:Record<string,unknown>={})=>acknowledge(db,sessions[i],{
    workshopId,contributionId,handle:"labfixture"+i,kind:"source",marked:true,correctionCount:0,...override});
  const reveal=()=>advanceAccountWorkshop(db,sessions[0],workshopId,roundId);
  return {workshopId,roundId,contributionId,mark,reveal};
 }
 it("never promotes private edits, initial contributions, blocked authors or restricted evidence",async()=>{
  const {workshopId,contributionId,mark,reveal}=await setup();
  expect(await contributionBoard(db,null)).toBeNull();
  for(const i of [0,1,2,3])expect((await board(i))?.items).toEqual([]);
  await expect(mark(0)).rejects.toMatchObject({status:403});
  await reviseAccountWorkshopContribution(db,sessions[1],{workshopId,contributionId,body:"A public tap could be inaccessible."});
  await reveal();
  const shown=await board(0);
  expect(shown?.items).toMatchObject([{body:"A public tap could be inaccessible.",feedback:[{kind:"source",marked:false},{kind:"objection",marked:false}]}]);
  expect(JSON.stringify(shown)).not.toContain("Never display");
  expect((await board(3))?.items).toEqual([]);
  await expect(mark(3)).rejects.toMatchObject({status:403});
  await expect(mark(1)).rejects.toMatchObject({status:403});
  await expect(mark(2,{handle:"labfixture0"})).rejects.toMatchObject({status:409});
  const other=await createAccountWorkshop(db,sessions[0],frame);
  await expect(mark(0,{workshopId:other.id})).rejects.toMatchObject({status:403});
  const [reader,author]=await Promise.all([0,1].map(i=>db.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[i]}})));
  await db.labMemberBlock.create({data:{blockerId:author.id,blockedId:reader.id}});
  expect((await board(0))?.items).toEqual([]);
  await expect(mark(0)).rejects.toMatchObject({status:403});
  await db.labModerationCase.create({data:{contributionId,workshopId,authorId:author.memberId!,reporterId:reader.memberId!,
    status:"RESOLVED",disposition:"RESTRICT",rule:"SPAM"}});
  for(const i of [1,2])expect((await board(i))?.items).toEqual([]);
  await expect(mark(2)).rejects.toMatchObject({status:403});
 });
 it("shows help only to the reader and author, scoped to the corrected version and current access",async()=>{
  const {workshopId,contributionId,mark,reveal}=await setup();
  await reveal();
  const feedback=async(i:number)=>(await board(i))!.items[0].feedback.map(m=>m.marked);
  await mark(0,{kind:"objection"});
  expect(await feedback(0)).toEqual([false,true]);
  expect(await feedback(1)).toEqual([false,true]);
  expect(await feedback(2)).toEqual([false,false]);
  expect(JSON.stringify(await board(1))).not.toContain("labfixture0");
  await mark(0,{kind:"objection",marked:false});
  expect(await feedback(1)).toEqual([false,false]);
  await mark(0);
  await reviseAccountWorkshopContribution(db,sessions[1],{workshopId,contributionId,body:"Correction to the access estimate."});
  expect(await feedback(1)).toEqual([false,false]);
  await expect(mark(0)).rejects.toMatchObject({status:409});
  await mark(0,{correctionCount:1});
  expect(await feedback(1)).toEqual([true,false]);
  await revokeLabMembership(db,sessions[0]);
  expect(await board(0)).toBeNull();
  expect(await feedback(1)).toEqual([false,false]);
  await expect(mark(0,{correctionCount:1})).rejects.toThrow();
  await db.passkeyLabSession.update({where:{id:tokenHash(sessions[2])},data:{expiresAt:new Date(0)}});
  expect(await board(2)).toBeNull();
  await expect(mark(2)).rejects.toMatchObject({status:401});
  await db.passkeyLabMembership.delete({where:{accountId:accounts[2]}});
  expect(await board(2)).toBeNull();
 });
 it("keeps 1,000 repeated acknowledgements out of order, turns, polls and findings",async()=>{
  const {workshopId,roundId,mark,reveal}=await setup();
  await submitAccountWorkshopContribution(db,sessions[2],{workshopId,roundId,claimType:"ASSUMPTION",body:"All residents have a bus route.",requestId:"fixture-assumption"});
  await reveal();
  await accountWorkshopPollAction(db,sessions[0],workshopId,"poll-create",{question:"Private poll marker?",options:["Choice marker","Other"]});
  const pollId=(await db.labPoll.findFirstOrThrow({where:{workshopId}})).id;
  await accountWorkshopPollAction(db,sessions[1],workshopId,"poll-vote",{pollId,choice:0,requestId:"vote-marker-1000"});
  await db.finding.create({data:{workshopId,version:1,summary:"Fictional finding",dissent:"A competing explanation",nextStep:"Test access"}});
  const snapshot=async()=>({
    placement:(await board(0))!.items.map(i=>i.id),
    turns:await db.turnUse.findMany({where:{roundId},orderBy:{id:"asc"}}),
    ballots:await db.labPollVoter.findMany({where:{pollId},orderBy:{memberId:"asc"}}),
    findings:await db.finding.findMany({where:{workshopId}}),
    available:(await getAccountWorkshop(db,sessions[0],workshopId)).used
  });
  const before=await snapshot();
  expect(before.placement).toHaveLength(2);
  await expect(mark(0,{contributionId:(await board(0))!.items.find(i=>i.path==="assumption")!.id})).rejects.toMatchObject({status:403});
  // Exercise storage and locking below the independent HTTP request ceiling.
  for(let batch=0;batch<250;batch++)await Promise.all([mark(0),mark(0),mark(0),mark(0)]);
  expect(await db.labAcknowledgement.count()).toBe(1);
  expect(await snapshot()).toEqual(before);
  const data=JSON.stringify(await board(0));
  for(const marker of ["Choice marker","Private poll marker","vote-marker-1000","A competing explanation"])expect(data).not.toContain(marker);
 },60000);
 it("separates the HTTP acknowledgement budget from workshop actions",async()=>{
  await db.labRequestBudget.deleteMany();
  for(let n=0;n<30;n++)await enforceLabBudgets(db,sessions[0],"acknowledge");
  await expect(enforceLabBudgets(db,sessions[0],"acknowledge")).rejects.toMatchObject({status:429});
  await expect(enforceLabBudgets(db,sessions[0],"workshop")).resolves.toBeUndefined();
  await expect(enforceLabBudgets(db,sessions[1],"acknowledge")).resolves.toBeUndefined();
 });
});

describe("institution projects",()=>{
 const plan={kind:"PLAN",institution:"Water committee",authority:"Demo charter",ruleChange:"Allow refill sites",
  evidence:"Fictional route audit",experiment:"Try two sites",safeguards:"Keep existing service",metric:"Homes reached",
  target:"90",direction:"MIN",reviewOn:"2028-02-29"};
 const finding={summary:"Routes matter",dissent:"Hills were excluded",nextStep:"Measure walking time"};
 async function setup(){
  const {id}=await createAccountWorkshop(db,sessions[0],frame);
  await addAccountWorkshopMember(db,sessions[0],id,"labfixture1");
  const read=async(i=0)=>(await projectWorkspace(db,sessions[i],id))?.current;
  const act=async(i:number,action:string,input:Record<string,unknown>={})=>{
   const state=await read();
   return projectAction(db,sessions[i],{workshopId:id,action,handle:"labfixture"+i,draftId:state?.draft?.id??null,
    sourceVersion:state?.source.version??1,baseVersion:state?.last?.version??0,...input});
  };
  await expect(act(0,"prepare",plan)).rejects.toThrow("unavailable");
  await db.finding.create({data:{workshopId:id,version:1,...finding}});
  async function release(){
   await act(0,"approve");await act(1,"approve");await act(0,"publish");
  }
  return {act,read,id,release};
 }
 it("keeps previews private, requires unanimous opt-in again on replacement, and rejects stale or switched actions",async()=>{
  const {id,act,read}=await setup();
  expect(await projectWorkspace(db,undefined,id)).toBeNull();
  expect(await read(2)).toBeNull();
  await expect(act(2,"prepare",plan)).rejects.toThrow("unavailable");
  await expect(act(1,"prepare",plan)).rejects.toThrow();
  await expect(act(0,"prepare",{...plan,handle:"labfixture1"})).rejects.toThrow("Account changed");
  for(const invalid of [{reviewOn:"2027-02-29"},{target:"NaN"},{direction:"maybe"},{evidence:" "},{metric:"x".repeat(601)}])
   await expect(act(0,"prepare",{...plan,...invalid})).rejects.toThrow();
  const writes=await Promise.allSettled([0,1].map(()=>act(0,"prepare",{...plan,draftId:null})));
  expect(writes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  const draftId=(await read())!.draft!.id;
  await act(0,"approve");await act(1,"decline");
  await expect(act(0,"publish")).rejects.toThrow("Every member");
  await act(1,"approve");
  await act(0,"prepare",{...plan,evidence:"PRIVATE_PREVIEW"});
  expect((await read(1))?.draft).toMatchObject({approved:false,mine:"PENDING"});
  await expect(act(1,"approve",{draftId})).rejects.toThrow("changed");
  await expect(act(0,"publish")).rejects.toThrow("Every member");
  expect((await publishedProjects(db)).list).toEqual([]);
  expect((await publishedProjects(db,id)).history).toEqual([]);
  await act(0,"discard");
  expect((await read())!.draft).toBeNull();
  await db.passkeyLabMembership.delete({where:{accountId:accounts[1]}});
  expect(await projectWorkspace(db,sessions[1],id)).toBeNull();
  await expect(act(1,"approve")).rejects.toThrow();
  await db.passkeyLabSession.update({where:{id:tokenHash(sessions[0])},data:{expiresAt:new Date(0)}});
  expect(await projectWorkspace(db,sessions[0],id)).toBeNull();
  await expect(act(0,"prepare",plan)).rejects.toThrow("expired");
 });
 it("compares against the approved baseline, preserves a failed result and links reviewed corrections",async()=>{
  const {id,act,read,release}=await setup();
  const original=await readPublicRecord(db,id);
  await act(0,"prepare",plan);await release();
  expect((await read())?.volunteers).toEqual([]);
  await act(1,"volunteer",{membershipId:accounts[0]});
  expect((await read())?.volunteers).toEqual(["labfixture1"]);
  await act(0,"prepare",{kind:"RESULT",observed:"72",resultNote:"Hills blocked access",target:"50",direction:"MAX"});
  expect((await read())?.draft).toMatchObject({target:"90",direction:"MIN",approved:false});
  expect((await publishedProjects(db,id)).history).toHaveLength(1);
  await release();
  const correction={...plan,kind:"CORRECTION",observed:"71",resultNote:"Hills still matter"};
  await expect(act(0,"prepare",correction)).rejects.toThrow("Correction note");
  await act(0,"prepare",{...correction,changeNote:"Removed one duplicate"});
  await act(0,"approve");await act(1,"approve");
  const draftId=(await read())!.draft!.id;
  const writes=await Promise.allSettled([0,1].map(()=>act(0,"publish",{draftId,baseVersion:2})));
  expect(writes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  const {history}=await publishedProjects(db,id);
  expect(history.map(h=>[h.version,h.kind,h.observed])).toEqual([[3,"CORRECTION","71"],[2,"RESULT","72"],[1,"PLAN",null]]);
  expect(history[1]).toMatchObject({target:"90",source:{dissent:finding.dissent},resultNote:"Hills blocked access"});
  expect(meetsTarget(history[1].direction,history[1].target,history[1].observed!)).toBe(false);
  expect(meetsTarget("MAX","-0.25","-0.25")).toBe(true);
  expect(meetsTarget("MAX","1","1.001")).toBe(false);
  expect((await publishedProjects(db)).list.map(x=>x.version)).toEqual([3]);
  expect(JSON.stringify(history)).not.toMatch(/labfixture|consents|memberId|volunteers|votes|draftId/);
  expect(await readPublicRecord(db,id)).toEqual(original);
  await act(1,"withdraw");expect((await read())?.volunteers).toEqual([]);
 });
 it("pauses on a reopened finding, allows withdrawal and requires a reviewed correction after a source changes",async()=>{
  const {id,act,read,release}=await setup();
  await act(0,"prepare",plan);await release();await act(1,"volunteer");
  await act(0,"prepare",{kind:"RESULT",observed:"75",resultNote:"Too far"});await act(0,"approve");await act(1,"approve");
  await db.finding.updateMany({where:{workshopId:id},data:{invalidatedAt:new Date()}});
  await expect(act(0,"publish")).rejects.toThrow("revised finding");
  await act(1,"withdraw");expect((await read())?.volunteers).toEqual([]);
  await db.finding.create({data:{workshopId:id,version:2,...finding,summary:"Corrected route audit"}});
  await expect(act(0,"publish")).rejects.toThrow("changed");
  await expect(act(0,"prepare",{kind:"RESULT",observed:"75",resultNote:"Too far"})).rejects.toThrow("changed");
  await act(0,"prepare",{...plan,kind:"CORRECTION",changeNote:"Use revised routes"});
  expect((await read())?.draft).toMatchObject({sourceVersion:2,mine:"PENDING"});
  await release();
  expect((await publishedProjects(db,id)).history.map(e=>e.sourceVersion)).toEqual([2,1]);
 });
 it("rejects cross-workshop approval and cannot publish with a revoked reviewer",async()=>{
  const {id,act,read}=await setup();
  const other=await setup();
  await act(0,"prepare",plan);await other.act(0,"prepare",plan);
  await expect(other.act(1,"approve",{draftId:(await read())!.draft!.id})).rejects.toThrow("changed");
  await act(1,"approve");await act(0,"approve");await revokeLabMembership(db,sessions[1]);
  expect(await projectWorkspace(db,sessions[1],id)).toBeNull();
  await expect(act(0,"publish")).rejects.toThrow("active memberships");
  expect((await publishedProjects(db,id)).history).toEqual([]);
 });
});

it("separates questions and private endorsements and scopes withdrawal to the owner",async()=>{
 const {id:workshopId}=await createAccountWorkshop(db,sessions[0],frame);
 await addAccountWorkshopMember(db,sessions[0],workshopId,"labfixture1");
 const read=(i:number)=>getAccountWorkshop(db,sessions[i],workshopId);
 const roundId=(await read(0)).round!.id;
 await submitAccountWorkshopContribution(db,sessions[0],{workshopId,roundId,body:"Only weekday counts are available.",requestId:"statement-base"});
 await submitAccountWorkshopContribution(db,sessions[1],{workshopId,roundId,body:"What about Saturday?",claimType:"QUESTION",requestId:"question-base"});
 await advanceAccountWorkshop(db,sessions[0],workshopId,roundId);
 const {contributions}=await read(1);
 const q=contributions.find(c=>c.claimType==="QUESTION")!;
 const c=contributions.find(c=>c.id!==q.id)!;
 expect(q.support).toBeNull();
 expect(await db.labEndorsement.count()).toBe(0);
 const base={action:"endorse",expectedHandle:"labfixture1",workshopId,contributionId:c.id,version:c.support!.version};
 await expect(workshopEndorsement(db,sessions[1],{...base,contributionId:q.id})).rejects.toMatchObject({status:403});
 await expect(workshopEndorsement(db,sessions[2],{...base,expectedHandle:"labfixture2"})).rejects.toMatchObject({status:403});
 await expect(workshopEndorsement(db,sessions[0],base)).rejects.toMatchObject({status:409});
 await workshopEndorsement(db,sessions[1],base);
 expect((await read(0)).contributions.every(x=>!x.endorsement)).toBe(true);
 const endorsementId=(await read(1)).contributions.find(x=>x.id===c.id)!.endorsement!.id;
 const notices=async(i:number)=>db.$transaction(async tx=>{
  const m=await tx.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[i]}});
  return (await projectInbox(tx,m)).inbox.filter(n=>n.kind==="endorsement");
 });
 const change=(body:string)=>reviseAccountWorkshopContribution(db,sessions[0],{workshopId,contributionId:c.id,body});
 await change("Saturday figures were added.");
 expect(await notices(0)).toEqual([]);
 const first=await notices(1);
 expect(first).toHaveLength(1);
 expect(JSON.stringify(first)).not.toContain("Saturday figures");
 const keep={...base,action:"keep-endorsement",replaceId:endorsementId,
  version:(await read(1)).contributions.find(x=>x.id===c.id)!.support!.version};
 await workshopEndorsement(db,sessions[1],keep);
 expect(await notices(1)).toEqual([]);
 expect((await read(1)).contributions.find(x=>x.id===c.id)!.endorsement!.id).toBe(endorsementId);
 await change("Sunday remains unmeasured.");
 await expect(workshopEndorsement(db,sessions[1],keep)).rejects.toMatchObject({status:409});
 const fresh=await notices(1);
 expect(fresh).toHaveLength(1);
 expect(fresh[0].key).not.toBe(first[0].key);
 const remove={...base,action:"withdraw-endorsement",endorsementId};
 await workshopEndorsement(db,sessions[0],{...remove,expectedHandle:"labfixture0"});
 expect(await db.labEndorsement.count()).toBe(1);
 await workshopEndorsement(db,sessions[1],remove);
 await workshopEndorsement(db,sessions[1],remove);
 expect(await notices(1)).toEqual([]);
 expect(await db.labEndorsement.count()).toBe(0);
});
