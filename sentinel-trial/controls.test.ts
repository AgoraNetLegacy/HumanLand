import {sendWorkshopInvitation,respondToInvitation,workshopInbox} from "../lib/workshop-invitations";
import { observeLab } from "../lib/observe-lab";
import { flushOutcomes,readOutcomes } from "../lib/sentinel-outcomes.mjs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { createCohort } from "../lib/cohort-lab.mjs";
import { tokenHash,startLabRegistration } from "../lib/passkey-lab";
import { enforceLabBudgets,spendLabBudget } from "../lib/lab-request-budget";
import { accountWorkshopCheckpointAction,accountWorkshopPollAction,createAccountWorkshop } from "../lib/account-workshop-lab";
import { operatorGuide } from "../lib/sentinel-guide.mjs";
import { collectSentinelReport } from "../lib/sentinel.mjs";
import { LAB_BUDGET_LIMITS } from "../lib/lab-budget-policy.mjs";
import { WorkshopError } from "../lib/workshop";
const db=new PrismaClient();
const scenarios:object[]=[];
const frame={title:"Fictional trial",question:"What should change?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable step"};
beforeAll(()=>{
 const url=new URL(process.env.DATABASE_URL||"invalid");
 if(process.env.HUMANLAND_SENTINEL_TRIAL!=="1"||process.env.NODE_ENV!=="test"||url.hostname!=="127.0.0.1"||url.pathname!=="/humanland_sentinel_test"||!process.env.HUMANLAND_SENTINEL_TRIAL_OUTPUT)throw Error("Run only through the isolated Sentinel trial launcher.");
});
afterAll(async()=>{await db.$disconnect()});
async function outcome(action:()=>Promise<unknown>){
 try{await action();return 200}catch(error){if(error instanceof WorkshopError)return error.status;throw error}
}
async function repeat(count:number,action:(index:number)=>Promise<unknown>){
 const time=performance.now(),outcomes:Record<string,number>={};
 // Bounded sequential calls to the application code, not HTTP traffic.
 for(let i=0;i<count;i++){const code=await outcome(()=>action(i));outcomes[code]=(outcomes[code]||0)+1}
 return {attempts:count,outcomes,elapsedMs:Math.round(performance.now()-time)};
}
async function snapshot(name:string,metrics:object){
 await flushOutcomes(db);
 const report=await collectSentinelReport(db);
 scenarios.push({name,metrics,report});
 return report;
}
async function resetWindows(){await db.labRequestBudget.deleteMany()}
async function fixture(index:number){
 const handle=`trialfixture${index}`,secret=randomBytes(32).toString("base64url");
 const a=await db.passkeyLabAccount.create({data:{handle,credentialId:`fictional-credential-${index}`,publicKey:Buffer.from([1])}});
 await db.passkeyLabMembership.create({data:{accountId:a.id}});
 await db.passkeyLabSession.create({data:{id:tokenHash(secret),accountId:a.id,expiresAt:new Date(Date.now()+600000)}});
 return {handle,secret};
}
it("exercises bounded local adversarial and ordinary scenarios through real application functions",async()=>{
 const time=performance.now();
 await createCohort(db,4);
 const admissions=await repeat(1000,async i=>{await enforceLabBudgets(db,null,"admission");await observeLab(db,"register-start",()=>startLabRegistration(db,`trialattempt${i}`))});
 expect(admissions.elapsedMs).toBeLessThan(60000);
 expect(admissions.outcomes).toEqual({403:300,429:700});
 const accounts=await db.passkeyLabAccount.count(),challenges=await db.passkeyLabChallenge.count();
 expect(accounts).toBe(0);expect(challenges).toBe(0);
 expect((await snapshot("sealed-cohort-uninvited-registration-attempts",{...admissions,accountsCreated:accounts,challengesCreated:challenges})).findings.map(x=>x.id)).toContain("global-admission-exhausted");
 expect((await readOutcomes(db)).reduce((n,w)=>n+w.registrationRejected,0)).toBe(300);
 // All subsequent accounts are explicit artificial post-authentication fixtures.
 // Only in this freshly created trial DB: remove the empty experimental cohort.
 await db.passkeyLabInvite.deleteMany();await db.labAdmissionCohort.deleteMany();
 await resetWindows();
 const members:Awaited<ReturnType<typeof fixture>>[]=[];for(let i=0;i<40;i++)members.push(await fixture(i));
 const a=members[0].secret,b=members[1].secret;
 const w=await createAccountWorkshop(db,a,frame);
 async function join(member:typeof members[number]){
  await sendWorkshopInvitation(db,a,w.id,{expectedHandle:members[0].handle,handle:member.handle});
  const [invite]=await workshopInbox(db,member.secret,member.handle);
  await respondToInvitation(db,member.secret,{action:"accept-invite",invitationId:invite.id,expectedHandle:member.handle});
 }
 await join(members[1]);
 const ordinary=await repeat(2,i=>enforceLabBudgets(db,members[i].secret,"workshop",w.id));
 expect(ordinary.outcomes).toEqual({200:2});
 expect((await snapshot("quiet-ordinary-traffic",ordinary)).findings).toEqual([]);
 await resetWindows();
 const noisy=await repeat(18,()=>enforceLabBudgets(db,a,"checkpoint",w.id));
 expect(noisy.outcomes).toEqual({200:12,429:6});
 expect(await outcome(()=>enforceLabBudgets(db,a,"review",w.id))).toBe(200);
 expect((await snapshot("one-noisy-checkpoint-account",{...noisy,reviewBudgetStillAvailable:true})).findings.map(x=>x.id)).toContain("account-checkpoint-exhausted");
 await resetWindows();
 const distributed=await repeat(320,i=>enforceLabBudgets(db,members[i%40].secret,"admission"));
 expect(distributed.elapsedMs).toBeLessThan(60000);
 expect(distributed.outcomes).toEqual({200:300,429:20});
 const wide=await snapshot("many-individually-quiet-accounts",{...distributed,fictionalAuthenticatedAccounts:40,intent:"indeterminate"});
 expect(wide.findings.map(x=>x.id)).toEqual(["global-admission-exhausted","wide-admission"]);
 // The exact same observations are compatible with a legitimate flash crowd.
 scenarios.push({name:"legitimate-flash-crowd-indistinguishability",metrics:{sameAggregateAs:"many-individually-quiet-accounts",independentTraffic:false,intent:"indeterminate"},report:wide});
 await resetWindows();
 for(const member of members.slice(2,30))await join(member);
 // Reaching the exact cap and refusing a subsequent request must remain distinct.
 const surgeStart=performance.now();
 const request=(i:number)=>enforceLabBudgets(db,members[i%30].secret,"workshop",w.id);
 const admitted=await repeat(120,request);
 expect(admitted.outcomes).toEqual({200:120});
 expect(operatorGuide(await collectSentinelReport(db)).limitRefusalObserved).toBe(false);
 const refused=await repeat(30,request);
 expect(refused.outcomes).toEqual({429:30});
 const surge={attempts:admitted.attempts+refused.attempts,outcomes:{...admitted.outcomes,...refused.outcomes},elapsedMs:Math.round(performance.now()-surgeStart)};
 expect(surge.elapsedMs).toBeLessThan(60000);
 expect(surge.outcomes).toEqual({200:120,429:30});
 const pressure=await snapshot("legitimate-workshop-budget-surge",{...surge,fictionalParticipants:30});
 expect(pressure.findings.map(x=>x.id)).toContain("workshop-workshop-exhausted");
 expect(operatorGuide(pressure).limitRefusalObserved).toBe(true);
 // Recovery after the real fixed-window expiry condition, without sleeping.
 await db.labRequestBudget.updateMany({data:{expiresAt:new Date(Date.now()-1000)}});
 expect(await outcome(()=>enforceLabBudgets(db,a,"workshop",w.id))).toBe(200);
 expect((await snapshot("fixed-window-recovery",{ordinaryBudgetAvailable:true,expiryAdvancedInTrial:true})).findings).toEqual([]);
 await resetWindows();
 const poll=await accountWorkshopPollAction(db,a,w.id,"poll-create",{question:"Major change?",options:["Yes","No"],major:true}) as {id:string};
 const vote={pollId:poll.id,choice:0,requestId:"trial-vote-1"},scope={kind:"POLL",scopeId:poll.id};
 const cast=(s:string)=>observeLab(db,"poll-vote",()=>accountWorkshopPollAction(db,s,w.id,"poll-vote",vote));
 await expect(cast(a)).rejects.toThrow("fresh participation check");
 const start=(s:string)=>accountWorkshopCheckpointAction(db,s,w.id,"checkpoint-start",scope) as Promise<{nonce:string;prompt:string}>;
 const verify=(s:string,c:{nonce:string;prompt:string})=>observeLab(db,"checkpoint-verify",()=>accountWorkshopCheckpointAction(db,s,w.id,"checkpoint-verify",{...scope,nonce:c.nonce,response:String(c.prompt.match(/\d+/g)!.map(Number).reduce((x,y)=>x+y,0))}));
 const challenge=await start(a);await start(b);
 await expect(verify(b,challenge)).rejects.toThrow("does not belong");
 const wrong=()=>observeLab(db,"checkpoint-verify",()=>accountWorkshopCheckpointAction(db,a,w.id,"checkpoint-verify",{...scope,nonce:challenge.nonce,response:"99"}));
 const results=await Promise.all(Array.from({length:4},()=>outcome(wrong)));
 expect(results.sort()).toEqual([400,400,429,429]);
 const before=await db.labParticipationCheckpoint.findUniqueOrThrow({where:{nonce:challenge.nonce}});
 expect(before.retryAt).toBeTruthy();
 expect((await start(a)).nonce).toBe(challenge.nonce);
 await expect(verify(a,challenge)).rejects.toMatchObject({status:429});
 const after=await db.labParticipationCheckpoint.findUniqueOrThrow({where:{nonce:challenge.nonce}});
 expect(after.retryAt).toEqual(before.retryAt);
 const peer=members[2].secret;
 await verify(peer,await start(peer));
 await db.labParticipationCheckpoint.update({where:{nonce:challenge.nonce},data:{retryAt:new Date(Date.now()-1000)}});
 await verify(a,challenge);
 await verify(a,challenge);
 await snapshot("scoped-guess-backoff",{incorrectAnswers:3,blockedRetries:2,otherMemberUnaffected:true,expiryAdvancedInTrial:true});
 await db.labParticipationCheckpoint.updateMany({where:{nonce:challenge.nonce},data:{expiresAt:new Date(Date.now()-1),verifiedUntil:new Date(Date.now()-1)}});
 await expect(cast(a)).rejects.toThrow("fresh participation check");
 await verify(a,await start(a));
 const votes=await Promise.all([cast(a),cast(a)]);
 expect(votes).toContainEqual({replayed:true});expect(votes).toContainEqual({replayed:false});
 await expect(cast(b)).rejects.toThrow("fresh participation check");
 const voteCount=await db.labPollVoter.count({where:{pollId:poll.id,votedAt:{not:null}}});expect(voteCount).toBe(1);
 await snapshot("major-vote-freshness-and-replay",{deniedUnverifiedExpiredOrForeign:4,concurrentRequests:2,uniqueVotes:voteCount,idempotentReplays:1,gateCallsBypassHttpBudget:true,puzzleSolvedByCode:true});
 const counters=await readOutcomes(db);
 expect(counters.reduce((n,w)=>n+w.retry,0)).toBe(2);
 expect(counters.reduce((n,w)=>n+w.freshnessRequired,0)).toBe(3);
 expect(counters.reduce((n,w)=>n+w.wrongScope,0)).toBe(1);
 expect(counters.reduce((n,w)=>n+w.cooldown,0)).toBe(2);
 expect(counters.reduce((n,w)=>n+w.proofRejected,0)).toBe(3);
 await accountWorkshopPollAction(db,a,w.id,"poll-close",{pollId:poll.id});
 await resetWindows();
 const popular=await accountWorkshopPollAction(db,a,w.id,"poll-create",{question:"Ordinary vote?",options:["Yes","No"]}) as {id:string};
 const popularVotes=await repeat(30,async i=>{
  const session=members[i].secret;
  await enforceLabBudgets(db,session,"workshop",w.id);
  return observeLab(db,"poll-vote",()=>accountWorkshopPollAction(db,session,w.id,"poll-vote",{pollId:popular.id,choice:i%2,requestId:"popular-vote-"+i}));
 });
 expect(popularVotes.outcomes).toEqual({200:30});
 expect((await snapshot("successful-ordinary-voting-surge",popularVotes)).triage.assessment).toBe("SUCCESSFUL_SURGE");
 await accountWorkshopPollAction(db,a,w.id,"poll-close",{pollId:popular.id});
 await resetWindows();
 vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
 vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","fictional-site-for-outage-test");
 vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","fictional-secret-for-outage-test");
 const fetcher=vi.fn(async()=>{throw Error("simulated provider outage")});vi.stubGlobal("fetch",fetcher);
 try{
  const p=await accountWorkshopPollAction(db,a,w.id,"poll-create",{question:"Provider outage?",options:["Yes","No"],major:true}) as {id:string};
  const s={kind:"POLL",scopeId:p.id};
  const c=await accountWorkshopCheckpointAction(db,a,w.id,"checkpoint-start",s) as {nonce:string};
  expect(await outcome(()=>observeLab(db,"checkpoint-verify",()=>accountWorkshopCheckpointAction(db,a,w.id,"checkpoint-verify",{...s,nonce:c.nonce,response:"fictional-token"})))).toBe(503);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await expect(accountWorkshopPollAction(db,a,w.id,"poll-vote",{pollId:p.id,choice:0,requestId:"outage-vote"})).rejects.toThrow("fresh participation check");
  expect(await db.labPollVoter.count({where:{pollId:p.id,votedAt:{not:null}}})).toBe(0);
  const outage=await snapshot("mocked-provider-outage",{providerCallsMocked:1,verificationStatus:503,votesSpent:0});
  expect(outage.triage.assessment).toBe("PROVIDER_INCIDENT");
  expect(outage.findings.map(x=>x.id)).toContain("outcome-PROVIDER_HEALTH");
  expect(await db.labParticipationCheckpoint.findUnique({where:{nonce:c.nonce}})).toMatchObject({failedAnswers:0,retryAt:null});
 }finally{vi.unstubAllGlobals();vi.unstubAllEnvs()}
 await resetWindows();
 const ingressLimit=LAB_BUDGET_LIMITS.global["workshop-ingress"];
 const ingress=await repeat(ingressLimit+25,()=>spendLabBudget(db,"lab:global:workshop-ingress",ingressLimit,60));
 expect(ingress.elapsedMs).toBeLessThan(60000);
 expect(ingress.outcomes).toEqual({200:ingressLimit,429:25});
 expect((await snapshot("shared-ingress-saturation",ingress)).findings.map(x=>x.id)).toContain("global-workshop-ingress-exhausted");
 await writeFile(process.env.HUMANLAND_SENTINEL_TRIAL_OUTPUT!,JSON.stringify({version:"humanland-sentinel-trial-v2",fictional:true,networkTraffic:false,elapsedMs:Math.round(performance.now()-time),scenarios},null,2));
});
