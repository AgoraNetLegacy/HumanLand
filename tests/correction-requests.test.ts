import {randomBytes} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {afterAll,beforeAll,describe,it,expect} from "vitest";
import {tokenHash} from "../lib/passkey-lab";
import {inboxAction,loadInbox} from "../lib/inbox";

const db=new PrismaClient();
const tag=randomBytes(6).toString("hex"),workshopId="impact-"+tag;
const handle="a"+tag,other="b"+tag,secret=randomBytes(32).toString("base64url");
const second=randomBytes(32).toString("base64url");
const finding={workshopId,summary:"Nine more",dissent:"Recheck",nextStep:"Visit"};
const project={workshopId,sourceVersion:1,kind:"PLAN",institution:"Water",authority:"Charter",
  ruleChange:"Open gate",safeguards:"Check",evidence:"Audit",experiment:"Visit",metric:"Homes",
  direction:"MIN",target:"90",reviewOn:"2028-01-02"};
const open=(key?:string)=>loadInbox(db,secret,key);
const answer=(target:string,reason="The target still stands.")=>inboxAction(db,secret,
  {action:"assess-correction",target,handle,decision:"STANDS",reason});
let safe=false;
beforeAll(async()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||
    new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw Error("Isolated test database required.");
  process.env.DEMO_MODE="true";
  safe=true;
  for(const [id,session] of [[handle,secret],[other,second]]){
    await db.member.create({data:{id,handle:id,displayName:id}});
    await db.passkeyLabAccount.create({data:{handle:id,credentialId:id,publicKey:new Uint8Array([1]),
      sessions:{create:{id:tokenHash(session),expiresAt:new Date(Date.now()+3600000)}},
      membership:{create:{id,memberId:id}}}});
  }
  await db.workshop.create({data:{id:workshopId,title:"Trial",question:"Who?",solving:"Water",needToKnow:"Gate",
    success:"Open",passkeyLabWorkshop:{create:{}},members:{create:[handle,other].map(memberId=>({memberId,role:"participant"}))}}});
  await db.labFindingLink.createMany({data:[handle,other].map(membershipId=>({membershipId,workshopId,afterVersion:1}))});
  await db.finding.create({data:{...finding,version:1}});
  await db.labProjectEdition.create({data:{...project,version:1,publishedAt:new Date()}});
  await db.labProjectEdition.create({data:{...project,version:2,kind:"RESULT",observed:"72",resultNote:"Walking audit"}});
  await db.finding.create({data:{...finding,version:2,baseVersion:1,changeKind:"CORRECTION",changeNote:"Gate closed",reviewAt:new Date(),summary:"Eighteen more"}});
});
afterAll(async()=>{
  if(safe){
    await db.workshop.deleteMany({where:{id:workshopId}});
    await db.passkeyLabAccount.deleteMany({where:{handle:{in:[handle,other]}}});
    await db.member.deleteMany({where:{id:{in:[handle,other]}}});
  }
  await db.$disconnect();
});
describe("Private correction requests",()=>{
  it("uses one existing finding alert and one direct project review, excluding drafts",async()=>{
    const activity=(await open())!.activity;
    expect(activity.reviews).toHaveLength(2);
    expect(activity.inbox.filter(n=>n.href.includes("view=reviews"))).toHaveLength(2);
    expect(activity.reviews).toEqual((await open())!.activity.reviews);
    const key=activity.reviews[1].key;
    expect((await open(key))!.review?.project?.version).toBe(1);
    expect((await loadInbox(db,second,key))!.review).toBeNull();
    await expect(answer(key,"   ")).rejects.toThrow();
  });
  it("preserves the first private decision across concurrent retries and rejects a different answer",async()=>{
    const key=(await open())!.activity.reviews[1].key;
    await Promise.all([answer(key),answer(key)]);
    await expect(answer(key,"Changed")).rejects.toMatchObject({status:409});
    expect(await db.labCorrectionReview.count({where:{membershipId:handle,eventKey:key}})).toBe(1);
    const page=(await open(key))!;
    expect(page.review?.answer?.reason).toBe("The target still stands.");
    expect(page.activity.inbox.some(x=>x.key===key)).toBe(false);
    expect(JSON.stringify(await loadInbox(db,second))).not.toContain("The target still stands.");
    expect(await db.labProjectConsent.count({where:{edition:{workshopId}}})).toBe(0);
  });
  it("rechecks mutes, blocks, loss of membership and withdrawal on open and write",async()=>{
    const key=(await open())!.activity.reviews[0].key;
    async function unavailable(){
      const page=await open(key);
      expect(page?.review??null).toBeNull();
      expect(page?.activity.reviews??[]).toHaveLength(0);
      await expect(answer(key)).rejects.toThrow();
    }
    const where={workshopId,membershipId:handle};
    await db.labFindingLink.updateMany({where,data:{muted:true}});
    await unavailable();
    await db.labFindingLink.updateMany({where,data:{muted:false}});
    const edge={blockerId:other,blockedId:handle};
    await db.labMemberBlock.create({data:edge});
    await unavailable();
    await db.labMemberBlock.deleteMany({where:edge});
    await db.passkeyLabMembership.update({where:{id:handle},data:{revokedAt:new Date()}});
    await unavailable();
    await db.passkeyLabMembership.update({where:{id:handle},data:{revokedAt:null}});
    await db.finding.updateMany({where:{workshopId},data:{invalidatedAt:new Date()}});
    await unavailable();
    await db.finding.updateMany({where:{workshopId},data:{invalidatedAt:null}});
  });
  it("retires old requests on a newer finding without cascading through another revision",async()=>{
    const key=(await open())!.activity.reviews[0].key;
    await db.finding.create({data:{...finding,version:3,baseVersion:2,changeKind:"CORRECTION",changeNote:"Gate closed",reviewAt:new Date()}});
    try{
      expect((await open(key))!.review).toBeNull();
      expect((await open())!.activity.reviews).toHaveLength(1);
      await expect(answer(key)).rejects.toThrow();
    }finally{await db.finding.deleteMany({where:{workshopId,version:3}})}
  });
});
