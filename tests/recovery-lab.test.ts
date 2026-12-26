import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import type { AuthenticationResponseJSON,RegistrationResponseJSON } from "@simplewebauthn/server";
import { verifyAuthenticationResponse,verifyRegistrationResponse } from "@simplewebauthn/server";
import { lockLabSession,getLabSession,issueLabRecoveryCode,startLabRecovery,finishLabRecovery,startLabAuthentication,finishLabAuthentication,tokenHash } from "../lib/passkey-lab";
import { revokeLabMembership } from "../lib/invitation-lab";
import { createAccountWorkshop,getAccountWorkshop,submitAccountWorkshopContribution } from "../lib/account-workshop-lab";

// Control authenticator responses to test transaction ordering; the browser test uses real WebAuthn.
vi.mock("@simplewebauthn/server",async(importOriginal)=>{
 const original=await importOriginal<typeof import("@simplewebauthn/server")>();
 return {...original,verifyAuthenticationResponse:vi.fn(),verifyRegistrationResponse:vi.fn()};
});
const db=new PrismaClient();const session="z".repeat(43),otherSession="y".repeat(43);let accountId:string,membershipId:string;
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 // Keep the older fictional workshop flows separate from the V1 policy suite.
 process.env.HUMANLAND_ASSURANCE_FIXTURE="1";
 vi.resetAllMocks();await db.passkeyLabChallenge.deleteMany();await db.passkeyLabAccount.deleteMany();
 const a=await db.passkeyLabAccount.create({data:{handle:"recoverydemo",credentialId:"old-credential",publicKey:Buffer.from([1]),counter:0}});accountId=a.id;
 const m=await db.passkeyLabMembership.create({data:{accountId,revokedAt:new Date()}});membershipId=m.id;
 await db.passkeyLabSession.createMany({data:[{id:tokenHash(session),accountId,expiresAt:new Date(Date.now()+60000)},{id:tokenHash(otherSession),accountId,expiresAt:new Date(Date.now()+60000)}]});
});
afterAll(async()=>{await db.$disconnect()});
describe("local passkey recovery",()=>{
 it.each(["America/Vancouver","UTC","Asia/Tokyo"])("uses the same session deadline for reads and writes in %s",async zone=>{
  const lock=(secret:string)=>db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT set_config('TimeZone',${zone},true)`;
   return lockLabSession(tx,secret);
  });
  await db.passkeyLabSession.update({where:{id:tokenHash(otherSession)},data:{expiresAt:new Date(Date.now()-60000)}});
  expect(await getLabSession(db,session)).toMatchObject({handle:"recoverydemo"});
  expect(await lock(session)).toBe(accountId);
  expect(await getLabSession(db,otherSession)).toBeNull();
  await expect(lock(otherSession)).rejects.toMatchObject({status:401});
  await expect(issueLabRecoveryCode(db,otherSession)).rejects.toMatchObject({status:401});
  expect(await db.passkeyLabRecoveryCode.count({where:{accountId}})).toBe(0);
 });
 it("replaces a recovery code and rejects old, malformed and expired codes",async()=>{
  await expect(issueLabRecoveryCode(db,"not-a-session")).rejects.toThrow("Sign in");
  const first=await issueLabRecoveryCode(db,session),second=await issueLabRecoveryCode(db,session);
  await expect(startLabRecovery(db,"recoverydemo",first)).rejects.toThrow("Invalid demo");
  await expect(startLabRecovery(db,"recoverydemo","not-a-code")).rejects.toThrow("Invalid demo");
  await expect(startLabRecovery(db,"otherhandle",second)).rejects.toThrow("Invalid demo");
  await db.passkeyLabRecoveryCode.update({where:{accountId},data:{expiresAt:new Date(0)}});
  await expect(startLabRecovery(db,"recoverydemo",second)).rejects.toThrow("Invalid demo");
 });
 it("replaces a passkey once, retires sessions, and retains the same revoked membership",async()=>{
  await db.passkeyLabRound.upsert({where:{id:"fictional-round-one"},create:{id:"fictional-round-one"},update:{}});
  const turn=await db.passkeyLabTurn.create({data:{roundId:"fictional-round-one",membershipId,requestId:"prior-turn",body:"Existing fictional turn"}});
  const code=await issueLabRecoveryCode(db,session),start=await startLabRecovery(db,"recoverydemo",code);
  vi.mocked(verifyRegistrationResponse).mockResolvedValue({verified:true,registrationInfo:{credential:{id:"replacement-credential",publicKey:new Uint8Array([2]),counter:0,transports:[]}}} as never);
  await finishLabRecovery(db,start.secret,{} as RegistrationResponseJSON);
  expect((await db.passkeyLabAccount.findUniqueOrThrow({where:{id:accountId}})).credentialId).toBe("replacement-credential");
  expect(await db.passkeyLabSession.count({where:{accountId}})).toBe(0);
  const membership=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}});
  expect(membership.id).toBe(membershipId);expect(membership.revokedAt).not.toBeNull();
  expect((await db.passkeyLabTurn.findUniqueOrThrow({where:{id:turn.id}})).membershipId).toBe(membershipId);
  await expect(startLabRecovery(db,"recoverydemo",code)).rejects.toThrow("Invalid demo");
  await expect(finishLabRecovery(db,start.secret,{} as RegistrationResponseJSON)).rejects.toThrow("expired");
 });
 it("rejects replacing a passkey with the same credential ID",async()=>{
  const code=await issueLabRecoveryCode(db,session),start=await startLabRecovery(db,"recoverydemo",code);
  vi.mocked(verifyRegistrationResponse).mockResolvedValue({verified:true,registrationInfo:{credential:{id:"old-credential",publicKey:new Uint8Array([2]),counter:0,transports:[]}}} as never);
  await expect(finishLabRecovery(db,start.secret,{} as RegistrationResponseJSON)).rejects.toThrow("new passkey");
  expect((await db.passkeyLabAccount.findUniqueOrThrow({where:{id:accountId}})).credentialId).toBe("old-credential");
  expect(await db.passkeyLabSession.count({where:{accountId}})).toBe(2);
  expect(await db.passkeyLabRecoveryCode.count({where:{accountId}})).toBe(1);
 });
 it("retains workshop participation and a spent turn after recovery and revocation",async()=>{
  await db.passkeyLabMembership.update({where:{accountId},data:{revokedAt:null}});
  const workshop=await createAccountWorkshop(db,session,{title:"Recovery workshop",question:"What should change?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable step"});
  const view=await getAccountWorkshop(db,session,workshop.id);if(!view.round)throw Error("Missing round");
  await submitAccountWorkshopContribution(db,session,{workshopId:workshop.id,roundId:view.round.id,body:"Existing workshop contribution",requestId:"recovery-workshop-turn"});
  const before=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}});
  expect(before.memberId).not.toBeNull();
  await revokeLabMembership(db,session);
  const code=await issueLabRecoveryCode(db,session),start=await startLabRecovery(db,"recoverydemo",code);
  vi.mocked(verifyRegistrationResponse).mockResolvedValue({verified:true,registrationInfo:{credential:{id:"replacement-credential",publicKey:new Uint8Array([2]),counter:0,transports:[]}}} as never);
  await finishLabRecovery(db,start.secret,{} as RegistrationResponseJSON);
  const after=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}});
  expect(after.id).toBe(membershipId);expect(after.memberId).toBe(before.memberId);expect(after.revokedAt).not.toBeNull();
  expect(await db.contribution.count({where:{workshopId:workshop.id,memberId:before.memberId!}})).toBe(1);
  expect(await db.turnUse.count({where:{roundId:view.round.id,memberId:before.memberId!}})).toBe(1);
  expect(await db.passkeyLabSession.count({where:{accountId}})).toBe(0);
 });
 it("does not let a previously verified old-passkey login create a session after recovery",async()=>{
  const code=await issueLabRecoveryCode(db,session),recover=await startLabRecovery(db,"recoverydemo",code),login=await startLabAuthentication(db,"recoverydemo");
  let begin!:()=>void,release!:()=>void;
  const started=new Promise<void>(resolve=>{begin=resolve}), gate=new Promise<void>(resolve=>{release=resolve});
  vi.mocked(verifyAuthenticationResponse).mockImplementation(async()=>{begin();await gate;return {verified:true,authenticationInfo:{newCounter:0}} as never});
  vi.mocked(verifyRegistrationResponse).mockResolvedValue({verified:true,registrationInfo:{credential:{id:"replacement-credential",publicKey:new Uint8Array([2]),counter:0,transports:[]}}} as never);
  const pending=finishLabAuthentication(db,login.secret,{id:"old-credential"} as AuthenticationResponseJSON);
  try {
   await started;
   await finishLabRecovery(db,recover.secret,{} as RegistrationResponseJSON);
  } finally {release()}
  await expect(pending).rejects.toThrow("changed while signing in");
  expect(await db.passkeyLabSession.count({where:{accountId}})).toBe(0);
 });
 it("does not run recovery in production",async()=>{
  vi.stubEnv("NODE_ENV","production");
  try {await expect(issueLabRecoveryCode(db,session)).rejects.toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});
