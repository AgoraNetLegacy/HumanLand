import {PrismaClient} from "@prisma/client";
import {beforeAll,beforeEach,afterAll,it,expect} from "vitest";
import {circleAction,circleDirectory,circleTemplate} from "../lib/circles";
import {memberHome} from "../lib/member-profile";
import {tokenHash} from "../lib/passkey-lab";
import {revokeLabMembership} from "../lib/invitation-lab";
import {createAccountWorkshop,getAccountWorkshop,listAccountWorkshops,submitAccountWorkshopContribution} from "../lib/account-workshop-lab";
import {sendWorkshopInvitation,respondToInvitation,workshopInbox} from "../lib/workshop-invitations";

const db=new PrismaClient();
const secret=(i:number)=>String(i).repeat(43);
const name=(i:number)=>"peer_"+i;
const frame={title:"Fictional water board",question:"Private workshop question?",solving:"confidential frame marker",success:"One useful test",needToKnow:"Who measures it?"};
const charter={name:"Water committee",topic:"Water",purpose:"Care for fictional drinking water.",starter:"What would we test?"};
let workshopId:string,circleId:string;
const act=(i:number,action:string,fields:Record<string,unknown>={})=>circleAction(db,secret(i),{action,circleId,handle:name(i),...fields});
const view=(i:number)=>circleDirectory(db,secret(i),circleId);
const home=(i:number)=>memberHome(db,secret(i));
const invite=(i:number,action="invite")=>sendWorkshopInvitation(db,secret(1),workshopId,{expectedHandle:name(1),handle:name(i),action});
const inbox=(i:number)=>workshopInbox(db,secret(i),name(i));
const accept=(i:number,invitationId:string,action="accept-invite")=>respondToInvitation(db,secret(i),{expectedHandle:name(i),invitationId,action});
const question="What would the fictional lab measure?";
beforeAll(()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw Error("Isolated tests only");
  process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
  await db.workshop.deleteMany({where:{title:frame.title}});
  await db.passkeyLabAccount.deleteMany({where:{handle:{startsWith:"peer_"}}});
  await db.member.deleteMany({where:{displayName:{startsWith:"peer_"}}});
  for(const i of [1,2,3,4]){
    await db.passkeyLabAccount.create({data:{handle:name(i),credentialId:name(i),publicKey:Buffer.from([i]),
      membership:{create:{}},sessions:{create:{id:tokenHash(secret(i)),expiresAt:new Date(Date.now()+60000)}}}});
  }
  circleId=(await act(1,"create",charter)).id!;
  workshopId=(await createAccountWorkshop(db,secret(1),frame)).id;
});
afterAll(async()=>{await db.$disconnect()});

it("shows only the invitation preview and grants access to the intended account once",async()=>{
  await Promise.all([invite(2),invite(2)]);
  const list=await inbox(2);
  expect(list).toEqual([{id:expect.any(String),from:name(1),title:frame.title,expires:expect.any(String)}]);
  expect((await home(2))?.invitationCount).toBe(1);
  expect(JSON.stringify(await home(2))).not.toContain(frame.title);
  expect(await inbox(3)).toEqual([]);
  expect(await listAccountWorkshops(db,secret(2))).toEqual([]);
  await expect(getAccountWorkshop(db,secret(2),workshopId)).rejects.toMatchObject({status:403});
  const id=list[0].id;
  await expect(accept(3,id)).rejects.toMatchObject({status:409});
  await expect(respondToInvitation(db,secret(2),{expectedHandle:name(3),invitationId:id,action:"accept-invite"})).rejects.toThrow("Account changed");
  const race=await Promise.allSettled([accept(2,id),accept(2,id)]);
  expect(race.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect((await getAccountWorkshop(db,secret(2),workshopId)).role).toBe("participant");
  expect(await inbox(2)).toEqual([]);
});
it.each(["decline","withdraw","expired","revoked","started","blocked"])("rejects late acceptance after %s",async reason=>{
  await invite(2);
  const [{id}]=await inbox(2);
  if(reason==="decline"){
    await accept(2,id,"decline-invite");
    await invite(2);
  }
  if(reason==="withdraw")await invite(2,"withdraw-invite");
  if(reason==="expired")await db.labWorkshopInvitation.update({where:{id},data:{expiresAt:new Date(0)}});
  if(reason==="revoked")await revokeLabMembership(db,secret(1));
  if(reason==="started"){
    const w=await getAccountWorkshop(db,secret(1),workshopId);
    await submitAccountWorkshopContribution(db,secret(1),{workshopId,roundId:w.round!.id,body:"Private first idea",requestId:"invite-session-test"});
  }
  if(reason==="blocked"){
    await act(2,"join");await act(1,"ask",{question});
    await act(2,"block",{questionKey:(await view(2)).questions[0].id});
    await act(2,"unblock",{target:name(1)});
  }
  expect(await inbox(2)).toEqual([]);
  await expect(accept(2,id)).rejects.toMatchObject({status:409});
  expect(await listAccountWorkshops(db,secret(2))).toEqual([]);
});
it("versions the charter, refuses stale joins and keeps workshops private even from the steward",async()=>{
  await act(2,"join");
  await expect(act(2,"archive",{revision:1})).rejects.toMatchObject({status:403});
  const edit={revision:1,purpose:"Safeguard fictional wells.",rules:"State a measurable test for each proposal."};
  const results=await Promise.allSettled([act(1,"revise",edit),act(1,"revise",edit)]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect((await view(2)).history[0].purpose).toBe(charter.purpose);
  await expect(act(3,"join",{revision:1})).rejects.toMatchObject({status:409});
  await act(3,"join",{revision:2});
  const other=await createAccountWorkshop(db,secret(2),frame);
  await expect(getAccountWorkshop(db,secret(1),other.id)).rejects.toMatchObject({status:403});
  await act(1,"archive",{revision:2});
  await expect(act(3,"ask",{question})).rejects.toMatchObject({status:409});
  await expect(act(4,"join",{revision:2})).rejects.toMatchObject({status:409});
  await expect(circleTemplate(db,secret(3),circleId)).rejects.toMatchObject({status:403});
  expect((await getAccountWorkshop(db,secret(2),other.id)).title).toBe(frame.title);
  await act(3,"leave");
});
it("makes following explicit and drops stale, blocked, muted, removed and revoked questions",async()=>{
  await act(2,"join");await act(3,"join");await act(2,"ask",{question});
  expect((await home(3))?.feed).toEqual([]);
  await act(3,"follow");
  expect((await home(3))?.feed[0].text).toBe(question);
  const key=(await view(3)).questions[0].id;
  await act(2,"ask",{question:"Who verifies the revised measurements?"});
  await expect(circleTemplate(db,secret(3),circleId,key)).rejects.toMatchObject({status:404});
  await expect(act(3,"report",{questionKey:key,category:"Spam"})).rejects.toMatchObject({status:409});
  await act(3,"mute");
  expect((await home(3))?.feed).toEqual([]);
  await act(3,"unmute");await act(3,"follow");
  const latest=(await view(3)).questions[0].id;
  await act(3,"block",{questionKey:latest});
  expect((await home(3))?.feed).toEqual([]);
  await expect(circleTemplate(db,secret(3),circleId,latest)).rejects.toMatchObject({status:404});
  await act(3,"unblock",{target:name(2)});
  await act(2,"remove");
  expect((await home(3))?.feed).toEqual([]);
  await act(2,"ask",{question});
  await revokeLabMembership(db,secret(2));
  expect((await home(3))?.feed).toEqual([]);
  await act(3,"leave");
  expect((await home(3))?.muted).toContain(circleId);
});
it("separates reporter, author, reviewer and appeal reviewer even after archival",async()=>{
  await act(2,"join");await act(3,"join");await act(2,"ask",{question});
  const questionKey=(await view(3)).questions[0].id;
  await act(3,"report",{questionKey,category:"Spam"});
  const caseId=(await view(1)).reviews[0].id;
  const hide={caseId,decision:"Hide",reason:"Rule applies"};
  for(const i of [2,3])await expect(act(i,"decide",hide)).rejects.toMatchObject({status:409});
  await act(1,"decide",hide);
  expect(JSON.stringify(await view(3))).not.toContain(question);
  await expect(circleTemplate(db,secret(1),circleId,questionKey)).rejects.toMatchObject({status:404});
  await act(2,"appeal",{caseId,reason:"Context missing"});
  expect((await view(2)).reviews[0].waiting).toBe(true);
  await act(4,"join");
  await act(1,"archive",{revision:1});
  const restore={caseId,decision:"Restore",reason:"Rule misapplied"};
  for(const i of [1,2,3])await expect(act(i,"resolve",restore)).rejects.toMatchObject({status:409});
  await act(4,"resolve",restore);
  expect((await view(3)).questions[0].text).toBe(question);
  await act(2,"remove");
  expect((await view(4)).reviews).toEqual([]);
});

it("protects legacy handles and requires a volunteer before appointing a moderator",async()=>{
  await act(2,"join");await act(3,"join");await act(4,"join");
  expect((await view(2)).chosen?.steward).toBeNull();
  await act(1,"name-steward");
  expect((await view(2)).chosen?.steward).toBe(name(1));
  await expect(act(1,"appoint",{target:name(4)})).rejects.toMatchObject({status:409});
  await act(4,"volunteer");
  expect((await view(2)).reviewers).toEqual([]);
  await expect(act(2,"appoint",{target:name(4)})).rejects.toMatchObject({status:403});
  await act(1,"appoint",{target:name(4)});
  expect((await view(2)).reviewers).toEqual([{handle:name(4),appointed:true}]);
  await act(2,"ask",{question});
  await act(3,"follow");
  await act(3,"report",{questionKey:(await view(3)).questions[0].id,category:"Harassment"});
  const [review]=(await view(4)).reviews;
  expect(review.task).toBe("decide");
  await act(4,"decide",{caseId:review.id,decision:"Hide",reason:"Rule applies"});
  expect((await home(3))?.feed).toEqual([]);
  await act(2,"appeal",{caseId:review.id,reason:"Rule misapplied"});
  await act(1,"resolve",{caseId:review.id,decision:"Restore",reason:"Rule misapplied"});
  expect((await home(3))?.feed[0].text).toBe(question);
  await act(4,"leave");
  expect((await view(2)).reviewers).toEqual([]);
  await act(4,"join");
  expect((await view(4)).chosen?.reviewRole).toBe("MEMBER");
});
it("respects an expired session and revocation when responding",async()=>{
  await invite(2);await invite(3);
  const [a]=await inbox(2),[b]=await inbox(3);
  await db.passkeyLabSession.update({where:{id:tokenHash(secret(2))},data:{expiresAt:new Date(0)}});
  await revokeLabMembership(db,secret(3));
  await expect(accept(2,a.id)).rejects.toMatchObject({status:401});
  await expect(accept(3,b.id)).rejects.toMatchObject({status:403});
  expect(await db.workshopMember.count({where:{workshopId}})).toBe(1);
});
it("lets a recipient block an inviter without joining any circle or workshop",async()=>{
  await invite(2);
  const [{id}]=await inbox(2);
  await accept(2,id,"block-inviter");
  expect((await view(2)).blocked).toEqual([name(1)]);
  workshopId=(await createAccountWorkshop(db,secret(1),frame)).id;
  await invite(2);
  expect(await inbox(2)).toEqual([]);
  expect(await listAccountWorkshops(db,secret(2))).toEqual([]);
  await act(2,"unblock",{target:name(1)});
  await invite(2);
  expect(await inbox(2)).toHaveLength(1);
});
