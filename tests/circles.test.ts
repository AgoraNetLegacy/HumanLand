import {updateExplore} from "../lib/explore-home";
import {defaults,initialPreferences} from "../lib/explore";
import {memberHome,saveProfile} from "../lib/member-profile";
import {returnCircle,emptyProfile} from "../lib/profile-fields";
import {activateDemoMembership} from "../lib/invitation-lab";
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

describe("Private member home and optional profile",()=>{
  const fields={...emptyProfile,bio:"My fictional bio",avatar:"Tide",interests:["Water","Housing"]};
  const firstSave={handle:"circle_i",revision:null,profile:fields};
  it("activates once under concurrent requests, checks the session and honors revocation",async()=>{
    await expect(activateDemoMembership(db,pending,"circle_i")).rejects.toMatchObject({status:409});
    const results=await Promise.all([1,2].map(()=>activateDemoMembership(db,pending,"circle_k")));
    expect(results.map(r=>r.replayed).sort()).toEqual([false,true]);
    const links=await db.passkeyLabInvite.findMany({where:{issuedBy:{handle:"circle_k"}}});
    expect(links).toHaveLength(1);
    expect(links[0].usedAt).toBeTruthy();
    expect(links[0].membershipId).toBeTruthy();
    await revokeLabMembership(db,pending);
    await expect(activateDemoMembership(db,pending,"circle_k")).rejects.toMatchObject({status:403});
  });
  it("permits only local example destinations and leaves optional fields empty",async()=>{
    expect(returnCircle("water")?.name).toBe("Water commons");
    for(const value of ["//external.invalid","?c=water",["water"],"private",null])expect(returnCircle(value)).toBeUndefined();
    expect((await memberHome(db,first))?.profile).toEqual({...emptyProfile,revision:null});
    expect(await memberHome(db,pending)).toBeNull();
    expect(await memberHome(db,undefined)).toBeNull();
  });
  it("keeps Explore choices separate from shared interests and pins only public editions",async()=>{
    await act(first,"join");await act(second,"join");await act(first,"ask",{question:ask});
    const shared=await saveProfile(db,first,{...firstSave,profile:{...fields,shareInterests:true}});
    const filters={topics:["Energy","Education"],region:"Inland",newest:true};
    const account={handle:"circle_i",revision:null};
    const saved=await updateExplore(db,first,{...account,action:"filters",filters});
    expect(saved).toMatchObject(filters);
    expect((await memberHome(db,first))?.profile).toEqual(shared);
    expect((await memberHome(db,second))?.explore.preferences).toEqual(initialPreferences);
    const visible=(await circleDirectory(db,second,"water")).questions[0];
    expect(visible).toEqual({id:expect.any(String),author:"circle_i",text:ask,interests:fields.interests});
    const pin={...account,revision:saved.revision,action:"pin",issueId:"HL-WATER-0001",version:5};
    for(const patch of [{issueId:"private-workshop"},{version:999},{version:"5"},{version:0}])
      await expect(updateExplore(db,first,{...pin,...patch})).rejects.toMatchObject({status:400});
    const marked=await updateExplore(db,first,pin);
    expect(marked).toMatchObject({...filters,pinnedIssue:pin.issueId,pinnedVersion:5});
    const cleared=await updateExplore(db,first,{...account,action:"clear",revision:marked.revision});
    expect(cleared).toMatchObject({...defaults,pinnedIssue:pin.issueId,pinnedVersion:5});
    await expect(updateExplore(db,first,pin)).rejects.toMatchObject({status:409});
    await updateExplore(db,first,{...account,action:"unpin",revision:cleared.revision});
    const final=await memberHome(db,first);
    expect(final?.explore.preferences).toEqual({...initialPreferences,revision:expect.any(String)});
    expect(final?.profile).toEqual(shared);
  });
  it("rejects conflicting Explore writes, inactive accounts, account changes and invalid regions",async()=>{
    const request={handle:"circle_i",revision:null,action:"filters",filters:{...defaults,topics:["Energy"]}};
    await expect(updateExplore(db,pending,request)).rejects.toMatchObject({status:403});
    await expect(updateExplore(db,second,request)).rejects.toMatchObject({status:409});
    await expect(updateExplore(db,first,{...request,filters:{...defaults,region:"A precise street"}})).rejects.toMatchObject({status:400});
    const result=await Promise.allSettled([updateExplore(db,first,request),updateExplore(db,first,request)]);
    expect(result.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    await revokeLabMembership(db,first);
    await expect(updateExplore(db,first,request)).rejects.toMatchObject({status:403});
    await expect(updateExplore(db,undefined,request)).rejects.toMatchObject({status:401});
  });
  it("never exports unshared fields to peers and removes prior sharing on clear",async()=>{
    await act(first,"join");
    await act(second,"join");
    await act(first,"ask",{question:ask});
    const initial=await saveProfile(db,first,firstSave);
    const read=async()=> (await circleDirectory(db,second,"water")).questions[0];
    expect(Object.keys(await read()).sort()).toEqual(["author","id","text"]);
    const shared=await saveProfile(db,first,{...firstSave,revision:initial.revision,profile:{...fields,shareBio:true,shareAvatar:true}});
    expect(await read()).toEqual({author:"circle_i",id:expect.any(String),text:ask,avatar:"Tide",bio:fields.bio});
    expect((await memberHome(db,second))?.profile.interests).toEqual([]);
    const more=await saveProfile(db,first,{...firstSave,revision:shared.revision,profile:{...fields,shareInterests:true}});
    expect(await read()).toEqual({author:"circle_i",id:expect.any(String),text:ask,interests:fields.interests});
    await saveProfile(db,first,{...firstSave,revision:more.revision,profile:emptyProfile});
    await expect(saveProfile(db,first,{...firstSave,revision:more.revision,profile:shared})).rejects.toMatchObject({status:409});
    expect(Object.keys(await read()).sort()).toEqual(["author","id","text"]);
    expect((await memberHome(db,first))?.profile).toMatchObject(emptyProfile);
  });
  it("rejects malformed settings, stale tabs, expired sessions and inactive members",async()=>{
    for(const changes of [{avatar:"https://example.org/avatar"},{bio:"x".repeat(181)},{shareBio:"true"},
      {interests:["Water","Water"]},{interests:["invalid"]},{interests:[{}]}])
      await expect(saveProfile(db,first,{...firstSave,profile:{...fields,...changes}})).rejects.toMatchObject({status:400});
    await expect(saveProfile(db,second,firstSave)).rejects.toMatchObject({status:409});
    await expect(saveProfile(db,pending,firstSave)).rejects.toMatchObject({status:403});
    const results=await Promise.allSettled([1,2].map(()=>saveProfile(db,first,firstSave)));
    expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    await revokeLabMembership(db,first);
    expect(await memberHome(db,first)).toBeNull();
    await expect(saveProfile(db,first,firstSave)).rejects.toMatchObject({status:403});
    await db.passkeyLabSession.update({where:{id:tokenHash(second)},data:{expiresAt:new Date(0)}});
    expect(await memberHome(db,second)).toBeNull();
    await expect(saveProfile(db,second,firstSave)).rejects.toMatchObject({status:401});
  });
  it("shows the earliest unused private turn and personal saves to the owner only",async()=>{
    const frame={solving:"Private framing marker",success:"Measured",needToKnow:"What is known?",question:ask};
    await act(first,"save");
    const a=await createAccountWorkshop(db,first,{...frame,title:"Private workshop A"});
    const b=await createAccountWorkshop(db,first,{...frame,title:"Private workshop B"});
    try {
      await db.round.updateMany({where:{workshopId:b.id},data:{closesAt:new Date(Date.now()+600000)}});
      const me=await memberHome(db,first);
      expect(me?.turn?.id).toBe(b.id);
      expect(JSON.stringify(me)).not.toContain(frame.solving);
      expect(me?.circles[0]).toMatchObject({id:"water",saved:true,joined:false});
      expect(await memberHome(db,second)).toMatchObject({turn:null,circles:[]});
      const round=await db.round.findFirstOrThrow({where:{workshopId:b.id}});
      const member=await db.workshopMember.findFirstOrThrow({where:{workshopId:b.id}});
      await db.turnUse.create({data:{memberId:member.memberId,roundId:round.id,kind:round.kind,requestId:"fictional-profile-turn"}});
      expect((await memberHome(db,first))?.turn?.id).toBe(a.id);
      await db.round.updateMany({where:{workshopId:a.id},data:{closesAt:new Date(0)}});
      expect((await memberHome(db,first))?.turn).toBeNull();
    } finally {await db.workshop.deleteMany({where:{id:{in:[a.id,b.id]}}})}
  });
});

describe("Community value associations",()=>{
  it("keeps the foundational names and tags under server control",async()=>{
    for(const name of [" Unity ","JUSTICE","Ｆｒｅｅｄｏｍ"]){
      await expect(act(first,"create",{...create,name})).rejects.toThrow(/foundational Circle/);
    }
    for(const valueIds of ["hope",["hope","hope"],["unlisted"],null,["constructor"],[42]]){
      await expect(act(first,"create",{...create,valueIds})).rejects.toThrow(/listed value/);
    }
    await expect(act(first,"revise",{...create,revision:1,valueIds:["progress"]})).rejects.toMatchObject({status:403});
    expect(await db.labCircle.count()).toBe(examples.length);
  });
  it("versions tags under the same steward and revision lock and preserves private links",async()=>{
    const {id}=await act(first,"create",{...create,valueIds:["hope","harmony"]});
    const circleId=id!;
    const open=()=>circleDirectory(db,first,circleId);
    const original=(await open()).chosen!;
    expect(original.valueIds).toEqual(["harmony","hope"]);
    expect((await circleDirectory(db,undefined,circleId)).chosen).toBeUndefined();
    await act(second,"join",{circleId,revision:1});
    await act(second,"save",{circleId});
    const change={circleId,purpose:original.purpose,rules:original.rules,revision:1,valueIds:["unity"]};
    await expect(act(second,"revise",change)).rejects.toMatchObject({status:403});
    await expect(act(first,"revise",{...change,valueIds:["unknown"]})).rejects.toThrow(/listed value/);
    await act(first,"revise",change);
    await expect(act(first,"revise",change)).rejects.toMatchObject({status:409});
    expect((await open()).history[0].valueIds).toEqual(original.valueIds);
    await act(first,"revise",{circleId,purpose:"Maintain our paths all year.",rules:original.rules,revision:2});
    expect((await circleDirectory(db,second,circleId)).chosen).toMatchObject({valueIds:["unity"],joined:true,saved:true});
    expect((await memberHome(db,second))?.circles.find(c=>c.id===circleId)?.valueIds).toEqual(["unity"]);
    await act(first,"revise",{...change,revision:3,valueIds:[]});
    expect((await open()).chosen?.valueIds).toEqual([]);
  });
});
