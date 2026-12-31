import {projectCredential,checkedProjectAction} from "./project-presence";
import {loadInbox,inboxAction} from "../lib/inbox";
import {PrismaClient} from "@prisma/client";
import {afterAll,beforeAll,beforeEach,describe,expect,it} from "vitest";
import {tokenHash} from "../lib/passkey-lab";
import {revokeLabMembership} from "../lib/invitation-lab";
import {blockPeer} from "../lib/community-access";
import {projectWorkspace,projectAction,publishedProjects} from "../lib/institution-projects";
import {readPublicRecord} from "../lib/public-finding";
import {purgeExpiredCollaboration} from "../lib/project-retention.mjs";

const db=new PrismaClient();
const fixture=Array.from({length:8},(_,i)=>({handle:"partner"+i,secret:"intro_"+String(i).repeat(37)}));
const members:{id:string;memberId:string;accountId:string}[]=[];
const plan={kind:"PLAN",institution:"Library",ruleChange:"Open earlier",authority:"Board",
  evidence:"Hours survey",safeguards:"Retain weekend service",experiment:"Monday trial",
  target:"100",direction:"MIN",metric:"Visits",reviewOn:"2028-06-01"};
let id:string;
async function workshop(){
  const w=await db.workshop.create({data:{title:"Fictional hours",question:"How early?",solving:"PRIVATE_FRAME",
    needToKnow:"Hours",success:"Visits",passkeyLabWorkshop:{create:{}},
    members:{create:members.map(({memberId},i)=>({memberId,role:i===0?"facilitator":"participant"}))},
    findings:{create:{version:1,summary:"Access",dissent:"Staffing",nextStep:"Trial",
      projectEditions:{create:{...plan,version:1,publishedAt:new Date()}}}},
    projectVolunteers:{create:members.map(({id})=>({membershipId:id}))}
  }});
  return w.id;
}
beforeAll(()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")
    throw Error("Use the isolated fictional platform database.");
  process.env.DEMO_MODE="true";
});
async function cleanup(){
  if(!members.length)return;
  await db.labProjectReport.deleteMany({where:{subjectId:{in:members.map(m=>m.id)}}});
  await db.workshop.deleteMany({where:{members:{some:{memberId:{in:members.map(m=>m.memberId)}}}}});
  await db.passkeyLabAccount.deleteMany({where:{id:{in:members.map(m=>m.accountId)}}});
  await db.member.deleteMany({where:{id:{in:members.map(m=>m.memberId)}}});
  members.length=0;
}
beforeEach(async()=>{
  await cleanup();
  for(const {handle,secret} of fixture){
    const person=await db.member.create({data:{handle,displayName:handle}});
    const membership=await db.passkeyLabMembership.create({data:{member:{connect:{id:person.id}},
      account:{create:{handle,...projectCredential(secret),
        sessions:{create:{id:tokenHash(secret),expiresAt:new Date(Date.now()+300000)}}}}}});
    members.push({...membership,memberId:person.id});
  }
  id=await workshop();
});
afterAll(async()=>{try{await cleanup()}finally{await db.$disconnect()}});

async function read(i:number,w=id){
  return (await projectWorkspace(db,fixture[i].secret,w))?.current?.introductions;
}
function act(i:number,action:string,extra:Record<string,unknown>={},w=id){
  return checkedProjectAction(db,fixture[i].secret,{handle:fixture[i].handle,workshopId:w,
    action,baseVersion:1,sourceVersion:1,draftId:null,...extra});
}
async function enable(i:number,w=id){
  await act(i,"intro-enable",{key:null},w);
  return (await read(i,w))!.key!;
}
async function invitation(){
  const a=await enable(1),b=await enable(2);
  await act(1,"intro-request",{key:a,peerKey:b});
  const exchangeId=(await read(2))!.peers[0].exchangeId;
  const sender={key:a,peerKey:b,exchangeId},recipient={key:b,peerKey:a,exchangeId};
  return {sender,recipient};
}
async function opened(){
  const {sender,recipient}=await invitation();
  await act(2,"intro-accept",recipient);
  await act(1,"intro-note",{...sender,body:"PRIVATE_TRIAL_NOTE",position:1});
  return {sender,recipient};
}

describe("opt-in collaboration in one published project edition",()=>{
  it("only notifies the right participant, with no note preview, and removes the notice after a block",async()=>{
    const notices=async(i:number)=>(await loadInbox(db,fixture[i].secret))!.activity.inbox.filter(n=>n.kind==="collaboration");
    const {sender,recipient}=await invitation();
    expect(await notices(1)).toEqual([]);
    expect(await notices(0)).toEqual([]);
    expect(await notices(2)).toMatchObject([{label:"Review a volunteer introduction"}]);
    await act(2,"intro-accept",recipient);
    expect(await notices(2)).toEqual([]);
    expect(await notices(1)).toMatchObject([{label:"Introduction accepted"}]);
    await act(1,"intro-note",{...sender,position:1,body:"SENSITIVE_NOTE"});
    const [notice]=await notices(2);
    expect(notice).toMatchObject({label:"A project note is waiting",href:"/projects?w="+id+"#introductions"});
    expect(JSON.stringify(notice)).not.toMatch(/partner1|SENSITIVE_NOTE/);
    await inboxAction(db,fixture[2].secret,{handle:"partner2",action:"read",target:notice.key});
    expect((await notices(2))[0].read).toBe(true);
    await act(1,"intro-block",sender);
    expect(await notices(2)).toEqual([]);
    await expect(inboxAction(db,fixture[2].secret,{handle:"partner2",action:"clear",target:notice.key})).rejects.toThrow("available");
  });
  it("never treats volunteering, membership or a crossed request as acceptance",async()=>{
    expect(await read(1)).toEqual({key:null,peers:[]});
    const a=await enable(1);
    expect((await read(1))?.peers).toEqual([]);
    const b=await enable(2);
    await expect(act(1,"intro-request",{key:a,peerKey:b,body:"unsolicited"})).rejects.toThrow("accepted");
    const requests=await Promise.allSettled([act(1,"intro-request",{key:a,peerKey:b}),act(2,"intro-request",{key:b,peerKey:a})]);
    expect(requests.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    expect(await db.labProjectExchange.count({where:{workshopId:id}})).toBe(1);
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
    expect([(await read(1))?.peers[0].status,(await read(2))?.peers[0].status].sort()).toEqual(["incoming","requested"]);
  });
  it("declines silently and prevents the same pair retrying through another project",async()=>{
    const {sender,recipient}=await invitation();
    const before=await read(1);
    await expect(act(1,"intro-accept",sender)).rejects.toThrow();
    await expect(act(1,"intro-note",{...sender,position:1,body:"early"})).rejects.toThrow();
    await act(2,"intro-decline",recipient);
    expect(await read(1)).toEqual(before);
    expect((await read(2))?.peers[0].status).toBe("cooldown");
    await expect(act(2,"intro-accept",recipient)).rejects.toThrow();
    await expect(act(1,"intro-request",sender)).rejects.toThrow();
    const other=await workshop();
    const key=await enable(1,other),peerKey=await enable(2,other);
    await expect(act(1,"intro-request",{key,peerKey},other)).rejects.toThrow();
    await act(1,"intro-end",sender);
  });
  it("can report and block an invitation without joining or sending any text",async()=>{
    const {recipient}=await invitation();
    await expect(act(2,"intro-report",{...recipient,reason:"OTHER"})).rejects.toThrow();
    await act(2,"intro-report",{...recipient,reason:"PRESSURE"});
    expect(await db.labProjectReport.findFirst({where:{subjectId:members[1].id}})).toMatchObject({subjectId:members[1].id,reason:"PRESSURE",excerpt:null});
    expect(await db.labMemberBlock.count({where:{blockerId:members[2].id,blockedId:members[1].id}})).toBe(1);
    expect((await read(1))?.peers).toEqual([]);
    await expect(act(2,"intro-accept",recipient)).rejects.toThrow();
    await db.labMemberBlock.deleteMany({where:{blockerId:members[2].id,blockedId:members[1].id}});
    expect((await read(2))?.peers[0].status).toBe("cooldown");
  });
  it("scopes notes to two volunteers, checks switched sessions, and sends only a deliberately selected excerpt to review",async()=>{
    const {sender,recipient}=await opened();
    expect((await read(2))?.peers[0].notes).toEqual([{position:1,body:"PRIVATE_TRIAL_NOTE",mine:false}]);
    const other=await workshop();
    const key=await enable(0);
    await expect(act(0,"intro-note",{...recipient,key,position:2,body:"third party"})).rejects.toThrow();
    await expect(act(1,"intro-note",{...sender,handle:"partner2",position:2,body:"test"})).rejects.toThrow("Account changed");
    await expect(act(2,"intro-note",{...recipient,position:2,body:"wrong workshop"},other)).rejects.toThrow();
    await act(2,"intro-note",{...recipient,position:2,body:"PRIVATE_SECOND_NOTE"});
    const projections=[await projectWorkspace(db,fixture[0].secret,id),await publishedProjects(db,id),
      await publishedProjects(db),await readPublicRecord(db,id),await projectWorkspace(db,fixture[2].secret,other)];
    expect(JSON.stringify(projections)).not.toMatch(/PRIVATE_TRIAL_NOTE|PRIVATE_SECOND_NOTE/);
    await expect(act(2,"intro-report",{...recipient,reason:"SPAM",position:2})).rejects.toThrow();
    await act(2,"intro-report",{...recipient,reason:"PRIVACY",position:1});
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
    const report=await db.labProjectReport.findFirst({where:{subjectId:members[1].id}});
    expect(report).toMatchObject({reason:"PRIVACY",excerpt:"PRIVATE_TRIAL_NOTE"});
    expect(JSON.stringify(report)).not.toContain("PRIVATE_SECOND_NOTE");
    await db.labProjectReport.updateMany({where:{subjectId:members[1].id},data:{createdAt:new Date(0),expiresAt:new Date(1)}});
    await purgeExpiredCollaboration(db);
    expect(await db.labProjectReport.count({where:{subjectId:members[1].id}})).toBe(0);
  });
  it("allows one turn at a time, bounds text and keeps safety controls available once all ten turns are used",async()=>{
    const {sender,recipient}=await opened();
    await expect(act(1,"intro-note",{...sender,body:"again",position:2})).rejects.toThrow();
    for(const body of ["  ","x".repeat(281)])await expect(act(2,"intro-note",{...recipient,body,position:2})).rejects.toThrow();
    const results=await Promise.allSettled([1,2].map(()=>act(2,"intro-note",{...recipient,body:"reply",position:2})));
    expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    for(let i=3;i<=10;i++)await act(i%2?1:2,"intro-note",{...(i%2?sender:recipient),position:i,body:"test "+i});
    await expect(act(1,"intro-note",{...sender,position:11,body:"overflow"})).rejects.toThrow();
    expect((await read(1))?.peers[0].notes.map(n=>n.position)).toEqual([1,2,3,4,5,6,7,8,9,10]);
    await act(2,"intro-end",recipient);
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
  });
  it.each(["withdraw","intro-disable","intro-block","revoke","circle-block","publish"])("erases notes on %s and prevents stale writes",async change=>{
    const {sender,recipient}=await opened();
    if(change==="revoke")await revokeLabMembership(db,fixture[1].secret);
    else if(change==="circle-block")await db.$transaction(tx=>blockPeer(tx,members[1].id,members[2].id));
    else if(change==="publish"){
      await act(0,"prepare",{kind:"RESULT",observed:"70",resultNote:"A holiday"});
      const draftId=(await db.labProjectEdition.findFirstOrThrow({where:{workshopId:id,publishedAt:null}})).id;
      for(let i=0;i<fixture.length;i++)await act(i,"approve",{draftId});
      await act(0,"publish",{draftId});
      expect(await read(1)).toEqual({key:null,peers:[]});
    }else await act(1,change,sender);
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
    expect(JSON.stringify(await read(2))).not.toContain("PRIVATE_TRIAL_NOTE");
    await expect(act(2,"intro-note",{...recipient,body:"retry",position:2})).rejects.toThrow();
  });
  it("rejects expired, pending and guest sessions, and hides conversations during a source pause",async()=>{
    const {recipient}=await opened();
    expect(await projectWorkspace(db,undefined,id)).toBeNull();
    await db.passkeyLabMembership.delete({where:{id:members[3].id}});
    expect(await projectWorkspace(db,fixture[3].secret,id)).toBeNull();
    await expect(act(3,"intro-accept",recipient)).rejects.toThrow();
    await db.passkeyLabSession.update({where:{id:tokenHash(fixture[1].secret)},data:{expiresAt:new Date(0)}});
    expect(await read(1)).toBeUndefined();
    await db.finding.updateMany({where:{workshopId:id},data:{invalidatedAt:new Date()}});
    expect(await read(2)).toBeNull();
    await expect(act(2,"intro-note",{...recipient,position:2,body:"paused"})).rejects.toThrow("changed");
  });
  it("enforces expiry on read even before purge, then cascades note deletion",async()=>{
    const {recipient}=await opened();
    await db.labProjectExchange.updateMany({where:{workshopId:id},data:{createdAt:new Date(0),expiresAt:new Date(1)}});
    expect((await read(2))?.peers[0].notes).toEqual([]);
    await expect(act(2,"intro-note",{...recipient,position:2,body:"expired"})).rejects.toThrow();
    await purgeExpiredCollaboration(db);
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
    expect(await db.labProjectExchange.count({where:{workshopId:id}})).toBe(0);
  });
  it("rechecks opt-in after withdrawal and never reopens a prior exchange",async()=>{
    const {sender}=await opened();
    await act(2,"withdraw");
    await act(2,"volunteer");
    expect(await read(2)).toEqual({key:null,peers:[]});
    const next=await enable(2);
    expect(next).not.toBe(sender.peerKey);
    await expect(act(1,"intro-request",sender)).rejects.toThrow("unavailable");
    expect((await read(1))?.peers[0]).toMatchObject({status:"cooldown",notes:[]});
  });
  it("limits outgoing requests across projects including cancelled requests",async()=>{
    const key=await enable(1);
    for(let i=2;i<=4;i++){
      const peerKey=await enable(i);
      await act(1,"intro-request",{key,peerKey});
      const exchangeId=(await read(1))?.peers.find(p=>p.key===peerKey)?.exchangeId;
      await act(1,"intro-end",{key,peerKey,exchangeId});
    }
    const other=await workshop();
    await expect(act(1,"intro-request",{key:await enable(1,other),peerKey:await enable(5,other)},other)).rejects.toMatchObject({status:429});
  });
  it("caps incoming requests and serializes a block with a concurrent reply",async()=>{
    const {recipient}=await opened();
    for(let i=3;i<=6;i++)await act(i,"intro-request",{key:await enable(i),peerKey:recipient.key});
    await expect(act(7,"intro-request",{key:await enable(7),peerKey:recipient.key})).rejects.toThrow("unavailable");
    const writes=await Promise.allSettled([
      act(2,"intro-note",{...recipient,position:2,body:"last"}),
      db.$transaction(tx=>blockPeer(tx,members[1].id,members[2].id))
    ]);
    expect(writes[1].status).toBe("fulfilled");
    expect(await db.labProjectNote.count({where:{exchange:{workshopId:id}}})).toBe(0);
  });
});
