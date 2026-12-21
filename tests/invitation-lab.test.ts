import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { issueLabInvite,redeemLabInvite,revokeLabInvite,revokeLabMembership,reconcileLabInvitations,submitLabTurn,getLabTurn } from "../lib/invitation-lab";
import { tokenHash } from "../lib/passkey-lab";
const db=new PrismaClient();
const sessions=["a".repeat(43),"b".repeat(43),"c".repeat(43)];
let accounts:string[]=[];
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 await db.passkeyLabInvite.deleteMany();await db.passkeyLabSession.deleteMany();await db.passkeyLabMembership.deleteMany();await db.passkeyLabAccount.deleteMany();
 accounts=[];
 for(let i=0;i<3;i++){
  const account=await db.passkeyLabAccount.create({data:{handle:`fixture${i}`,credentialId:`credential${i}`,publicKey:Buffer.from([i+1])}});
  await db.passkeyLabSession.create({data:{id:tokenHash(sessions[i]),accountId:account.id,expiresAt:new Date(Date.now()+60000)}});
  accounts.push(account.id);
 }
});
afterAll(async()=>{await db.$disconnect()});
describe("fictional invitation redemption",()=>{
 it("creates one membership and returns the same outcome on retry",async()=>{
  const code=await issueLabInvite(db,sessions[0]);
  expect((await redeemLabInvite(db,sessions[1],code)).replayed).toBe(false);
  expect((await redeemLabInvite(db,sessions[1],code)).replayed).toBe(true);
  expect(await db.passkeyLabMembership.count({where:{accountId:accounts[1]}})).toBe(1);
  await expect(redeemLabInvite(db,sessions[2],code)).rejects.toThrow("already been used");
 });
 it("allows only one account when the same invitation is redeemed concurrently",async()=>{
  const code=await issueLabInvite(db,sessions[0]);
  const outcomes=await Promise.allSettled([redeemLabInvite(db,sessions[1],code),redeemLabInvite(db,sessions[2],code)]);
  expect(outcomes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  expect(await db.passkeyLabMembership.count()).toBe(1);
 });
 it("allows only one membership when one account submits different invitations concurrently",async()=>{
  const a=await issueLabInvite(db,sessions[0]),b=await issueLabInvite(db,sessions[0]);
  const outcomes=await Promise.allSettled([redeemLabInvite(db,sessions[1],a),redeemLabInvite(db,sessions[1],b)]);
  expect(outcomes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  expect(await db.passkeyLabMembership.count()).toBe(1);
  expect(await db.passkeyLabInvite.count({where:{usedAt:null}})).toBe(1);
 });
 it("rejects forged, expired and revoked invitations and invalid sessions",async()=>{
  await expect(issueLabInvite(db,"no-session")).rejects.toThrow("Sign in");
  await expect(redeemLabInvite(db,sessions[1],"demo_invalid")).rejects.toThrow("valid demo invitation");
  const expired=await issueLabInvite(db,sessions[0]),revoked=await issueLabInvite(db,sessions[0]);
  await db.passkeyLabInvite.update({where:{id:tokenHash(expired)},data:{expiresAt:new Date(0)}});
  await db.passkeyLabInvite.update({where:{id:tokenHash(revoked)},data:{revokedAt:new Date()}});
  await expect(redeemLabInvite(db,sessions[1],expired)).rejects.toThrow("invalid or expired");
  await expect(redeemLabInvite(db,sessions[1],revoked)).rejects.toThrow("invalid or expired");
  expect(await db.passkeyLabMembership.count()).toBe(0);
 });
 it("allows only the issuer to revoke an unused invitation",async()=>{
  const code=await issueLabInvite(db,sessions[0]);
  await expect(revokeLabInvite(db,sessions[1],code)).rejects.toThrow("not found");
  expect((await revokeLabInvite(db,sessions[0],code)).replayed).toBe(false);
  expect((await revokeLabInvite(db,sessions[0],code)).replayed).toBe(true);
  await expect(redeemLabInvite(db,sessions[1],code)).rejects.toThrow("invalid or expired");
 });
 it("serializes a revocation racing a redemption",async()=>{
  const code=await issueLabInvite(db,sessions[0]);
  const outcomes=await Promise.allSettled([revokeLabInvite(db,sessions[0],code),redeemLabInvite(db,sessions[1],code)]);
  expect(outcomes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  const record=await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(code)}});
  expect(Boolean(record.revokedAt)).not.toBe(Boolean(record.usedAt));
  expect(await db.passkeyLabMembership.count()).toBe(record.usedAt?1:0);
 });
 it("retains a revoked membership and prevents automatic re-enrollment",async()=>{
  const first=await issueLabInvite(db,sessions[0]);const initial=await redeemLabInvite(db,sessions[1],first);
  expect((await revokeLabMembership(db,sessions[1])).replayed).toBe(false);
  expect((await revokeLabMembership(db,sessions[1])).replayed).toBe(true);
  const original=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[1]}});
  expect(original.id).toBe(initial.id);expect(original.revokedAt).not.toBeNull();
  expect((await redeemLabInvite(db,sessions[1],first)).replayed).toBe(true);
  expect((await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId:accounts[1]}})).revokedAt).not.toBeNull();
  const another=await issueLabInvite(db,sessions[0]);
  await expect(redeemLabInvite(db,sessions[1],another)).rejects.toThrow("already has a demo membership");
  expect(await db.passkeyLabMembership.count({where:{accountId:accounts[1]}})).toBe(1);
  expect((await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(another)}})).usedAt).toBeNull();
 });
 it("reconciles counts and flags inconsistent records without exposing codes",async()=>{
  const used=await issueLabInvite(db,sessions[0]),revoked=await issueLabInvite(db,sessions[0]),expired=await issueLabInvite(db,sessions[0]),open=await issueLabInvite(db,sessions[0]);
  await redeemLabInvite(db,sessions[1],used);await revokeLabInvite(db,sessions[0],revoked);
  await db.passkeyLabInvite.update({where:{id:tokenHash(expired)},data:{expiresAt:new Date(0)}});
  const summary=await reconcileLabInvitations(db,sessions[0]);
  expect(summary).toMatchObject({issued:4,redeemed:1,revoked:1,expired:1,available:1,memberships:1,discrepancies:0});
  expect(JSON.stringify(summary)).not.toContain(open);
  await db.passkeyLabInvite.update({where:{id:tokenHash(open)},data:{usedAt:new Date()}});
  expect((await reconcileLabInvitations(db,sessions[0])).discrepancies).toBe(1);
  await expect(reconcileLabInvitations(db,"not-a-session")).rejects.toThrow("Sign in");
 });
 it("allows one fictional turn per active membership, with safe retries",async()=>{
  await expect(submitLabTurn(db,sessions[1],"First idea","request-1")).rejects.toThrow("active demo membership");
  const first=await issueLabInvite(db,sessions[0]),second=await issueLabInvite(db,sessions[0]);
  await redeemLabInvite(db,sessions[1],first);await redeemLabInvite(db,sessions[2],second);
  expect((await submitLabTurn(db,sessions[1],"First idea","request-1")).replayed).toBe(false);
  expect((await submitLabTurn(db,sessions[1],"First idea","request-1")).replayed).toBe(true);
  await expect(submitLabTurn(db,sessions[1],"Changed idea","request-1")).rejects.toThrow("different contribution");
  await expect(submitLabTurn(db,sessions[1],"Second idea","request-2")).rejects.toThrow("already used its turn");
  expect((await submitLabTurn(db,sessions[2],"Another account","request-3")).replayed).toBe(false);
  expect(await getLabTurn(db,sessions[1])).toEqual({body:"First idea"});
  await revokeLabMembership(db,sessions[1]);
  await expect(submitLabTurn(db,sessions[1],"First idea","request-1")).rejects.toThrow("active demo membership");
  expect(await getLabTurn(db,sessions[1])).toBeNull();
 });
 it("serializes concurrent turns across two sessions for one membership",async()=>{
  const code=await issueLabInvite(db,sessions[0]);await redeemLabInvite(db,sessions[1],code);
  const extra="d".repeat(43);await db.passkeyLabSession.create({data:{id:tokenHash(extra),accountId:accounts[1],expiresAt:new Date(Date.now()+60000)}});
  const outcomes=await Promise.allSettled([submitLabTurn(db,sessions[1],"First","request-1"),submitLabTurn(db,extra,"Second","request-2")]);
  expect(outcomes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  expect(await db.passkeyLabTurn.count()).toBe(1);
 });
 it("refuses invitation actions in production",async()=>{
  vi.stubEnv("NODE_ENV","production");
  try {await expect(issueLabInvite(db,sessions[0])).rejects.toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});
