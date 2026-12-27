import {workshopEndorsement,reviseAccountWorkshopContribution} from "../lib/account-workshop-lab";
import {observeLab} from "../lib/observe-lab";
import {flushOutcomes,readAssuranceWindows} from "../lib/sentinel-outcomes.mjs";
import {afterAll,afterEach,beforeEach,expect,it,vi} from "vitest";
import {PrismaClient} from "@prisma/client";
import {presenceFixture} from "./presence-fixture";
import {tokenHash} from "../lib/passkey-lab";
import {assuranceEnabled} from "../lib/participation-assurance";
import {accountWorkshopPhaseAction,advanceAccountWorkshop,accountWorkshopCheckpointAction,accountWorkshopPollAction,createAccountWorkshop,getAccountWorkshop,submitAccountWorkshopContribution} from "../lib/account-workshop-lab";

const db=new PrismaClient(),secret="a".repeat(43),other="b".repeat(43);
const frame={title:"Assurance test",question:"Who participates?",solving:"A fictional issue",needToKnow:"Evidence",success:"An agreed test"};
let accountId:string,sign:ReturnType<typeof presenceFixture>["assertion"];
beforeEach(async()=>{
 const url=new URL(process.env.DATABASE_URL!);
 if(process.env.NODE_ENV==="production"||url.pathname!=="/humanland_test"||!["127.0.0.1","localhost"].includes(url.hostname))throw Error("Isolated test database required");
 vi.stubEnv("HUMANLAND_ASSURANCE_FIXTURE","");
 vi.stubEnv("DEMO_MODE","true");
 vi.stubEnv("HUMANLAND_PASSKEY_LAB_ORIGIN","http://localhost:3000");
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","PUZZLE");
 await db.contribution.deleteMany();await db.turnUse.deleteMany();await db.workshop.deleteMany();
 await db.passkeyLabAccount.deleteMany();await db.member.deleteMany();
 const {assertion,...credential}=presenceFixture();
 sign=assertion;
 const account=await db.passkeyLabAccount.create({data:{handle:"assurancefixture",...credential}});
 accountId=account.id;
 await db.passkeyLabMembership.create({data:{accountId}});
 await db.passkeyLabSession.createMany({data:[secret,other].map(s=>({id:tokenHash(s),accountId,expiresAt:new Date(Date.now()+600000)}))});
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});
afterAll(()=>db.$disconnect());
async function workshop(){
 const {id}=await createAccountWorkshop(db,secret,{...frame,participationChecks:false});
 const view=async(s=secret)=>getAccountWorkshop(db,s,id);
 const roundId=(await view()).round!.id;
 const check=(action:string,extra:object={},s=secret)=>accountWorkshopCheckpointAction(db,s,id,action,{kind:"ROUND",scopeId:roundId,...extra});
 const start=(extra:object={})=>check("checkpoint-start",extra) as Promise<{nonce:string;provider:string}>;
 const send=(s=secret)=>submitAccountWorkshopContribution(db,s,{workshopId:id,roundId,requestId:"request-"+roundId,body:"Fictional observation"});
 return {id,view,start,check,send};
}
async function setAllowance(n:number,age=0){
 await db.passkeyLabSession.update({where:{id:tokenHash(secret)},data:{lastPresenceAt:new Date(Date.now()-age)}});
 await db.passkeyLabMembership.update({where:{accountId},data:{uncheckedTurns:n}});
}
it("protects legacy OFF workshops, rejects a client opt-out and consumes a session-specific receipt exactly once",async()=>{
 const w=await workshop();
 await db.passkeyLabWorkshop.update({where:{workshopId:w.id},data:{checkpointProvider:"OFF",checkpointSeed:null}});
 expect((await w.view()).roundCheck?.provider).toBe("PASSKEY");
 await expect(w.send()).rejects.toMatchObject({status:428});
 const {nonce}=await w.start();
 await w.check("checkpoint-verify",{nonce,response:sign(nonce)});
 await expect(w.send(other)).rejects.toMatchObject({status:428});
 await w.send();
 const member=()=>db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}});
 const n=(await member()).uncheckedTurns;
 expect(n).toBeGreaterThanOrEqual(0);expect(n).toBeLessThanOrEqual(6);
 expect((await w.send()).replayed).toBe(true);
 expect((await member()).uncheckedTurns).toBe(n);
 expect(await db.labParticipationCheckpoint.count({where:{nonce}})).toBe(0);
});
it("shares a single allowance across concurrent workshops and keeps a due check after reload",async()=>{
 const a=await workshop(),b=await workshop();
 await setAllowance(1);
 expect((await a.view()).roundCheck).toBeNull();
 expect((await b.view(other)).roundCheck?.provider).toBe("PASSKEY");
 const results=await Promise.allSettled([a.send(),b.send()]);
 expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
 const pending=results[0].status==="rejected"?a:b;
 for(let i=0;i<2;i++)expect((await pending.view()).roundCheck?.provider).toBe("PASSKEY");
 await expect(pending.send()).rejects.toMatchObject({status:428});
 expect((await (await workshop()).view()).roundCheck?.provider).toBe("PASSKEY");
});
it("requires a passkey after 15 minutes or elevated account pressure, independently of global traffic",async()=>{
 const w=await workshop();
 await setAllowance(5,16*60000);
 await expect(w.send()).rejects.toMatchObject({status:428});
 await setAllowance(5);
 const expiresAt=new Date(Date.now()+60000);
 await db.labRequestBudget.create({data:{id:"lab:account:workshop:other-"+accountId,count:60,expiresAt}});
 expect((await w.view()).roundCheck).toBeNull();
 await db.labRequestBudget.create({data:{id:"lab:account:workshop:"+accountId,count:45,expiresAt}});
 await expect(w.send()).rejects.toMatchObject({status:428});
 expect((await w.start()).provider).toBe("PASSKEY");
});
it("requires every vote even with major=false or a legacy ordinary poll",async()=>{
 const w=await workshop();
 const act=(action:string,input:Record<string,unknown>)=>accountWorkshopPollAction(db,secret,w.id,action,input);
 const decision={action:"poll-create",workshopId:w.id,expectedHandle:"assurancefixture",major:false,question:"Which option?",options:["First","Second"]};
 const {nonce}=await w.check("checkpoint-decision-start",{area:"workshop",decision}) as {nonce:string};
 await w.check("checkpoint-decision-verify",{area:"workshop",decision,nonce,assertion:sign(nonce)});
 const poll=await act("poll-create",decision) as {id:string};
 expect((await db.labPoll.findUniqueOrThrow({where:{id:poll.id}})).checkpointProvider).toBe("PASSKEY");
 await db.labPoll.update({where:{id:poll.id},data:{checkpointProvider:"OFF"}});
 expect((await w.view()).polls[0].checkpoint).toBeNull();
 await expect(act("poll-vote",{pollId:poll.id,requestId:"first-vote",choice:0})).rejects.toMatchObject({status:428});
 const ballot={pollId:poll.id,requestId:"first-vote",choice:0};
 await expect(w.check("checkpoint-start",{kind:"POLL",scopeId:poll.id})).rejects.toMatchObject({status:428});
 const review=()=>w.check("checkpoint-vote-start",ballot) as Promise<{nonce:string;choice:string;question:string}>;
 const earlier=await review();
 const current=await review();
 expect(current).toMatchObject({choice:"First",question:"Which option?"});
 const approved={...ballot,nonce:current.nonce,assertion:sign(current.nonce,{counter:2})};
 const cast=(input:Record<string,unknown>,s=secret)=>accountWorkshopPollAction(db,s,w.id,"poll-vote",input);
 await expect(cast({...approved,choice:1})).rejects.toMatchObject({status:403});
 await expect(cast({...approved,requestId:"another-request"})).rejects.toMatchObject({status:403});
 await expect(cast(approved,other)).rejects.toMatchObject({status:403});
 await expect(cast({...approved,assertion:sign(earlier.nonce,{counter:2})})).rejects.toMatchObject({status:403});
 expect(await db.labPollVoter.count({where:{pollId:poll.id,votedAt:{not:null}}})).toBe(0);
 const results=await Promise.all([cast(approved),cast(approved)]);
 expect(results).toEqual(expect.arrayContaining([{replayed:false},{replayed:true}]));
 await expect(cast({...approved,choice:1})).rejects.toMatchObject({status:409});
 expect(await db.labPollVoter.findFirst({where:{pollId:poll.id}})).toMatchObject({choice:0});
 expect(await db.labParticipationCheckpoint.count({where:{nonce:current.nonce}})).toBe(0);
});
it("allows a passkey instead of Cloudflare without silently substituting arithmetic",async()=>{
 const w=await workshop();await setAllowance(0);
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","");
 await expect(w.start()).rejects.toMatchObject({status:503});
 const c=await w.start({preferPasskey:true});
 expect(c.provider).toBe("PASSKEY");
 await w.check("checkpoint-verify",{nonce:c.nonce,response:sign(c.nonce)});
 await w.send();
});
it("scopes Turnstile to one session and action and preserves the turn through an outage",async()=>{
 const w=await workshop();await setAllowance(0);
 await db.passkeyLabSession.update({where:{id:tokenHash(other)},data:{lastPresenceAt:new Date()}});
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","mock-secret");
 vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","mock-public");
 const {nonce,provider}=await w.start();expect(provider).toBe("TURNSTILE");
 const verify=(s:string)=>w.check("checkpoint-verify",{nonce,response:"mock-token"},s);
 const fetcher=vi.fn().mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(Response.json({
  success:true,hostname:"localhost",action:"humanland_checkpoint",cdata:nonce,challenge_ts:new Date().toISOString()
 }));
 vi.stubGlobal("fetch",fetcher);
 await expect(verify(other)).rejects.toMatchObject({status:403});
 await expect(verify(secret)).rejects.toMatchObject({status:503});
 await expect(w.send()).rejects.toMatchObject({status:428});
 await verify(secret);
 await expect(w.send(other)).rejects.toMatchObject({status:428});
 await w.send();
 expect(fetcher).toHaveBeenCalledTimes(2);
 expect(await db.labParticipationCheckpoint.count({where:{nonce}})).toBe(0);
});
it("does not allow the workshop puzzle fixture on the regular demo database",()=>{
 vi.stubEnv("HUMANLAND_ASSURANCE_FIXTURE","1");vi.stubEnv("DATABASE_URL","postgresql://localhost/humanland");
 expect(()=>assuranceEnabled()).toThrow("isolated");
});

it("requires both checks for the exact poll, survives an outage and consumes once",async()=>{
 const w=await workshop();
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","mock-secret");
 vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","mock-public");
 const decision={action:"poll-create",workshopId:w.id,expectedHandle:"assurancefixture",question:"Choose",options:["A","B"]};
 const send=(s=secret,input=decision)=>accountWorkshopPollAction(db,s,w.id,decision.action,input);
 const {nonce,sitekey}=await w.check("checkpoint-decision-start",{area:"workshop",decision,preferPasskey:true}) as {nonce:string;sitekey:string};
 expect(sitekey).toBe("mock-public");
 const verify=(s=secret,token="mock-token")=>observeLab(db,"checkpoint-verify",()=>w.check("checkpoint-decision-verify",{area:"workshop",decision,token,nonce,assertion:sign(nonce)},s));
 await db.labRequestBudget.deleteMany({where:{id:{startsWith:"signal:v2:"}}});
 const valid={success:true,hostname:"localhost",action:"humanland_checkpoint",cdata:nonce,challenge_ts:new Date().toISOString()};
 const fetcher=vi.fn().mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(Response.json({...valid,cdata:"wrong"})).mockResolvedValueOnce(Response.json(valid));
 vi.stubGlobal("fetch",fetcher);
 await expect(verify(other)).rejects.toMatchObject({status:403});
 await expect(verify(secret,"")).rejects.toMatchObject({status:400});
 await expect(verify()).rejects.toMatchObject({status:503});
 await expect(verify()).rejects.toMatchObject({status:403});
 await expect(send()).rejects.toMatchObject({status:428});
 await verify();
 await flushOutcomes(db);
 const windows=await readAssuranceWindows(db);
 for(const key of ["wrongScope","providerUnavailable","proofRejected","proofAccepted","combinedAccepted"]){
  expect(windows.reduce((total:number,row:Record<string,number>)=>total+row[key],0)).toBe(1);
 }
 expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({secret:"mock-secret",response:"mock-token"});
 await expect(send(other)).rejects.toMatchObject({status:428});
 await expect(send(secret,{...decision,question:"Changed"})).rejects.toMatchObject({status:428});
 await send();
 await expect(send()).rejects.toMatchObject({status:428});
 expect(await db.labPoll.count({where:{workshopId:w.id}})).toBe(1);
});

it("exercises the real random schedule across 16 ordinary contributions and observes follow-ups",async()=>{
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","mock-secret");
 vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","mock-public");
 await db.labRequestBudget.deleteMany({where:{id:{startsWith:"signal:v2:"}}});
 let remaining=0,followups=0;
 for(let i=0;i<16;i++){
  const w=await workshop();
  const expected=i===0?"PASSKEY":remaining===0?"TURNSTILE":null;
  expect((await w.view()).roundCheck?.provider??null).toBe(expected);
  if(expected){
   await expect(observeLab(db,"submit",()=>w.send())).rejects.toMatchObject({status:428});
   const {provider,nonce}=await w.start();
   expect(provider).toBe(expected);
   expect((await w.start()).nonce).toBe(nonce);
   if(provider==="TURNSTILE"){
    followups++;
    vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json({
     success:true,hostname:"localhost",action:"humanland_checkpoint",cdata:nonce,challenge_ts:new Date().toISOString()
    })));
   }
   await observeLab(db,"checkpoint-verify",()=>w.check("checkpoint-verify",{
    nonce,response:provider==="PASSKEY"?sign(nonce):"mock-token"
   }));
  }
  await observeLab(db,"submit",()=>w.send());
  const member=await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}});
  if(!expected)expect(member.uncheckedTurns).toBe(remaining-1);
  remaining=member.uncheckedTurns;
  expect(remaining).toBeGreaterThanOrEqual(0);
  expect(remaining).toBeLessThanOrEqual(6);
 }
 expect(followups).toBeGreaterThanOrEqual(2);
 await flushOutcomes(db);
 const windows=await readAssuranceWindows(db);
 const sum=(key:string)=>windows.reduce((n:number,row:Record<string,number>)=>n+row[key],0);
 expect(sum("turnstileAccepted")).toBe(followups);
 expect(sum("proofAccepted")).toBe(1+followups);
 expect(sum("freshnessRequired")).toBe(1+followups);
 expect(sum("actionAccepted")).toBe(16);
 console.log("Random schedule trial: 16 contributions, one initial passkey,",followups,"simulated Turnstile follow-ups");
},30000);

it("spends each possible starting allowance across workshops and stops at exactly zero",async()=>{
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","mock-secret");
 vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","mock-public");
 for(let allowance=0;allowance<=6;allowance++){
  await setAllowance(allowance);
  for(let left=allowance;left>0;left--){
   const w=await workshop();
   expect((await w.view()).roundCheck).toBeNull();
   await w.send();
   expect((await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}})).uncheckedTurns).toBe(left-1);
  }
  const due=await workshop();
  expect((await due.view()).roundCheck?.provider).toBe("TURNSTILE");
  await expect(due.send()).rejects.toMatchObject({status:428});
  expect((await due.view()).roundCheck?.provider).toBe("TURNSTILE");
 }
},30000);

it("separates shared demand from each account pressure threshold and clears expired pressure",async()=>{
 const w=await workshop();
 await setAllowance(4);
 const expiresAt=new Date(Date.now()+60000);
 for(const [scope,threshold,globalCount] of [["checkpoint",9,110],["workshop",45,290]] as const){
  const id="lab:account:"+scope+":"+accountId;
  const shared="lab:global:"+scope;
  await db.labRequestBudget.upsert({where:{id:shared},create:{id:shared,count:globalCount,expiresAt},update:{count:globalCount,expiresAt}});
  try{
   await db.labRequestBudget.create({data:{id,count:threshold-1,expiresAt}});
   expect((await w.view()).roundCheck).toBeNull();
   await db.labRequestBudget.update({where:{id},data:{count:threshold}});
   expect((await w.view()).roundCheck?.provider).toBe("PASSKEY");
   await expect(w.send()).rejects.toMatchObject({status:428});
   await db.labRequestBudget.update({where:{id},data:{expiresAt:new Date(Date.now()-1000)}});
   expect((await w.view()).roundCheck).toBeNull();
  }finally{await db.labRequestBudget.deleteMany({where:{id:{in:[id,shared]}}})}
 }
 await w.send();
 expect((await db.passkeyLabMembership.findUniqueOrThrow({where:{accountId}})).uncheckedTurns).toBe(3);
});

it("requires separate confirmation to end objections early and preserve an exact response",async()=>{
 const w=await workshop();
 await setAllowance(1);
 const first=(await w.view()).round!;
 await w.send();
 await advanceAccountWorkshop(db,secret,w.id,first.id);
 const roundId=(await w.view()).round!.id;
 const act=(input:{action:string}&Record<string,unknown>)=>accountWorkshopPhaseAction(db,secret,w.id,input.action,input);
 await act({action:"propose",roundId,summary:"A test finding",dissent:"Unknown"});
 const reviewId=(await w.view()).reviews[0].id;
 await act({action:"challenge",reviewId,body:"One claim is missing evidence."});
 const challengeId=(await w.view()).reviews[0].challenges[0].id;
 const shared={workshopId:w.id,expectedHandle:"assurancefixture",reviewId};
 const end={...shared,action:"finish-demo"};
 const answer={...shared,action:"resolve",challengeId,resolution:"Needs a source",preserve:true};
 let counter=0;
 async function confirm(decision:object){
  const {nonce}=await w.check("checkpoint-decision-start",{area:"workshop",decision}) as {nonce:string};
  await w.check("checkpoint-decision-verify",{area:"workshop",decision,nonce,assertion:sign(nonce,{counter:++counter})});
 }
 await expect(act(end)).rejects.toMatchObject({status:428});
 await confirm(end);
 await expect(act(answer)).rejects.toMatchObject({status:428});
 await act(end);
 await expect(act(end)).rejects.toMatchObject({status:428});
 await confirm(answer);
 await expect(act({...answer,resolution:"Different"})).rejects.toMatchObject({status:428});
 await expect(act({...answer,preserve:false})).rejects.toMatchObject({status:428});
 expect((await w.view()).reviews[0].challenges[0].status).toBe("OPEN");
 await act(answer);
 expect((await w.view()).reviews[0].challenges[0]).toMatchObject({status:"PRESERVED",resolution:"Needs a source"});
});

it("requires a fresh decision for an exact shared version and rejects stale approvals after corrections",async()=>{
 const w=await workshop();
 await setAllowance(1);
 await w.send();
 const hidden=await w.view();
 const contributionId=hidden.contributions[0].id;
 expect(hidden.contributions[0].support).toBeNull();
 const base={workshopId:w.id,action:"endorse",expectedHandle:"assurancefixture",contributionId};
 const send=(version:string)=>workshopEndorsement(db,secret,{...base,version});
 await expect(send("hidden")).rejects.toMatchObject({status:403});
 await advanceAccountWorkshop(db,secret,w.id,hidden.round!.id);
 const read=async()=>(await w.view()).contributions[0];
 let counter=0;
 const confirm=async(version:string,replaceId?:string)=>{
  const decision={...base,version,...(replaceId?{replaceId}:{})};
  const {nonce}=await w.check("checkpoint-decision-start",{area:"workshop",decision}) as {nonce:string};
  await w.check("checkpoint-decision-verify",{area:"workshop",decision,nonce,assertion:sign(nonce,{counter:++counter})});
 };
 const version=(await read()).support!.version;
 await expect(send(version)).rejects.toMatchObject({status:428});
 await confirm(version);
 const correct=()=>reviseAccountWorkshopContribution(db,secret,{workshopId:w.id,contributionId,body:"The count only includes weekdays."});
 await correct();
 const next=(await read()).support!.version;
 await expect(send(version)).rejects.toMatchObject({status:409});
 await expect(send(next)).rejects.toMatchObject({status:428});
 await confirm(next);
 await send(next);
 const endorsed=(await read()).endorsement!;
 expect(endorsed).toMatchObject({current:true,correctionCount:1});
 const remove={...base,action:"withdraw-endorsement",endorsementId:endorsed.id};
 await workshopEndorsement(db,secret,remove);
 await expect(send(next)).rejects.toMatchObject({status:428});
 await confirm(next);
 await send(next);
 await workshopEndorsement(db,secret,remove);
 expect((await read()).endorsement?.current).toBe(true);
 await correct();
 expect((await read()).endorsement).toMatchObject({current:false,correctionCount:1});
 const before=await read();
 const replace={...base,version:before.support!.version,replaceId:before.endorsement!.id};
 const apply=()=>workshopEndorsement(db,secret,replace);
 await expect(apply()).rejects.toMatchObject({status:428});
 expect((await read()).endorsement).toEqual(before.endorsement);
 await confirm(replace.version,replace.replaceId);
 await apply();
 await expect(apply()).rejects.toMatchObject({status:409});
 await workshopEndorsement(db,secret,{...remove,endorsementId:replace.replaceId});
 expect((await read()).endorsement).toMatchObject({current:true,correctionCount:2});
});
