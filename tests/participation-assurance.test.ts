import {afterAll,afterEach,beforeEach,expect,it,vi} from "vitest";
import {PrismaClient} from "@prisma/client";
import {presenceFixture} from "./presence-fixture";
import {tokenHash} from "../lib/passkey-lab";
import {assuranceEnabled} from "../lib/participation-assurance";
import {accountWorkshopCheckpointAction,accountWorkshopPollAction,createAccountWorkshop,getAccountWorkshop,submitAccountWorkshopContribution} from "../lib/account-workshop-lab";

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
 const verify=(s=secret,token="mock-token")=>w.check("checkpoint-decision-verify",{area:"workshop",decision,token,nonce,assertion:sign(nonce)},s);
 const valid={success:true,hostname:"localhost",action:"humanland_checkpoint",cdata:nonce,challenge_ts:new Date().toISOString()};
 const fetcher=vi.fn().mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(Response.json({...valid,cdata:"wrong"})).mockResolvedValueOnce(Response.json(valid));
 vi.stubGlobal("fetch",fetcher);
 await expect(verify(other)).rejects.toMatchObject({status:403});
 await expect(verify(secret,"")).rejects.toMatchObject({status:400});
 await expect(verify()).rejects.toMatchObject({status:503});
 await expect(verify()).rejects.toMatchObject({status:403});
 await expect(send()).rejects.toMatchObject({status:428});
 await verify();
 expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({secret:"mock-secret",response:"mock-token"});
 await expect(send(other)).rejects.toMatchObject({status:428});
 await expect(send(secret,{...decision,question:"Changed"})).rejects.toMatchObject({status:428});
 await send();
 await expect(send()).rejects.toMatchObject({status:428});
 expect(await db.labPoll.count({where:{workshopId:w.id}})).toBe(1);
});
