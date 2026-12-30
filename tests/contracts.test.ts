import {beforeAll,beforeEach,afterAll,expect,it} from "vitest";
import {randomBytes} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {checkedProjectAction,confirmProjectAction,projectCredential} from "./project-presence";
import {tokenHash} from "../lib/passkey-lab";
import {contractWorkspace,publicContracts} from "../lib/contracts";
import {projectAction} from "../lib/institution-projects";
import {contractActions} from "../lib/contract-actions";
import {protectedDecision} from "../lib/decision-policy";
import {exampleOne,exampleTwo,parseTerms,differences} from "../lib/contract-terms";
import {gamblingTopic as topic} from "../lib/investigations/gambling";
import {readPublicRecord} from "../lib/public-finding";
const db=new PrismaClient();
const tag=randomBytes(5).toString("hex"),workshopId="terms-"+tag;
const handles=["a","b","c"].map(x=>x+tag),secrets=handles.map(()=>randomBytes(32).toString("base64url"));
const terms={...exampleOne,reviewOn:"2099-01-01"},updated={...exampleTwo,reviewOn:"2099-02-01"};
const read=async(i=0)=>(await contractWorkspace(db,secrets[i],workshopId))?.current;
const publicRead=()=>publicContracts(db,workshopId);
async function payload(action:string,i=0,extra:Record<string,unknown>={}){
  const current=(await read())!;
  return {action:"contract-"+action,workshopId,handle:handles[i],sourceVersion:current.source.version,
    revisionId:current.latest?.id??null,sequence:current.latest?.sequence??0,state:current.latest?.state??"empty",...extra};
}
const act=async(action:string,i=0,extra:Record<string,unknown>={})=>
  checkedProjectAction(db,secrets[i],await payload(action,i,extra));
const propose=(proposal=terms)=>act("propose",0,{terms:proposal,topic});
const publish=()=>act("publish",0,{publicTextConfirmed:true});
let safe=false;
beforeAll(async()=>{
  if(process.env.NODE_ENV==="production"||new URL(process.env.DATABASE_URL!).pathname!=="/humanland_test")throw Error("Isolated database only");
  process.env.DEMO_MODE="true";safe=true;
  for(const [i,handle] of handles.entries()){
    await db.member.create({data:{id:handle,displayName:handle,handle}});
    await db.passkeyLabAccount.create({data:{handle,...projectCredential(secrets[i]),
      sessions:{create:{id:tokenHash(secrets[i]),expiresAt:new Date(Date.now()+3600000)}},
      membership:{create:{id:handle,memberId:handle}}}});
  }
});
beforeEach(async()=>{
  await db.workshop.deleteMany({where:{id:workshopId}});
  await db.passkeyLabMembership.updateMany({where:{id:{in:handles}},data:{revokedAt:null}});
  await db.workshop.create({data:{id:workshopId,title:"Budget trial",question:"What could change?",
    solving:"Continuity",success:"Access",needToKnow:"Cost",passkeyLabWorkshop:{create:{}},
    members:{create:handles.slice(0,2).map((memberId,i)=>({memberId,role:i?"participant":"facilitator"}))},
    findings:{create:{version:1,summary:"Trace funding",dissent:"Check the cost",nextStep:"Trial"}}}});
});
afterAll(async()=>{
  if(safe){
    await db.workshop.deleteMany({where:{id:workshopId}});
    await db.passkeyLabAccount.deleteMany({where:{handle:{in:handles}}});
    await db.member.deleteMany({where:{id:{in:handles}}});
  }
  await db.$disconnect();
});

it("protects every contract action with an independent, scoped decision check",async()=>{
  for(const action of contractActions){
    expect(protectedDecision("project",action)).toBe(true);
    const input=await payload(action.slice(9),0,{topic,terms});
    await expect(projectAction(db,secrets[0],input)).rejects.toMatchObject({status:428});
  }
  expect(await read(2)).toBeUndefined();
  expect(await contractWorkspace(db,undefined,workshopId)).toBeNull();
  const outsider=await payload("propose",2,{topic,terms});
  await expect(checkedProjectAction(db,secrets[2],outsider)).rejects.toMatchObject({status:403});

  await expect(act("propose",0,{topic:"question-invented",terms})).rejects.toThrow();
  await expect(propose({...terms,reviewOn:"2000-02-01"})).rejects.toThrow();
  expect((await read())?.latest).toBeNull();
  expect(parseTerms({...terms,evidence:" "})).toBeNull();
  expect(parseTerms({...terms,reviewOn:"2099-02-29"})).toBeNull();
  expect(parseTerms({...terms,extra:"no"})).toBeNull();
});

it("accepts the confirmed proposal text only once",async()=>{
  const original=await payload("propose",0,{terms,topic});
  await confirmProjectAction(db,secrets[0],original);
  await expect(projectAction(db,secrets[0],{...original,terms:updated})).rejects.toMatchObject({status:428});
  expect((await read())?.latest).toBeNull();
  await projectAction(db,secrets[0],original);
  await expect(projectAction(db,secrets[0],original)).rejects.toMatchObject({status:428});
  expect((await read())?.latest).toMatchObject({revision:1,terms});
});

it("keeps objections private, rejects stale reviews and starts a new round on revision",async()=>{
  const finding=await readPublicRecord(db,workshopId);
  await propose();
  expect(await publicRead()).toEqual([]);
  const stale=await payload("request",1,{field:"scope",reason:"clarify"});
  await act("request",1,{field:"evidence",reason:"missing"});
  await expect(checkedProjectAction(db,secrets[1],stale)).rejects.toMatchObject({status:409});
  expect((await read())?.latest?.requests).toHaveLength(1);
  await expect(act("publish")).rejects.toThrow("Confirm");
  await expect(propose({...terms,change:"Only a new reason"})).rejects.toThrow();
  await propose(updated);
  const current=(await read())!;
  expect(current.latest).toMatchObject({revision:2,requests:[],sequence:0});
  expect(current.previous!.requests).toEqual([{field:"Evidence, sources and limits",reason:"Include an affected group"}]);
  expect(differences(current.previous!.terms,current.latest!.terms)).toContain("duties");
  await expect(act("publish",1,{publicTextConfirmed:true})).rejects.toMatchObject({status:403});
  await expect(act("withdraw",1)).rejects.toMatchObject({status:403});
  await expect(act("propose",1,{topic,terms})).rejects.toMatchObject({status:403});
  const release=await payload("publish",0,{publicTextConfirmed:true});
  await act("request",1,{field:"duties",reason:"harm"});
  await act("retract",1);
  await act("request",1,{field:"trial",reason:"dissent"});
  await checkedProjectAction(db,secrets[0],release);
  expect((await read())?.latest?.requests).toHaveLength(1);
  const rows=await publicRead();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({edition:1,sourceVersion:1,topic,terms:updated,finding:{dissent:"Check the cost"}});
  for(const privateText of ["authorId","Preserve a disagreement","roster","requests","revision","memberId",...handles,terms.principle])
    expect(JSON.stringify(rows)).not.toContain(privateText);
  expect(await readPublicRecord(db,workshopId)).toEqual(finding);
  await expect(act("withdraw")).rejects.toThrow();
  expect(await db.labPoll.count({where:{workshopId}})).toBe(0);
});

it("preserves published terms, hides withdrawn work and pauses on changed findings",async()=>{
  await propose();await publish();
  const original=await publicRead();
  await propose(updated);await act("withdraw");
  expect(await publicRead()).toEqual(original);
  await expect(act("request",1,{field:"trial",reason:"harm"})).rejects.toThrow();
  await propose(updated);
  await db.finding.updateMany({where:{workshopId},data:{invalidatedAt:new Date()}});
  expect((await publicRead())[0].historical).toBe(true);
  await expect(publish()).rejects.toMatchObject({status:409});
  await db.finding.create({data:{workshopId,version:2,summary:"Revision",dissent:"Cost",nextStep:"Review"}});
  await expect(publish()).rejects.toMatchObject({status:409});
  await propose(updated);await publish();
  const rows=await publicRead();
  expect(rows.map(x=>[x.edition,x.sourceVersion,x.historical])).toEqual([[2,2,false],[1,1,true]]);
  expect(rows[1].terms).toEqual(terms);
  expect((await publicContracts(db)).filter(x=>x.workshopId===workshopId)).toHaveLength(1);
});

it("allows correcting the topic during private review, then preserves the published link",async()=>{
  const corrected="question-housing-affordability";
  await propose();
  await act("propose",0,{terms,topic:corrected});
  expect((await read())?.previous?.topic).toBe(topic);

  await publish();
  await act("propose",0,{terms:updated,topic:corrected});
  await expect(propose()).rejects.toThrow("same challenge");
  expect((await publicRead())[0].topic).toBe(corrected);
});

it("gives participants independent public histories without facilitator permission",async()=>{
  const alternative={...terms,title:"Independent alternative"};
  await propose();
  const own=async(action:string,extra:Record<string,unknown>)=>{
    const current=(await read(1))!;
    await checkedProjectAction(db,secrets[1],{...await payload(action,1,extra),
      revisionId:current.latest?.id??null,state:current.latest?.state??"empty",sequence:0});
  };
  await own("propose",{topic,terms:alternative});
  await own("publish",{publicTextConfirmed:true});
  expect((await publicRead()).map(r=>r.terms.title)).toEqual([alternative.title]);
  const publicVersion=(await publicRead())[0];
  await act("request",1,{field:"scope",reason:"clarify"});
  await publish();
  const listed=(await publicContracts(db)).filter(r=>r.workshopId===workshopId);
  expect(new Set(listed.map(r=>r.series)).size).toBe(2);
  expect(listed.map(r=>r.edition)).toEqual([1,1]);
  const view=await contractWorkspace(db,secrets[0],workshopId,publicVersion.series);
  expect(view?.current?.author).toBe(false);
  expect(view?.current?.latest?.terms.title).toBe(alternative.title);
  expect(await contractWorkspace(db,secrets[2],workshopId,publicVersion.series)).toBeNull();
});

it("keeps earlier private workshop submissions sealed and public editions readable",async()=>{
  const data={workshopId,sourceVersion:1,topic,roster:handles.slice(0,2)};
  await db.labContractRevision.create({data:{...data,revision:1,terms,edition:1,publishedAt:new Date()}});
  const legacy=await db.labContractRevision.create({data:{...data,revision:2,terms:updated}});
  await expect(act("publish",0,{revisionId:legacy.id,state:"review",publicTextConfirmed:true})).rejects.toMatchObject({status:409});
  expect((await read())?.latest).toBeNull();
  expect((await publicRead()).map(r=>r.terms)).toEqual([terms]);
  await propose();
  await publish();
  expect((await publicRead()).map(r=>r.edition)).toEqual([1,1]);
});

it("checks the author account and serializes concurrent publication",async()=>{
  await propose();
  const stale=await payload("publish",0,{publicTextConfirmed:true});
  await propose(updated);
  await expect(checkedProjectAction(db,secrets[0],stale)).rejects.toMatchObject({status:409});
  await db.passkeyLabMembership.update({where:{id:handles[0]},data:{revokedAt:new Date()}});
  expect(await read()).toBeUndefined();
  await expect(projectAction(db,secrets[0],stale)).rejects.toMatchObject({status:403});
  await db.passkeyLabMembership.update({where:{id:handles[0]},data:{revokedAt:null}});
  const release=await payload("publish",0,{publicTextConfirmed:true});
  await confirmProjectAction(db,secrets[0],release);
  const results=await Promise.allSettled([0,1].map(()=>projectAction(db,secrets[0],release)));
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(await publicRead()).toHaveLength(1);
});
