import { afterAll,afterEach,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { recordAttendance,issueLabInvite,redeemLabInvite,revokeLabInvite,revokeLabMembership,reconcileLabInvitations,submitLabTurn,getLabTurn } from "../lib/invitation-lab";
import { prepareWitnessedCohort,releaseWitnessedCohort,createCohort,closeCohort,cancelCohortSlot } from "../lib/cohort-lab.mjs";
import { startLabRegistration,tokenHash } from "../lib/passkey-lab";
const db=new PrismaClient();
const sessions=["a".repeat(43),"b".repeat(43),"c".repeat(43)];
let accounts:string[]=[];
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 await db.passkeyLabInvite.deleteMany();await db.labAdmissionCohort.deleteMany();await db.passkeyLabSession.deleteMany();await db.passkeyLabMembership.deleteMany();await db.passkeyLabAccount.deleteMany();
 accounts=[];
 for(let i=0;i<3;i++){
  const account=await db.passkeyLabAccount.create({data:{handle:`fixture${i}`,credentialId:`credential${i}`,publicKey:Buffer.from([i+1])}});
  await db.passkeyLabSession.create({data:{id:tokenHash(sessions[i]),accountId:account.id,expiresAt:new Date(Date.now()+60000)}});
  accounts.push(account.id);
 }
});
afterEach(async()=>{if(await db.labAdmissionCohort.count()){await db.passkeyLabInvite.deleteMany();await db.passkeyLabMembership.deleteMany();await db.labAdmissionCohort.deleteMany()}});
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

describe("bounded fictional cohort",()=>{
 it("seals exactly the declared slots, stores only hashes and blocks self-issuance and resealing",async()=>{
  await expect(createCohort(db,0)).rejects.toThrow("capacity");
  await expect(createCohort(db,101)).rejects.toThrow("capacity");
  const codes=await createCohort(db,2);
  expect(codes.map(c=>c.slot)).toEqual([1,2]);
  const rows=await db.passkeyLabInvite.findMany();
  expect(rows).toHaveLength(2);
  for(const {code,slot} of codes){
   expect(rows).toContainEqual(expect.objectContaining({id:tokenHash(code),slot,issuedById:null}));
   expect(JSON.stringify(rows)).not.toContain(code);
  }
  await expect(createCohort(db,1)).rejects.toThrow("already been sealed");
  await expect(issueLabInvite(db,sessions[0])).rejects.toThrow("self-issued");
  expect(await reconcileLabInvitations(db,sessions[0])).toMatchObject({issued:2,available:2,cohort:{capacity:2,closed:false},discrepancies:0});
 });
 it("refuses sealing after legacy issuance or redemption",async()=>{
  const code=await issueLabInvite(db,sessions[0]);
  await expect(createCohort(db,1)).rejects.toThrow("fresh fictional database");
  await redeemLabInvite(db,sessions[1],code);
  await expect(createCohort(db,1)).rejects.toThrow("fresh fictional database");
 });
 it("cannot race sealing with legacy issuance",async()=>{
  const results=await Promise.allSettled([createCohort(db,2),issueLabInvite(db,sessions[0])]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const cohort=await db.labAdmissionCohort.findFirst();
  expect(await db.passkeyLabInvite.count()).toBe(cohort?2:1);
 });
 it("permits just one account per numbered code and gates turns on membership",async()=>{
  const [{code}]=await createCohort(db,1);
  const results=await Promise.allSettled([redeemLabInvite(db,sessions[0],code),redeemLabInvite(db,sessions[1],code)]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const winner=results[0].status==="fulfilled"?sessions[0]:sessions[1];
  expect(await db.passkeyLabMembership.count()).toBe(1);
  await expect(submitLabTurn(db,sessions[2],"Not admitted","request-1")).rejects.toThrow("active demo membership");
  expect(await submitLabTurn(db,winner,"Admitted fictional turn","request-2")).toEqual({replayed:false});
  await expect(cancelCohortSlot(db,1)).rejects.toThrow("redeemed");
  await expect(revokeLabInvite(db,winner,code)).rejects.toThrow("not found");
 });
 it("cancels slots without replacement and closes all remaining enrollment",async()=>{
  const [a,b,c]=await createCohort(db,3);
  await redeemLabInvite(db,sessions[0],a.code);
  await cancelCohortSlot(db,b.slot);
  await expect(redeemLabInvite(db,sessions[1],b.code)).rejects.toThrow("invalid or expired");
  await closeCohort(db);await closeCohort(db);
  await expect(redeemLabInvite(db,sessions[1],c.code)).rejects.toThrow("enrollment is closed");
  expect((await redeemLabInvite(db,sessions[0],a.code)).replayed).toBe(true);
  await expect(createCohort(db,1)).rejects.toThrow("already been sealed");
  expect(await reconcileLabInvitations(db,sessions[2])).toMatchObject({issued:3,redeemed:1,revoked:1,available:0,closed:1,cohort:{capacity:3,closed:true},discrepancies:0});
 });
 it("serializes cancellation with redemption",async()=>{
  const [a]=await createCohort(db,1);
  const results=await Promise.allSettled([cancelCohortSlot(db,a.slot),redeemLabInvite(db,sessions[0],a.code)]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const invite=await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(a.code)}});
  expect(Boolean(invite.usedAt)).not.toBe(Boolean(invite.revokedAt));
 });
 it("does not allow revoked membership to occupy another slot",async()=>{
  const [a,b]=await createCohort(db,2);
  await redeemLabInvite(db,sessions[0],a.code);await revokeLabMembership(db,sessions[0]);
  await expect(redeemLabInvite(db,sessions[0],b.code)).rejects.toThrow("already has");
  expect((await db.passkeyLabInvite.findUniqueOrThrow({where:{id:tokenHash(b.code)}})).usedAt).toBeNull();
 });
 it("refuses local organizer actions in production",async()=>{
  vi.stubEnv("NODE_ENV","production");
  try{await expect(createCohort(db,1)).rejects.toThrow("local demo mode")}finally{vi.unstubAllEnvs()}
 });
});

describe("two-account fictional witness review",()=>{
 const prepare=()=>prepareWitnessedCohort(db,3,["fixture0","fixture1"]);
 const submit=(i:number,count:unknown)=>recordAttendance(db,sessions[i],count);

 it("requires distinct registered accounts and never issues on preparation",async()=>{
  await expect(prepareWitnessedCohort(db,3,["fixture0","fixture0"])).rejects.toThrow("different");
  await expect(prepareWitnessedCohort(db,3,["fixture0","missing"])).rejects.toThrow("registered");
  await expect(prepareWitnessedCohort(db,0,["fixture0","fixture1"])).rejects.toThrow("capacity");
  await prepare();
  await expect(createCohort(db,3)).rejects.toThrow("sealed");
  await expect(issueLabInvite(db,sessions[2])).rejects.toThrow("self-issued");
  await expect(startLabRegistration(db,"other","demo_"+"x".repeat(32))).rejects.toThrow("on hold");
  await expect(redeemLabInvite(db,sessions[2],"demo_"+"x".repeat(32))).rejects.toThrow("on hold");
  await expect(releaseWitnessedCohort(db)).rejects.toThrow("pending");
  expect(await db.passkeyLabInvite.count()).toBe(0);
 });
 it("protects the target and other reports, rejects outsiders and freezes the first count",async()=>{
  await prepare();
  await expect(recordAttendance(db,"invalid",3)).rejects.toThrow("Sign in");
  await expect(submit(2,3)).rejects.toThrow("assigned");
  for(const value of ["3",false,null,1.5,-1,101,NaN])await expect(submit(0,value)).rejects.toThrow("whole number");
  const both=await Promise.all([submit(0,0),submit(0,0)]);
  expect(both.map(v=>v.replayed).sort()).toEqual([false,true]);
  await expect(submit(0,3)).rejects.toThrow("cannot be changed");
  expect(await reconcileLabInvitations(db,sessions[0])).toMatchObject({witness:{observed:0}});
  for(const i of [1,2]){
   const summary=await reconcileLabInvitations(db,sessions[i]);
   expect(summary).toMatchObject({cohort:{capacity:null},issued:0,available:0,discrepancies:0,held:true});
   expect(summary.witness).toEqual(i===1?{observed:null}:null);
   for(const id of accounts)expect(JSON.stringify(summary)).not.toContain(id);
  }
  await expect(releaseWitnessedCohort(db)).rejects.toThrow("pending");
 });
 it.each([[2,3],[2,2]])("keeps disputed counts %i and %i sealed even when both report the same wrong count",async(a,b)=>{
  await prepare();
  await Promise.all([submit(0,a),submit(1,b)]);
  await expect(releaseWitnessedCohort(db)).rejects.toThrow("disputed");
  await expect(prepare()).rejects.toThrow("sealed");
  expect(await db.passkeyLabInvite.count()).toBe(0);
 });
 it("releases exactly once under contention, with participant and witness roles separated",async()=>{
  await prepare();
  await Promise.all([submit(0,3),submit(1,3)]);
  const results=await Promise.allSettled([releaseWitnessedCohort(db),releaseWitnessedCohort(db)]);
  const successes=results.flatMap(r=>r.status==="fulfilled"?[r.value]:[]);
  expect(successes).toHaveLength(1);
  const codes=successes[0];
  expect(codes.map(x=>x.slot)).toEqual([1,2,3]);
  const stored=await db.passkeyLabInvite.findMany();
  expect(stored).toHaveLength(3);
  for(const {code} of codes)expect(JSON.stringify(stored)).not.toContain(code);
  for(const i of [0,1])await expect(redeemLabInvite(db,sessions[i],codes[0].code)).rejects.toThrow("cannot claim");
  await redeemLabInvite(db,sessions[2],codes[0].code);
  expect(await reconcileLabInvitations(db,sessions[2])).toMatchObject({cohort:{capacity:3},held:false,witness:null,issued:3,available:2,redeemed:1,discrepancies:0});
 });
 it("closes before release and cannot be overridden by later reports",async()=>{
  await prepare();
  await submit(0,3);
  await closeCohort(db);
  await expect(submit(1,3)).rejects.toThrow("closed");
  await expect(releaseWitnessedCohort(db)).rejects.toThrow("closed");
  expect(await db.passkeyLabInvite.count()).toBe(0);
 });
});
