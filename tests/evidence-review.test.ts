import {it,expect,beforeAll,afterAll,beforeEach} from "vitest";
import {PrismaClient} from "@prisma/client";
import {tokenHash} from "../lib/passkey-lab";
import {evidenceAction,evidenceBoard} from "../lib/investigations/review";
import {targets} from "../lib/investigations/review-targets";
import {blockPeer} from "../lib/community-access";

const db=new PrismaClient();
const handles=["ev_author","ev_reviewer","ev_other"];
const secrets=handles.map((_,i)=>"review"+String(i).repeat(37));
const ids:string[]=[];
const source={action:"save",topic:"question-housing-affordability",kind:"source",
  source:"https://example.org/report",publisher:"Sample report",period:"2025",area:"BC",
  description:"Check the median.",limitation:"Only covers two bedrooms."};
const act=(i:number,input:object)=>evidenceAction(db,secrets[i],{handle:handles[i],...input});
const decide={action:"decide",checked:true,decision:"recommend",reason:"I compared dates and units."};
const send={action:"send",reviewer:handles[1]};
let isolated=false;
async function clear(){
 if(isolated)await db.passkeyLabAccount.deleteMany({where:{handle:{in:handles}}});
}
beforeAll(()=>{
 if(process.env.NODE_ENV==="production"||new URL(process.env.DATABASE_URL!).pathname!=="/humanland_test")throw Error("Isolated tests only");
 isolated=true;process.env.DEMO_MODE="true";
});
beforeEach(async()=>{
 await clear();ids.length=0;
 for(const [i,handle] of handles.entries()){
  const member=await db.passkeyLabMembership.create({data:{account:{create:{handle,credentialId:handle,publicKey:Buffer.from([1]),
   sessions:{create:{id:tokenHash(secrets[i]),expiresAt:new Date(Date.now()+600000)}}}}}});
  ids.push(member.id);
 }
});
afterAll(async()=>{try{await clear()}finally{await db.$disconnect()}});
it("keeps drafts private and records only one independent decision",async()=>{
 const {id}=await act(0,source);
 expect((await evidenceBoard(db,secrets[1]))?.cards).toHaveLength(0);
 await expect(act(0,{...send,id,reviewer:handles[0]})).rejects.toMatchObject({status:403});
 await act(0,{...send,id});
 expect((await evidenceBoard(db,secrets[1]))?.cards[0].mine).toBe(false);
 expect((await evidenceBoard(db,secrets[2]))?.cards).toHaveLength(0);
 for(const i of [0,2])await expect(act(i,{...decide,id})).rejects.toMatchObject({status:403});
 await expect(act(1,{...decide,id,checked:false})).rejects.toMatchObject({status:400});
 await expect(act(1,{...decide,id,decision:"publish"})).rejects.toMatchObject({status:400});
 await expect(act(1,{...decide,id,reason:" "})).rejects.toMatchObject({status:400});
 const attempts=await Promise.allSettled([act(1,{...decide,id}),act(1,{...decide,id})]);
 expect(attempts.filter(x=>x.status==="fulfilled")).toHaveLength(1);
 expect((await evidenceBoard(db,secrets[0]))?.cards[0]).toMatchObject({status:"recommend",reason:decide.reason});
 await expect(act(0,{action:"withdraw",id})).rejects.toMatchObject({status:409});
});
it("binds corrections and challenges to the exact issue and observation",async()=>{
 const target=targets("Housing affordability")[0];
 for(const kind of ["challenge","correction"]){
   await expect(act(0,{...source,kind})).rejects.toMatchObject({status:400});
   await expect(act(0,{...source,kind,target,topic:"question-energy-costs"})).rejects.toMatchObject({status:409});
   const {id}=await act(0,{...source,kind,target});
   await act(0,{...send,id});
   await db.labEvidenceProposal.update({where:{id},data:{target:"older edition"}});
   await expect(act(1,{...decide,id})).rejects.toMatchObject({status:409});
   await act(0,{action:"withdraw",id});
 }
 expect((await evidenceBoard(db,secrets[1]))?.cards).toHaveLength(0);
});
it("stops blocked or revoked accounts and rejects untrusted inputs",async()=>{
 expect(await evidenceBoard(db,undefined)).toBeNull();
 for(const patch of [{source:"javascript:void(0)"},{source:"https://abc:def@example.org"},{kind:"publish"},{topic:"bogus"}])
   await expect(act(0,{...source,...patch})).rejects.toThrow();
 await expect(act(0,{...source,handle:handles[1]})).rejects.toMatchObject({status:409});
 const {id}=await act(0,source);
 await act(0,{...send,id});
 await db.$transaction(tx=>blockPeer(tx,ids[0],ids[1]));
 await expect(act(1,{...decide,id})).rejects.toMatchObject({status:403});
 expect((await evidenceBoard(db,secrets[1]))?.cards).toHaveLength(0);
 await db.passkeyLabMembership.update({where:{id:ids[0]},data:{revokedAt:new Date()}});
 await expect(act(0,source)).rejects.toMatchObject({status:403});
});

it("keeps gambling source challenges private and tied to the published record",async()=>{
 const topic="question-gambling-revenue";
 const target=targets("Gambling revenue and public services")[0];
 const proposal={...source,topic,target,kind:"challenge",period:"2024/25",
   description:"Check the distribution against the cash flow statement.",limitation:"Different settlement periods."};
 await expect(act(0,{...proposal,topic:"question-treatment-access"})).rejects.toMatchObject({status:409});
 await expect(act(0,{...proposal,target:target+" changed"})).rejects.toMatchObject({status:409});
 const {id}=await act(0,proposal);
 expect((await evidenceBoard(db,secrets[1]))?.cards).toHaveLength(0);
 await act(0,{...send,id});
 expect((await evidenceBoard(db,secrets[1]))?.cards[0]).toMatchObject({topic,target,current:true});
 expect((await evidenceBoard(db,secrets[2]))?.cards).toHaveLength(0);
 await expect(act(2,{...decide,id})).rejects.toMatchObject({status:403});
 await act(1,{...decide,id});
 expect((await evidenceBoard(db,secrets[0]))?.cards[0].status).toBe("recommend");
 expect(targets("Gambling revenue and public services")[0]).toBe(target);
});
