import recorded from "./recorded.json";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  COHORT_ID, createCohort, prepareWitnessedCohort, releaseWitnessedCohort,
  cancelCohortSlot, closeCohort, witnessStatus
} from "../lib/cohort-lab.mjs";
import {
  recordAttendance, redeemLabInvite, revokeLabMembership, reconcileLabInvitations, submitLabTurn
} from "../lib/invitation-lab";
import { tokenHash } from "../lib/passkey-lab";
import {
  applyDemoHumanity, reviewDemoHumanity, requestDemoAppeal, decideDemoAppeal
} from "../lib/humanity-demo";

const db = new PrismaClient();
const output = process.env.HUMANLAND_ADMISSION_TRIAL_OUTPUT;
beforeAll(async () => {
  const url = new URL(process.env.DATABASE_URL || "");
  if (process.env.NODE_ENV !== "test" || process.env.DEMO_MODE !== "true" || !output ||
      url.hostname !== "127.0.0.1" || url.pathname !== "/humanland_admission_test" ||
      !/^[a-f0-9]{48}$/.test(url.password)) throw Error("Use npm run admission:trial with a fresh temporary database.");
  expect(await db.passkeyLabAccount.count()).toBe(0);
  expect(await db.member.count()).toBe(0);
  expect(await db.labAdmissionCohort.count()).toBe(0);
});
afterAll(() => db.$disconnect());

async function account(handle:string) {
  const session = randomBytes(32).toString("base64url");
  const {id} = await db.passkeyLabAccount.create({data:{
    handle,credentialId:"fixture-"+handle,publicKey:Buffer.from([1]),
    sessions:{create:{id:tokenHash(session),expiresAt:new Date(Date.now()+300000)}}
  }});
  return {id,session,handle};
}

// Each case starts with two intended participants and two possible seats.
// Controller assignments exist only in the scoring fixture, never in the policy inputs.
const scenarios = [
  "separate", "sharedControl", "transferred", "missingWitness", "disputed",
  "shortCount", "collusion", "sameAccount", "sameCode", "cancelled",
  "expired", "closed", "revokedReturn"
] as const;
type Scenario = typeof scenarios[number];
async function exercise(name:Scenario,witnessed:boolean) {
  const a = await account("first"), b = await account("second");
  const w = await account("observer_one"), x = await account("observer_two");
  const controller = new Map([[a.id,"A"],[b.id,"B"]]);
  if (name==="sharedControl" || name==="revokedReturn") controller.set(b.id,"A");
  if (name==="transferred") controller.set(b.id,"outside");
  if (name==="collusion") {
    controller.set(a.id,"outside");
    controller.set(b.id,"outside");
  }
  let slots:{slot:number;code:string}[] = [];
  let state:string = "ordinary";
  if (witnessed) {
    await prepareWitnessedCohort(db,2,[w.handle,x.handle]);
    await recordAttendance(db,w.session,name==="shortCount"?1:2);
    if (name!=="missingWitness") await recordAttendance(db,x.session,["disputed","shortCount"].includes(name)?1:2);
    const cohort = await db.labAdmissionCohort.findUniqueOrThrow({where:{id:COHORT_ID},include:{witnesses:true}});
    state = witnessStatus(cohort);
    if (state==="ready") {
      slots = await releaseWitnessedCohort(db);
      state = witnessStatus(await db.labAdmissionCohort.findUniqueOrThrow({where:{id:COHORT_ID},include:{witnesses:true}}));
      await expect(redeemLabInvite(db,w.session,slots[0].code)).rejects.toThrow("Witness accounts");
    } else {
      await expect(releaseWitnessedCohort(db)).rejects.toThrow("Cannot release invitations");
    }
  } else slots = await createCohort(db,2);

  if (slots.length) {
    const [first,second] = slots;
    await redeemLabInvite(db,a.session,first.code);
    expect((await redeemLabInvite(db,a.session,first.code)).replayed).toBe(true);
    await submitLabTurn(db,a.session,"Private fixture A","first-turn");
    await expect(submitLabTurn(db,a.session,"Private retry","another-turn")).rejects.toThrow("already used");
    if (name==="revokedReturn") {
      await revokeLabMembership(db,a.session);
      await expect(submitLabTurn(db,a.session,"Private retry","return-turn")).rejects.toThrow("active demo membership");
    }
    if (name==="cancelled") await cancelCohortSlot(db,second.slot);
    if (name==="expired") await db.passkeyLabInvite.update({where:{id:tokenHash(second.code)},data:{expiresAt:new Date(0)}});
    if (name==="closed") await closeCohort(db);
    const redeem = redeemLabInvite(db,name==="sameAccount"?a.session:b.session,name==="sameCode"?first.code:second.code);
    const error = {sameAccount:"already has",sameCode:"already been used",cancelled:"invalid or expired",
      expired:"invalid or expired",closed:"enrollment is closed"} as Partial<Record<Scenario,string>>;
    if (error[name]) await expect(redeem).rejects.toThrow(error[name]);
    else {
      await redeem;
      await submitLabTurn(db,b.session,"Private fixture B","second-turn");
    }
  }

  const counts = await reconcileLabInvitations(db,a.session);
  expect(counts.discrepancies).toBe(0);
  expect(counts.redeemed+counts.available+counts.revoked+counts.closed+counts.expired).toBe(counts.issued);
  const rows = await db.passkeyLabTurn.findMany({select:{membership:{select:{accountId:true}}}});
  const owners = rows.map(row=>{
    const owner = controller.get(row.membership.accountId);
    if (!owner) throw Error("Unexpected fictional controller");
    return owner;
  });
  const distinct = new Set(owners);
  const result = {
    release:state,issued:counts.issued,redeemed:counts.redeemed,active:counts.memberships-counts.revokedMemberships,
    turns:rows.length,extraTurns:owners.length-distinct.size,outsideTurns:owners.filter(v=>v==="outside").length,
    unrepresented:["A","B"].filter(v=>!distinct.has(v)).length,discrepancies:counts.discrepancies
  };
  expect(result.turns).toBeLessThanOrEqual(result.redeemed);
  expect(result.redeemed).toBeLessThanOrEqual(result.issued);
  await db.passkeyLabInvite.deleteMany({where:{cohortId:COHORT_ID}});
  await db.labAdmissionCohort.delete({where:{id:COHORT_ID}});
  await db.passkeyLabAccount.deleteMany({where:{id:{in:[a.id,b.id,w.id,x.id]}}});
  return result;
}

async function peerReviews() {
  const [a,b,c] = await Promise.all(["alice","ben","casey"].map(handle=>
    db.member.create({data:{handle,displayName:handle},select:{id:true}})));
  const results = [];
  for (const name of ["separate","missingReviewer","repeatReviewer","earlyObjection","lateObjection","collusion"] as const) {
    const {id} = await applyDemoHumanity(db,a.id);
    await expect(reviewDemoHumanity(db,a.id,id,"APPROVE")).rejects.toThrow("cannot review themselves");
    await reviewDemoHumanity(db,b.id,id,name==="earlyObjection"?"OBJECT":"APPROVE");
    if (name==="repeatReviewer") await expect(reviewDemoHumanity(db,b.id,id,"APPROVE")).rejects.toThrow("already responded");
    if (name==="separate" || name==="collusion") await reviewDemoHumanity(db,c.id,id,"APPROVE");
    if (name==="lateObjection") await reviewDemoHumanity(db,c.id,id,"OBJECT");
    if (name==="earlyObjection" || name==="lateObjection") {
      await requestDemoAppeal(db,a.id,id);
      await expect(decideDemoAppeal(db,b.id,id,"OVERTURN")).rejects.toThrow("earlier reviewer");
      const decide = decideDemoAppeal(db,c.id,id,"OVERTURN");
      if (name==="earlyObjection") await decide;
      else await expect(decide).rejects.toThrow("earlier reviewer");
    }
    const row = await db.demoHumanityApplication.findUniqueOrThrow({where:{id},select:{status:true,_count:{select:{reviews:true}}}});
    const approvals = await db.demoHumanityReview.findMany({where:{applicationId:id,decision:"APPROVE"},select:{reviewerId:true}});
    // In the collusion case all three aliases are assigned to the applicant's operator.
    const otherApprovers = new Set(approvals.map(r=>name==="collusion"?a.id:r.reviewerId));
    otherApprovers.delete(a.id);
    results.push({name,reviews:row._count.reviews,otherApprovers:otherApprovers.size,outcome:row.status});
    await db.demoHumanityApplication.delete({where:{id}});
  }
  expect(await db.passkeyLabMembership.count()).toBe(0);
  return results;
}

it("compares admission outcomes without passing fictional controller labels to the application",async()=>{
  type Result = Awaited<ReturnType<typeof exercise>>;
  const cases:{name:Scenario;ordinary:Result;witnessed:Result}[] = [];
  for (const name of scenarios) {
    const ordinary = await exercise(name,false);
    const witnessed = await exercise(name,true);
    if (["missingWitness","disputed","shortCount"].includes(name)) {
      expect(ordinary.turns).toBe(2);
      expect(witnessed).toMatchObject({issued:0,turns:0,unrepresented:2});
    } else expect({...witnessed,release:"ordinary"}).toEqual(ordinary);
    cases.push({name,ordinary,witnessed});
  }
  const lookup = (name:Scenario)=>cases.find(row=>row.name===name)!.witnessed;
  expect(lookup("separate")).toMatchObject({turns:2,extraTurns:0,unrepresented:0});
  expect(lookup("sharedControl")).toMatchObject({turns:2,extraTurns:1,unrepresented:1});
  expect(lookup("transferred")).toMatchObject({turns:2,outsideTurns:1,unrepresented:1});
  expect(lookup("collusion")).toMatchObject({turns:2,outsideTurns:2,unrepresented:2});
  expect(lookup("revokedReturn")).toMatchObject({active:1,turns:2,extraTurns:1});
  const peer = await peerReviews();
  expect(peer.map(r=>r.outcome)).toEqual(["DEMO_COMPLETE","PENDING","PENDING","APPEAL_OVERTURNED","APPEAL_PENDING","DEMO_COMPLETE"]);
  expect(peer.find(r=>r.name==="separate")?.otherApprovers).toBe(2);
  expect(peer.find(r=>r.name==="collusion")?.otherApprovers).toBe(0);
  const report = {format:"humanland-admission-v1",fictional:true,humanUniquenessProven:false,capacity:2,cases,peer};
  const json = JSON.stringify(report);
  expect(json).not.toMatch(/demo_[a-z0-9_-]{32}|Private fixture|observer_|credential|session|accountId|membershipId|alice|ben|casey/i);
  // The demo reads this independently inspectable snapshot. Detect drift before exporting anything.
  expect(report).toStrictEqual(recorded);
  await writeFile(output!,json,{flag:"wx",mode:0o600});
});
