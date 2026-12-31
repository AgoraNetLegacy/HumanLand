import { afterAll,afterEach,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { verifyRegistrationResponse,type RegistrationResponseJSON } from "@simplewebauthn/server";
import { startLabRegistration,finishLabRegistration,tokenHash } from "../lib/passkey-lab";
import { createCohort,cancelCohortSlot,closeCohort } from "../lib/cohort-lab.mjs";

// Control registration verification to test transactional ordering; CI Chrome exercises real WebAuthn.
vi.mock("@simplewebauthn/server",async importOriginal=>{
 const original=await importOriginal<typeof import("@simplewebauthn/server")>();
 return {...original,verifyRegistrationResponse:vi.fn()};
});
const db=new PrismaClient();
const response={} as RegistrationResponseJSON;
function verified(id:string){return {verified:true,registrationInfo:{credential:{id,publicKey:new Uint8Array([1,2]),counter:0,transports:[]}}} as never}
async function clean(){await db.passkeyLabChallenge.deleteMany();await db.passkeyLabInvite.deleteMany();await db.passkeyLabAccount.deleteMany();await db.labAdmissionCohort.deleteMany()}
beforeAll(()=>{
 if(process.env.NODE_ENV==="production"||new URL(process.env.DATABASE_URL||"").pathname!=="/humanland_test")throw Error("Use the isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{vi.resetAllMocks();await clean()});
afterEach(clean);
afterAll(async()=>{await db.$disconnect()});
describe("sealed cohort registration",()=>{
 it("rejects missing, forged, cancelled and expired codes before creating challenges",async()=>{
  const [a,b]=await createCohort(db,2);
  await cancelCohortSlot(db,a.slot);
  await db.passkeyLabInvite.update({where:{id:tokenHash(b.code)},data:{expiresAt:new Date(0)}});
  await expect(startLabRegistration(db,"cedar")).rejects.toThrow("invitation is required");
  await expect(startLabRegistration(db,"cedar","demo_"+"x".repeat(32))).rejects.toThrow("unavailable");
  await expect(startLabRegistration(db,"cedar",a.code)).rejects.toThrow("unavailable");
  await expect(startLabRegistration(db,"cedar",b.code)).rejects.toThrow("unavailable");
  expect(await db.passkeyLabChallenge.count()).toBe(0);
  expect(await db.passkeyLabAccount.count()).toBe(0);
 });
 it("registers account, consumes code and issues exactly one membership atomically",async()=>{
  const [a]=await createCohort(db,1);
  const old=await startLabRegistration(db,"cedar",a.code),live=await startLabRegistration(db,"maple",a.code);
  expect(await db.passkeyLabChallenge.count()).toBe(1);
  const challenge=await db.passkeyLabChallenge.findFirstOrThrow();
  expect(challenge.invitationHash).toBe(tokenHash(a.code));
  expect(JSON.stringify(challenge)).not.toContain(a.code);
  await expect(finishLabRegistration(db,old.secret,response)).rejects.toThrow("expired");
  vi.mocked(verifyRegistrationResponse).mockResolvedValue(verified("fixture-one"));
  await finishLabRegistration(db,live.secret,response);
  const account=await db.passkeyLabAccount.findUniqueOrThrow({where:{handle:"maple"},include:{membership:true}});
  expect(account.membership).not.toBeNull();
  expect((await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(a.code)}})).membershipId).toBe(account.membership!.id);
  await expect(startLabRegistration(db,"cedar",a.code)).rejects.toThrow("unavailable");
  expect(await db.passkeyLabAccount.count()).toBe(1);
 });
 it("does not consume a slot when passkey verification fails",async()=>{
  const [a]=await createCohort(db,1);
  const attempt=await startLabRegistration(db,"cedar",a.code);
  vi.mocked(verifyRegistrationResponse).mockRejectedValue(Error("Invalid verification"));
  await expect(finishLabRegistration(db,attempt.secret,response)).rejects.toThrow("could not be verified");
  expect((await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(a.code)}})).usedAt).toBeNull();
  expect(await db.passkeyLabAccount.count()).toBe(0);
  await expect(startLabRegistration(db,"maple",a.code)).resolves.toHaveProperty("secret");
 });
 it("rejects a legacy registration challenge issued before the cohort was sealed",async()=>{
  const initial=await startLabRegistration(db,"cedar");
  await createCohort(db,1);
  vi.mocked(verifyRegistrationResponse).mockResolvedValue(verified("legacy-stale"));
  await expect(finishLabRegistration(db,initial.secret,response)).rejects.toThrow("invitation is required");
  expect(await db.passkeyLabAccount.count()).toBe(0);
 });
 it("rejects a verified registration if enrollment closes or its slot is cancelled",async()=>{
  const [a,b]=await createCohort(db,2);
  const x=await startLabRegistration(db,"cedar",a.code),y=await startLabRegistration(db,"maple",b.code);
  vi.mocked(verifyRegistrationResponse).mockResolvedValue(verified("fixture"));
  await cancelCohortSlot(db,a.slot);
  await expect(finishLabRegistration(db,x.secret,response)).rejects.toThrow("unavailable");
  await closeCohort(db);
  await expect(finishLabRegistration(db,y.secret,response)).rejects.toThrow("enrollment is closed");
  expect(await db.passkeyLabAccount.count()).toBe(0);
  expect(await db.passkeyLabMembership.count()).toBe(0);
 });
 it("allows at most one account even when two already-started verifications compete for one slot",async()=>{
  const [a]=await createCohort(db,1);
  const x=await startLabRegistration(db,"cedar",a.code);
  let begin!:()=>void,release!:()=>void;
  const started=new Promise<void>(r=>{begin=r}),gate=new Promise<void>(r=>{release=r});
  vi.mocked(verifyRegistrationResponse).mockImplementationOnce(async()=>{begin();await gate;return verified("first-fixture")}).mockResolvedValueOnce(verified("second-fixture"));
  const first=finishLabRegistration(db,x.secret,response);
  try{
   await started;
   const y=await startLabRegistration(db,"maple",a.code);
   await finishLabRegistration(db,y.secret,response);
  }finally{release()}
  await expect(first).rejects.toThrow("unavailable");
  expect(await db.passkeyLabAccount.count()).toBe(1);
  expect(await db.passkeyLabMembership.count()).toBe(1);
 });
});
