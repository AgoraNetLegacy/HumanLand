import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { passkeyLabConfig,validateLabHandle,startLabRegistration,finishLabRegistration,startLabAuthentication,getLabSession } from "../lib/passkey-lab";
const db=new PrismaClient();
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test") throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{await db.passkeyLabSession.deleteMany();await db.passkeyLabChallenge.deleteMany();await db.passkeyLabAccount.deleteMany()});
afterAll(async()=>{await db.$disconnect()});
describe("isolated local passkey lab",()=>{
 it("restricts handles and local origin",()=>{
  expect(validateLabHandle("cedar_1")).toBe("cedar_1");
  expect(()=>validateLabHandle("Person@example.com")).toThrow("lowercase");
  vi.stubEnv("HUMANLAND_PASSKEY_LAB_ORIGIN","https://example.com");
  try {expect(()=>passkeyLabConfig()).toThrow("localhost")} finally {vi.unstubAllEnvs()}
 });
 it("consumes a failed registration challenge and rejects replay",async()=>{
  const {secret,options}=await startLabRegistration(db,"cedar");
  expect(options.rp.id).toBe("localhost");
  await expect(finishLabRegistration(db,secret,{} as RegistrationResponseJSON)).rejects.toThrow("could not be verified");
  await expect(finishLabRegistration(db,secret,{} as RegistrationResponseJSON)).rejects.toThrow("expired");
  expect(await db.passkeyLabAccount.count()).toBe(0);
 });
 it("rejects expired and concurrently replayed challenges",async()=>{
  const expired=await startLabRegistration(db,"cedar");
  await db.passkeyLabChallenge.updateMany({data:{expiresAt:new Date(0)}});
  await expect(finishLabRegistration(db,expired.secret,{} as RegistrationResponseJSON)).rejects.toThrow("expired");
  const live=await startLabRegistration(db,"maple");
  const outcomes=await Promise.allSettled([finishLabRegistration(db,live.secret,{} as RegistrationResponseJSON),finishLabRegistration(db,live.secret,{} as RegistrationResponseJSON)]);
  expect(outcomes.every(x=>x.status==="rejected")).toBe(true);
  expect(await db.passkeyLabAccount.count()).toBe(0);
  expect(await db.passkeyLabChallenge.count({where:{challenge:live.options.challenge}})).toBe(0);
 });
 it("rejects unknown handles and arbitrary session tokens",async()=>{
  await expect(startLabAuthentication(db,"cedar")).rejects.toThrow("No demo passkey");
  expect(await getLabSession(db,"not-a-session")).toBeNull();
 });
 it("cannot run in production",()=>{
  vi.stubEnv("NODE_ENV","production");
  try {expect(()=>passkeyLabConfig()).toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});
