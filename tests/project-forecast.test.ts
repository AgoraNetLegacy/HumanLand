import {projectCredential,checkedProjectAction} from "./project-presence";
import {privateHistory} from "../lib/private-history";
import {randomBytes} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {beforeAll,beforeEach,afterAll,it,expect} from "vitest";
import {projectWorkspace,projectAction,publishedProjects} from "../lib/institution-projects";
import {deadline,resolveForecast} from "../lib/project-forecast";
import {tokenHash} from "../lib/passkey-lab";
import {loadInbox} from "../lib/inbox";

const db=new PrismaClient();
const tag=randomBytes(6).toString("hex"),workshopId="prediction-"+tag;
const handle="a"+tag,peer="b"+tag;
const secret=randomBytes(32).toString("base64url"),second=randomBytes(32).toString("base64url");
const plan={institution:"Library",authority:"Board",ruleChange:"Open earlier",evidence:"Survey",
  experiment:"Monday trial",safeguards:"Keep weekends",target:"100",direction:"MIN",metric:"Visits",reviewOn:"2099-06-01"};
const forecast={prediction:"120",confidence:70,rule:"AT_LEAST",rationale:"Private expectation of early arrivals"};
const read=async()=>(await projectWorkspace(db,secret,workshopId))!.current!;
const act=(action:string,extra:Record<string,unknown>={},asPeer=false)=>checkedProjectAction(db,asPeer?second:secret,
  {handle:asPeer?peer:handle,workshopId,sourceVersion:1,baseVersion:0,draftId:null,action,...extra});
async function prepare(kind:string,baseVersion:number,fields:Record<string,unknown>={}){
  await act("prepare",{...plan,kind,baseVersion,...fields});
  return {baseVersion,draftId:(await read()).draft!.id};
}
async function publish(keys:{baseVersion:number;draftId:string}){
  await act("approve",keys);await act("approve",keys,true);await act("publish",keys);
}
let safe=false;
beforeAll(async()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||
    new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw Error("Isolated database required.");
  process.env.DEMO_MODE="true";
  safe=true;
  for(const [id,session] of [[handle,secret],[peer,second]]){
    await db.member.create({data:{id,handle:id,displayName:id}});
    await db.passkeyLabAccount.create({data:{handle:id,...projectCredential(session),
      sessions:{create:{id:tokenHash(session),expiresAt:new Date(Date.now()+3600000)}},
      membership:{create:{id,memberId:id}}}});
  }
});
beforeEach(async()=>{
  await db.workshop.deleteMany({where:{id:workshopId}});
  await db.workshop.create({data:{id:workshopId,title:"Morning hours",question:"Open early?",solving:"Access",needToKnow:"Hours",
    success:"More visits",passkeyLabWorkshop:{create:{}},members:{create:[{memberId:handle,role:"facilitator"},{memberId:peer,role:"participant"}]},
    findings:{create:{version:1,summary:"Access",dissent:"Cost",nextStep:"Trial"}}}});
});
afterAll(async()=>{
  if(safe){
    await db.workshop.deleteMany({where:{id:workshopId}});
    await db.passkeyLabAccount.deleteMany({where:{handle:{in:[handle,peer]}}});
    await db.member.deleteMany({where:{id:{in:[handle,peer]}}});
  }
  await db.$disconnect();
});

it("keeps a missed prediction despite meeting the target, a dispute and a later correction",async()=>{
  const keys=await prepare("PLAN",0);
  await act("forecast",{...keys,...forecast});
  expect((await read()).draft?.mine).toBe("PENDING");
  const history=()=>privateHistory(db,secret,{workshopId,expectedHandle:handle,consent:true});
  expect((await history()).forecast).toBeNull();
  expect((await projectWorkspace(db,second,workshopId))!.current!.forecast).toBeNull();
  await publish(keys);
  await expect(act("forecast",{...forecast,baseVersion:1},true)).rejects.toThrow();
  await expect(act("dispute-forecast",{baseVersion:1,dispute:"Too soon"})).rejects.toThrow();
  const result=await prepare("RESULT",1,{observed:"110",resultNote:"Turnstile"});
  expect((await read()).forecast?.outcome).toBe("Awaiting result");
  await publish(result);
  expect((await read()).forecast).toMatchObject({...forecast,outcome:"Missed",plan:{target:"100"}});
  await act("dispute-forecast",{baseVersion:2,dispute:"Private count omitted"});
  await expect(act("dispute-forecast",{baseVersion:2,dispute:"Rewrite"})).rejects.toThrow();
  await publish(await prepare("CORRECTION",2,{observed:"123",resultNote:"Recount",changeNote:"Added side door"}));
  const f=(await read()).forecast!;
  expect(f).toMatchObject({...forecast,outcome:"Missed",dispute:"Private count omitted"});
  expect(f.updates.map(r=>r.observed)).toEqual(["110","123"]);
  const mine=(await history()).forecast!;
  expect(mine).toMatchObject({outcome:"Missed",target:"100",prediction:"120",dispute:"Private count omitted"});
  expect(mine.updates.map(r=>r.observed)).toEqual(["110","123"]);
  expect(mine.updates[1].changeNote).toBe("Added side door");
  expect((await privateHistory(db,second,{workshopId,expectedHandle:peer,consent:true})).forecast).toBeNull();
  expect(JSON.stringify(await publishedProjects(db,workshopId))).not.toMatch(/Private|rationale|forecast|confidence/);
});

it("locks once per member, accepts identical retries and rejects stale draft references",async()=>{
  const keys=await prepare("PLAN",0);
  const save=()=>act("forecast",{...keys,...forecast});
  await Promise.all([save(),save()]);
  await expect(act("forecast",{...keys,...forecast,prediction:"130"})).rejects.toThrow();
  await act("forecast",{...keys,...forecast,prediction:"90"},true);
  expect((await read()).forecast?.prediction).toBe("120");
  await act("prepare",{...plan,...keys,kind:"PLAN",target:"99"});
  expect((await read()).forecast).toBeNull();
  await expect(save()).rejects.toThrow();
});

it("rejects malformed inputs and closed deadlines",async()=>{
  const keys=await prepare("PLAN",0);
  for(const bad of [{rule:"ANY"},{confidence:101},{confidence:-1},{confidence:10.5},{prediction:"NaN"},{rationale:" "}]){
    await expect(act("forecast",{...forecast,...keys,...bad})).rejects.toThrow();
  }
  await act("discard",keys);
  const old=await prepare("PLAN",0,{reviewOn:"2000-01-01"});
  expect((await read()).forecastOpen).toBe(false);
  await expect(act("forecast",{...forecast,...old})).rejects.toThrow();
});

it("links only the owner's directly dependent forecast from a private correction review",async()=>{
  const keys=await prepare("PLAN",0);
  await act("forecast",{...keys,...forecast});await publish(keys);
  await db.labFindingLink.createMany({data:[handle,peer].map(membershipId=>({membershipId,workshopId,afterVersion:1}))});
  await db.finding.create({data:{workshopId,version:2,baseVersion:1,changeKind:"CORRECTION",changeNote:"Hours",reviewAt:new Date(),
    summary:"Changed",dissent:"Cost",nextStep:"Review"}});
  for(const token of [secret,second]){
    const r=(await loadInbox(db,token))!.activity.reviews[1];
    const review=(await loadInbox(db,token,r.key))!.review!;
    expect(review.forecastHref).toBe(token===secret?"/projects?w="+workshopId+"#forecast":null);
    expect(JSON.stringify(review)).not.toContain(forecast.rationale);
  }
});

it("resolves inclusive bounds and distinguishes missing, late or superseded results from misses",()=>{
  const base={...plan,sourceVersion:1,publishedAt:new Date("2026-01-01")};
  const end=deadline(plan.reviewOn);
  const result={...base,kind:"RESULT",observed:"0",publishedAt:new Date(end)};
  for(const rule of ["AT_LEAST","AT_MOST","EXACT"]){
    const f={prediction:"0.000",rule};
    expect(resolveForecast(f,base,result,end)).toBe("Matched");
    expect(resolveForecast(f,base,undefined,end)).toBe("Awaiting result");
    expect(resolveForecast(f,base,undefined,end+1)).toBe("Inconclusive");
    for(const change of [{publishedAt:new Date(end+1)},{observed:null},{metric:"Hours"},{kind:"CORRECTION"},{sourceVersion:2}]){
      expect(resolveForecast(f,base,{...result,...change},end+1)).toBe("Inconclusive");
    }
  }
});

// Use the same isolated workshop, approval flow and publication boundary as forecasts.
const response={baseVersion:2,responseId:null,decision:"REVISE",reason:"Shortfall at weekends",
  owner:"Library board",nextReview:"2099-08-01",phase:"Evaluate"};
async function publishResult(){
  await publish(await prepare("PLAN",0));
  await publish(await prepare("RESULT",1,{observed:"90",resultNote:"Ten short"}));
}
async function proposeResponse(){
  await act("response-prepare",response);
  return {baseVersion:2,responseId:(await read()).response!.id};
}

it("keeps a proposal private, resets replaced approvals and preserves a published response on the exact result",async()=>{
  await publishResult();
  const first=await proposeResponse();
  await act("response-approve",first);
  await expect(act("response-publish",first)).rejects.toThrow();
  expect(JSON.stringify(await publishedProjects(db,workshopId))).not.toContain(response.reason);
  await act("response-prepare",{...response,...first,decision:"REPEAT",phase:"KEEP_CLOSED"});
  const next={baseVersion:2,responseId:(await read()).response!.id};
  expect((await read()).response!.mine).toBe("PENDING");
  await expect(act("response-approve",first,true)).rejects.toThrow();
  await act("response-approve",next);
  await act("response-decline",next,true);
  await expect(act("response-publish",next)).rejects.toThrow();
  await act("response-approve",next,true);
  await expect(act("response-publish",next,true)).rejects.toThrow();
  await act("response-publish",next);
  await expect(act("response-discard",next)).rejects.toThrow();
  await expect(act("response-reopen",{...next,confirmPhase:"Evaluate"})).rejects.toThrow();
  await publish(await prepare("CORRECTION",2,{observed:"113",changeNote:"Added weekend",resultNote:"Recount"}));
  const history=(await publishedProjects(db,workshopId)).history;
  expect(history[0].response).toBeNull();
  expect(history[1].response).toMatchObject({decision:"REPEAT",phase:null,reason:response.reason,owner:response.owner});
  expect(Object.keys(history[1].response!).sort()).toEqual(["decision","nextReview","owner","phase","publishedAt","reason"]);
  expect((await read()).response).toBeNull();
});
it("requires an actual result, valid next date, owner, reason and explicit reopening decision",async()=>{
  await publish(await prepare("PLAN",0));
  await expect(act("response-prepare",{...response,baseVersion:1})).rejects.toThrow();
  await publish(await prepare("RESULT",1,{observed:"0",resultNote:"No visitors"}));
  for(const invalid of [{owner:" "},{reason:" "},{nextReview:"2020-01-01"},{nextReview:"2099-02-29"},
    {decision:"OTHER"},{phase:""},{phase:"not a phase"}]){
    await expect(act("response-prepare",{...response,...invalid})).rejects.toThrow();
  }
  await expect(act("response-prepare",response,true)).rejects.toThrow();
  for(const decision of ["STOP","RETAIN"]){
    await act("response-prepare",{...response,decision});
    await act("response-discard",{baseVersion:2,responseId:(await read()).response!.id});
  }
});
it("rechecks active consent and blocks publication after the source changes",async()=>{
  await publishResult();
  const keys=await proposeResponse();
  await act("response-approve",keys);await act("response-approve",keys,true);
  await db.passkeyLabMembership.update({where:{id:peer},data:{revokedAt:new Date()}});
  try{await expect(act("response-publish",keys)).rejects.toThrow("active memberships")}
  finally{await db.passkeyLabMembership.update({where:{id:peer},data:{revokedAt:null}})}
  await db.finding.create({data:{workshopId,version:2,baseVersion:1,changeKind:"CORRECTION",changeNote:"Count",reviewAt:new Date(),
    summary:"Changed",dissent:"Cost",nextStep:"Review"}});
  await expect(act("response-publish",{...keys,sourceVersion:2})).rejects.toThrow();
  expect((await publishedProjects(db,workshopId)).history[0].response).toBeNull();
});
it("reopens only on separate facilitator confirmation and preserves the original response",async()=>{
  await publishResult();
  await db.phaseReview.create({data:{workshopId,phase:"Evaluate",roundId:tag,status:"APPROVED",proposerId:handle,
    summary:"Earlier review",dissent:"Costs",challengeUntil:new Date()}});
  const keys=await proposeResponse();
  await act("response-approve",keys);await act("response-approve",keys,true);await act("response-publish",keys);
  expect((await read()).source.invalidatedAt).toBeNull();
  const command={...keys,confirmPhase:"Evaluate"};
  await expect(act("response-reopen",command,true)).rejects.toThrow();
  await expect(act("response-reopen",{...command,confirmPhase:"Trace causes"})).rejects.toThrow();
  await act("response-reopen",command);
  await expect(act("response-reopen",command)).rejects.toThrow();
  expect((await read()).source.invalidatedAt).not.toBeNull();
  expect(await db.round.count({where:{workshopId,phase:"Evaluate",state:"OPEN"}})).toBe(1);
  expect((await publishedProjects(db,workshopId)).history[0].response?.decision).toBe("REVISE");
});
