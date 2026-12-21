import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { applyDemoHumanity, reviewDemoHumanity, resetDemoHumanity, requestDemoAppeal, decideDemoAppeal } from "../lib/humanity-demo";
const db=new PrismaClient();
let alice:string,ben:string,casey:string;
beforeAll(async()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test") throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
 const people=await Promise.all(["alice","ben","casey"].map(handle=>db.member.upsert({where:{handle},update:{},create:{handle,displayName:handle}})));
 [alice,ben,casey]=people.map(p=>p.id);
});
beforeEach(async()=>{await db.demoHumanityApplication.deleteMany()});
afterAll(async()=>{await db.$disconnect()});
describe("fictional humanity lab",()=>{
 it("makes application requests idempotent and requires two distinct reviewers",async()=>{
  const a=await applyDemoHumanity(db,alice);
  expect((await applyDemoHumanity(db,alice)).id).toBe(a.id);
  await expect(reviewDemoHumanity(db,alice,a.id,"APPROVE")).rejects.toThrow("cannot review themselves");
  expect((await reviewDemoHumanity(db,ben,a.id,"APPROVE")).status).toBe("PENDING");
  await expect(reviewDemoHumanity(db,ben,a.id,"APPROVE")).rejects.toThrow("already responded");
  expect((await reviewDemoHumanity(db,casey,a.id,"APPROVE")).status).toBe("DEMO_COMPLETE");
  await expect(reviewDemoHumanity(db,ben,a.id,"APPROVE")).rejects.toThrow("no longer accepting");
 });
 it("lets each fictional applicant reset only their own application",async()=>{
  const a=await applyDemoHumanity(db,alice);await reviewDemoHumanity(db,ben,a.id,"APPROVE");
  await resetDemoHumanity(db,ben);
  expect(await db.demoHumanityApplication.count({where:{id:a.id}})).toBe(1);
  await resetDemoHumanity(db,alice);
  expect(await db.demoHumanityApplication.count({where:{id:a.id}})).toBe(0);
  expect(await db.demoHumanityReview.count({where:{applicationId:a.id}})).toBe(0);
 });
 it("pauses on objection and prevents further review",async()=>{
  const a=await applyDemoHumanity(db,alice);
  expect((await reviewDemoHumanity(db,ben,a.id,"OBJECT")).status).toBe("ON_HOLD");
  await expect(reviewDemoHumanity(db,casey,a.id,"APPROVE")).rejects.toThrow("no longer accepting");
 });
 it("allows only the applicant to appeal and only an independent reviewer to decide",async()=>{
  const a=await applyDemoHumanity(db,alice);
  await expect(requestDemoAppeal(db,alice,a.id)).rejects.toThrow("only after an objection");
  await reviewDemoHumanity(db,ben,a.id,"OBJECT");
  await expect(requestDemoAppeal(db,ben,a.id)).rejects.toThrow("Only the applicant");
  expect((await requestDemoAppeal(db,alice,a.id)).status).toBe("APPEAL_PENDING");
  await expect(requestDemoAppeal(db,alice,a.id)).rejects.toThrow("only after an objection");
  await expect(decideDemoAppeal(db,alice,a.id,"OVERTURN")).rejects.toThrow("cannot decide their own");
  await expect(decideDemoAppeal(db,ben,a.id,"OVERTURN")).rejects.toThrow("earlier reviewer");
  expect((await decideDemoAppeal(db,casey,a.id,"OVERTURN")).status).toBe("APPEAL_OVERTURNED");
  const appeal=await db.demoHumanityAppeal.findUniqueOrThrow({where:{applicationId:a.id}});
  expect(appeal.decision).toBe("OVERTURN");expect(appeal.reviewerId).toBe(casey);
  await expect(decideDemoAppeal(db,casey,a.id,"UPHOLD")).rejects.toThrow("not awaiting");
 });
 it("leaves the appeal pending when all other participants reviewed the application",async()=>{
  const a=await applyDemoHumanity(db,alice);
  await reviewDemoHumanity(db,ben,a.id,"APPROVE");await reviewDemoHumanity(db,casey,a.id,"OBJECT");
  await requestDemoAppeal(db,alice,a.id);
  await expect(decideDemoAppeal(db,ben,a.id,"OVERTURN")).rejects.toThrow("earlier reviewer");
  await expect(decideDemoAppeal(db,casey,a.id,"UPHOLD")).rejects.toThrow("earlier reviewer");
  expect((await db.demoHumanityApplication.findUniqueOrThrow({where:{id:a.id}})).status).toBe("APPEAL_PENDING");
 });
 it("records only one outcome for simultaneous independent appeal decisions",async()=>{
  const a=await applyDemoHumanity(db,alice);await reviewDemoHumanity(db,ben,a.id,"OBJECT");await requestDemoAppeal(db,alice,a.id);
  const results=await Promise.allSettled([decideDemoAppeal(db,casey,a.id,"UPHOLD"),decideDemoAppeal(db,casey,a.id,"OVERTURN")]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(await db.demoHumanityAppeal.count({where:{applicationId:a.id}})).toBe(1);
 });
 it("serializes simultaneous reviews from the same reviewer",async()=>{
  const a=await applyDemoHumanity(db,alice);
  const results=await Promise.allSettled([reviewDemoHumanity(db,ben,a.id,"APPROVE"),reviewDemoHumanity(db,ben,a.id,"APPROVE")]);
  expect(results.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  expect(await db.demoHumanityReview.count({where:{applicationId:a.id}})).toBe(1);
 });
 it("rejects non-fixtures and disables the simulation in production",async()=>{
  const other=await db.member.create({data:{handle:"outside-test",displayName:"Outside"}});
  try {await expect(applyDemoHumanity(db,other.id)).rejects.toThrow("fictional participant")} finally {await db.member.delete({where:{id:other.id}})}
  vi.stubEnv("NODE_ENV","production");
  try {await expect(applyDemoHumanity(db,alice)).rejects.toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});
