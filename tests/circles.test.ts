import {createAccountWorkshop,getAccountWorkshop} from "../lib/account-workshop-lab";
import {beforeAll,afterAll,beforeEach,describe,it,expect} from "vitest";
import {PrismaClient} from "@prisma/client";
import {circleAction,circleDirectory,circleTemplate} from "../lib/circles";
import {examples} from "../lib/circle-topics.mjs";
import {tokenHash} from "../lib/passkey-lab";
import {revokeLabMembership} from "../lib/invitation-lab";

const db=new PrismaClient();
const first="i".repeat(43),second="j".repeat(43),pending="k".repeat(43);
const create={name:"Shared parks",starter:"Who looks after the paths?",topic:"Other",purpose:"Maintain local parks throughout winter."};
const ask="Who decides whether water is safe?";
function act(secret:string,action:string,extra:Record<string,unknown>={}) {
  return circleAction(db,secret,{handle:"circle_"+secret[0],action,circleId:"water",...extra});
}
beforeAll(()=>{
  if(process.env.NODE_ENV==="production" || !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).pathname!=="/humanland_test") throw new Error("Isolated test database required.");
  process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
  await db.labCircle.deleteMany();
  await db.passkeyLabAccount.deleteMany({where:{handle:{startsWith:"circle_"}}});
  for(const secret of [first,second,pending]) {
    const handle="circle_"+secret[0];
    const account=await db.passkeyLabAccount.create({data:{handle,credentialId:handle,publicKey:Buffer.from([1])}});
    if(secret!==pending)await db.passkeyLabMembership.create({data:{accountId:account.id}});
    await db.passkeyLabSession.create({data:{id:tokenHash(secret),accountId:account.id,expiresAt:new Date(Date.now()+60000)}});
  }
  await db.labCircle.createMany({data:examples.map(c=>({...c,nameKey:c.name.toLowerCase()}))});
});
afterAll(async()=>{await db.$disconnect()});

describe("Local circles",()=>{
  it("separates fictional examples from active member discovery and bounds formation",async()=>{
    const {id}=await act(first,"create",create);
    expect((await circleDirectory(db,first,id)).chosen?.joined).toBe(true);
    for(const secret of [undefined,pending]) {
      const view=await circleDirectory(db,secret,id);
      expect(view.items).toHaveLength(6);
      expect(view.chosen).toBeUndefined();
      expect(JSON.stringify(view)).not.toContain(create.name);
    }
    expect((await circleDirectory(db,second,id)).chosen?.joined).toBe(false);
    await expect(act(second,"create",{...create,name:"  SHARED   Parks  "})).rejects.toMatchObject({status:409});
    await expect(act(first,"create",{...create,topic:"unknown"})).rejects.toThrow("Choose a topic");
    await expect(act(first,"create",{...create,purpose:" "})).rejects.toThrow("Purpose");
    await act(first,"create",{...create,name:"Summer parks"});
    const racing=await Promise.allSettled(["Gardens","Trails"].map(name=>act(first,"create",{...create,name})));
    expect(racing.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  });
  it("keeps saves private and independent from joining or leaving",async()=>{
    await Promise.all([act(first,"save"),act(first,"join"),act(first,"join")]);
    expect(await db.labCircleLink.count()).toBe(1);
    expect((await circleDirectory(db,first,"water")).chosen).toMatchObject({joined:true,saved:true});
    expect((await circleDirectory(db,second,"water")).chosen).toMatchObject({joined:false,saved:false});
    await act(first,"ask",{question:ask});
    await act(first,"leave");
    expect((await circleDirectory(db,first,"water")).chosen).toMatchObject({joined:false,saved:true});
    await act(first,"join");
    await act(first,"unsave");
    const view=await circleDirectory(db,first,"water");
    expect(view.chosen).toMatchObject({joined:true,saved:false});
    expect(view.questions).toEqual([]);
    await act(first,"leave");
    expect(await db.labCircleLink.count()).toBe(0);
  });
  it("checks board and template access separately on each request",async()=>{
    await act(first,"join");
    await act(first,"ask",{question:ask});
    const {questions}=await circleDirectory(db,first,"water");
    const idea=questions[0].id;
    await act(second,"save");
    for(const secret of [undefined,second,pending]) {
      const view=await circleDirectory(db,secret,"water");
      expect(JSON.stringify(view)).not.toContain(ask);
      expect(JSON.stringify(view)).not.toContain("circle_i");
      await expect(circleTemplate(db,secret,"water",idea)).rejects.toMatchObject({status:403});
    }
    await expect(act(second,"ask",{question:ask})).rejects.toMatchObject({status:403});
    await act(second,"join");
    await act(second,"join",{circleId:"health"});
    await expect(circleTemplate(db,second,"health",idea)).rejects.toMatchObject({status:404});
    expect(await circleTemplate(db,second,"water",idea)).toEqual({title:"Water commons",question:ask});
    expect(await circleTemplate(db,second,"water")).toEqual({title:"Water commons",question:examples[0].starter});
    const view=await circleDirectory(db,second,"water");
    expect(view.questions).toEqual([{id:idea,text:ask,author:"circle_i"}]);
    expect(JSON.stringify(view)).not.toMatch(/membershipId|ownerId|accountId|workshopId|voteId|draftKey/i);
    await act(first,"ask",{question:"How often is the supply checked?"});
    expect((await circleDirectory(db,second,"water")).questions).toHaveLength(1);
    await act(first,"remove");
    await expect(circleTemplate(db,second,"water",idea)).rejects.toMatchObject({status:404});
  });
  it("copies the prompt without inviting the author, sharing the workshop or submitting under a changed account",async()=>{
    await act(first,"join");
    await act(first,"ask",{question:ask});
    await act(second,"join");
    const idea=(await circleDirectory(db,second,"water")).questions[0].id;
    const prompt=await circleTemplate(db,second,"water",idea);
    const frame={...prompt,solving:"Private frame marker",success:"A measured improvement",needToKnow:"A baseline",expectedHandle:"circle_j"};
    await expect(createAccountWorkshop(db,first,frame)).rejects.toMatchObject({status:409});
    const workshop=await createAccountWorkshop(db,second,frame);
    try {
      await expect(getAccountWorkshop(db,first,workshop.id)).rejects.toMatchObject({status:403});
      expect(JSON.stringify(await circleDirectory(db,first,"water"))).not.toContain(frame.solving);
      await act(first,"remove");
      expect((await getAccountWorkshop(db,second,workshop.id)).question).toBe(ask);
    } finally {await db.workshop.delete({where:{id:workshop.id}})}
  });
  it("rejects account switches, missing admission, expiration and revoked contributors",async()=>{
    await expect(act(first,"join",{handle:"circle_j"})).rejects.toMatchObject({status:409});
    await expect(act(pending,"join")).rejects.toMatchObject({status:403});
    await act(second,"join");
    await act(first,"join");
    await act(first,"ask",{question:ask});
    await revokeLabMembership(db,first);
    expect((await circleDirectory(db,second,"water")).questions).toEqual([]);
    await expect(act(first,"ask",{question:ask})).rejects.toMatchObject({status:403});
    await db.passkeyLabSession.update({where:{id:tokenHash(second)},data:{expiresAt:new Date(0)}});
    expect((await circleDirectory(db,second,"water")).active).toBe(false);
    await expect(act(second,"save")).rejects.toMatchObject({status:401});
  });
});
