import { afterAll,beforeAll,beforeEach,describe,expect,it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { enforceLabBudgets,LabBudgetError,spendLabBudget,workshopBudgetScope } from "../lib/lab-request-budget";
import { tokenHash } from "../lib/passkey-lab";
import { errorResponse } from "../lib/http";
const db=new PrismaClient();
beforeAll(()=>{
 if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw Error("Tests require an isolated humanland_test database.");
 process.env.DEMO_MODE="true";
});
beforeEach(async()=>{await db.labRequestBudget.deleteMany();await db.passkeyLabChallenge.deleteMany();await db.passkeyLabAccount.deleteMany()});
afterAll(async()=>{await db.labRequestBudget.deleteMany();await db.passkeyLabChallenge.deleteMany();await db.passkeyLabAccount.deleteMany();await db.$disconnect()});
describe("local lab traffic budgets",()=>{
 it("enforces a shared limit atomically under concurrent requests and resets an expired window",async()=>{
  const results=await Promise.allSettled(Array.from({length:12},()=>spendLabBudget(db,"test:shared",5,60)));
  expect(results.filter(x=>x.status==="fulfilled")).toHaveLength(5);
  expect(results.filter(x=>x.status==="rejected")).toHaveLength(7);
  const rejection=results.find(x=>x.status==="rejected");if(!rejection || rejection.status!=="rejected")throw Error("Missing rejection");
  expect(rejection.reason).toBeInstanceOf(LabBudgetError);
  const response=errorResponse(rejection.reason);expect(response.status).toBe(429);expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
  await db.labRequestBudget.update({where:{id:"test:shared"},data:{expiresAt:new Date(0)}});
  expect(await spendLabBudget(db,"test:shared",5,60)).toBe(1);
 });
 it("stores counter expiration in UTC even with a non-UTC database session",async()=>{
  for(const zone of ["America/Vancouver","Asia/Tokyo"]){
   await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT set_config('TimeZone',${zone},true)`;
    const id="timezone:"+zone;
    expect(await spendLabBudget(tx,id,2,60)).toBe(1);
    const row=await tx.labRequestBudget.findUniqueOrThrow({where:{id}});
    const remaining=row.expiresAt.getTime()-Date.now();
    expect(remaining).toBeGreaterThan(50000);expect(remaining).toBeLessThan(65000);
    expect(await spendLabBudget(tx,id,2,60)).toBe(2);
   });
  }
 });
 it("shares an account budget across sessions without trusting random session tokens",async()=>{
  const account=await db.passkeyLabAccount.create({data:{handle:"budgetdemo",credentialId:"budget-credential",publicKey:Buffer.from([1])}});
  const first="a".repeat(43),second="b".repeat(43),fake="c".repeat(43);
  await db.passkeyLabSession.createMany({data:[first,second].map(secret=>({id:tokenHash(secret),accountId:account.id,expiresAt:new Date(Date.now()+60000)}))});
  await enforceLabBudgets(db,first,"admission");await enforceLabBudgets(db,second,"admission");await enforceLabBudgets(db,fake,"admission");
  const accountBudget=await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:account:admission:${account.id}`}});
  expect(accountBudget.count).toBe(2);expect(await db.labRequestBudget.count({where:{id:{startsWith:"lab:account:"}}})).toBe(1);
  await db.labRequestBudget.update({where:{id:accountBudget.id},data:{count:60}});
  await expect(enforceLabBudgets(db,first,"admission")).rejects.toBeInstanceOf(LabBudgetError);
  expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:"lab:global:admission"}})).count).toBe(4);
  await db.labRequestBudget.update({where:{id:"lab:global:admission"},data:{count:300}});
  await expect(enforceLabBudgets(db,fake,"admission")).rejects.toBeInstanceOf(LabBudgetError);
  await enforceLabBudgets(db,first,"workshop");
  expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:account:workshop:${account.id}`}})).count).toBe(1);
 });
 it("isolates review traffic and creates workshop buckets only for active participants",async()=>{
  const account=await db.passkeyLabAccount.create({data:{handle:"scopedbudget",credentialId:"scoped-budget-credential",publicKey:Buffer.from([1])}});
  const outsider=await db.passkeyLabAccount.create({data:{handle:"outsidebudget",credentialId:"outside-budget-credential",publicKey:Buffer.from([2])}});
  const member=await db.member.create({data:{handle:"budget_member_"+account.id,displayName:"Fictional budget member"}});
  const outsiderMember=await db.member.create({data:{handle:"budget_member_"+outsider.id,displayName:"Fictional outside member"}});
  await db.passkeyLabMembership.createMany({data:[{accountId:account.id,memberId:member.id},{accountId:outsider.id,memberId:outsiderMember.id}]});
  const own="d".repeat(43),out="e".repeat(43);
  await db.passkeyLabSession.createMany({data:[{id:tokenHash(own),accountId:account.id,expiresAt:new Date(Date.now()+60000)},{id:tokenHash(out),accountId:outsider.id,expiresAt:new Date(Date.now()+60000)}]});
  const workshop=await db.workshop.create({data:{title:"Budget fixture",question:"What changes?",solving:"Fictional problem",needToKnow:"Known facts",success:"A result",passkeyLabWorkshop:{create:{}},members:{create:{memberId:member.id,role:"participant"}}}});
  try{
   expect(workshopBudgetScope("submit")).toBe("workshop");
   expect(workshopBudgetScope("checkpoint-verify")).toBe("checkpoint");
   await enforceLabBudgets(db,own,"checkpoint",workshop.id);
   await db.labRequestBudget.update({where:{id:`lab:account:checkpoint:${account.id}`},data:{count:12}});
   await expect(enforceLabBudgets(db,own,"checkpoint",workshop.id)).rejects.toBeInstanceOf(LabBudgetError);
   expect(workshopBudgetScope("moderation-appeal")).toBe("review");
   expect(workshopBudgetScope("challenge")).toBe("review");
   await enforceLabBudgets(db,own,"workshop",workshop.id);
   const key=`lab:workshop:workshop:${workshop.id}`;
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:key}})).count).toBe(1);
   await enforceLabBudgets(db,out,"workshop",workshop.id);
   await enforceLabBudgets(db,own,"workshop","fabricated-workshop");
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:key}})).count).toBe(1);
   expect(await db.labRequestBudget.count({where:{id:{startsWith:"lab:workshop:workshop:"}}})).toBe(1);
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:workshop:checkpoint:${workshop.id}`}})).count).toBe(1);
   await db.labRequestBudget.update({where:{id:key},data:{count:120}});
   await expect(enforceLabBudgets(db,own,"workshop",workshop.id)).rejects.toBeInstanceOf(LabBudgetError);
   await enforceLabBudgets(db,own,"review",workshop.id);
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:workshop:review:${workshop.id}`}})).count).toBe(1);
   await db.labRequestBudget.update({where:{id:"lab:global:workshop"},data:{count:300}});
   await expect(enforceLabBudgets(db,own,"workshop",workshop.id)).rejects.toBeInstanceOf(LabBudgetError);
   await enforceLabBudgets(db,own,"review",workshop.id);
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:workshop:review:${workshop.id}`}})).count).toBe(2);
   await db.passkeyLabMembership.update({where:{accountId:account.id},data:{revokedAt:new Date()}});
   await enforceLabBudgets(db,own,"review",workshop.id);
   expect((await db.labRequestBudget.findUniqueOrThrow({where:{id:`lab:workshop:review:${workshop.id}`}})).count).toBe(2);
  }finally{
   await db.workshop.delete({where:{id:workshop.id}});
   await db.passkeyLabMembership.deleteMany({where:{accountId:{in:[account.id,outsider.id]}}});
   await db.member.deleteMany({where:{id:{in:[member.id,outsiderMember.id]}}});
  }
 });
 it("prunes stale ephemeral records without removing active records or invitations",async()=>{
  const old=new Date(Date.now()-2*3600000),live=new Date(Date.now()+60000);
  const account=await db.passkeyLabAccount.create({data:{handle:"cleanupdemo",credentialId:"cleanup-credential",publicKey:Buffer.from([1])}});
  await db.passkeyLabChallenge.createMany({data:[{id:"old-challenge",purpose:"REGISTER",handle:"x",challenge:"old",expiresAt:old},{id:"live-challenge",purpose:"REGISTER",handle:"x",challenge:"live",expiresAt:live}]});
  await db.passkeyLabSession.createMany({data:[{id:"old-session",accountId:account.id,expiresAt:old},{id:"live-session",accountId:account.id,expiresAt:live}]});
  await db.passkeyLabRecoveryCode.create({data:{id:"old-recovery",accountId:account.id,expiresAt:old}});
  await db.passkeyLabInvite.create({data:{id:"expired-invite",issuedById:account.id,expiresAt:old}});
  await db.labRequestBudget.createMany({data:[{id:"lab:account:admission:old",count:1,expiresAt:old},{id:"lab:workshop:review:old",count:1,expiresAt:old}]});
  await enforceLabBudgets(db,undefined,"admission");
  expect(await db.passkeyLabChallenge.count()).toBe(1);expect(await db.passkeyLabSession.count()).toBe(1);
  expect(await db.passkeyLabRecoveryCode.count()).toBe(0);expect(await db.passkeyLabInvite.count()).toBe(1);
  expect(await db.labRequestBudget.findUnique({where:{id:"lab:account:admission:old"}})).toBeNull();
  expect(await db.labRequestBudget.findUnique({where:{id:"lab:workshop:review:old"}})).toBeNull();
 });
});
