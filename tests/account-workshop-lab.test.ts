import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { tokenHash } from "../lib/passkey-lab";
import { revokeLabMembership } from "../lib/invitation-lab";
import { createWorkshop } from "../lib/workshop";
import { createAccountWorkshop,addAccountWorkshopMember,submitAccountWorkshopContribution,advanceAccountWorkshop,getAccountWorkshop,listAccountWorkshops } from "../lib/account-workshop-lab";
const db=new PrismaClient(),sessions=["p".repeat(43),"q".repeat(43),"r".repeat(43)];
let accounts:string[]=[];
const frame={title:"Local test",question:"What should change?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable step"};
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw new Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 await db.contribution.deleteMany();await db.turnUse.deleteMany();await db.workshop.deleteMany();await db.passkeyLabAccount.deleteMany();await db.member.deleteMany();accounts=[];
 for(let i=0;i<3;i++){
  const a=await db.passkeyLabAccount.create({data:{handle:`labfixture${i}`,credentialId:`labcredential${i}`,publicKey:Buffer.from([i+1])}});
  await db.passkeyLabMembership.create({data:{accountId:a.id}});
  await db.passkeyLabSession.create({data:{id:tokenHash(sessions[i]),accountId:a.id,expiresAt:new Date(Date.now()+60000)}});accounts.push(a.id);
 }
});
afterAll(async()=>{await db.$disconnect()});
describe("account-backed fictional workshop",()=>{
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
 it("is disabled in production",async()=>{
  vi.stubEnv("NODE_ENV","production");
  try {await expect(createAccountWorkshop(db,sessions[0],frame)).rejects.toThrow("local demo mode")} finally {vi.unstubAllEnvs()}
 });
});
