import {randomBytes} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {beforeAll,afterAll,it,expect} from "vitest";
import {tokenHash} from "../lib/passkey-lab";
import {privateHistory} from "../lib/private-history";
import {advanceRound,submitContribution,reviseContribution} from "../lib/workshop";

const db=new PrismaClient();
const tag=randomBytes(6).toString("hex"),owner="a"+tag,other="b"+tag;
const secret=randomBytes(32).toString("base64url"),second=randomBytes(32).toString("base64url");
const ids=["first","second","outsider","revoked","restricted","hidden"].map(s=>s+tag);
const [first,another,outsider,revoked,restricted,hidden]=ids;
const read=(workshopId:string,extra:Record<string,unknown>={})=>privateHistory(db,secret,{workshopId,expectedHandle:owner,consent:true,...extra});
let safe=false;
beforeAll(async()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||
    new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")throw Error("Use the isolated workshop test database.");
  process.env.DEMO_MODE="true";safe=true;
  for(const [id,session] of [[owner,secret],[other,second]]){
    await db.member.create({data:{id,handle:id,displayName:id}});
    await db.passkeyLabAccount.create({data:{handle:id,credentialId:id,publicKey:new Uint8Array([1]),
      sessions:{create:{id:tokenHash(session),expiresAt:new Date(Date.now()+3600000)}},
      membership:{create:{id,memberId:id}}}});
  }
  for(const id of ids){
    await db.workshop.create({data:{id,title:"Private "+id,question:"Who?",solving:"Access",needToKnow:"Times",success:"Visits",
      passkeyLabWorkshop:{create:{}},members:{create:[{memberId:other,role:"facilitator"},
        ...(id===outsider?[]:[{memberId:owner,role:"participant"}])]}}});
    if(id===outsider)continue;
    const round=await db.round.create({data:{workshopId:id,phase:"Evaluate",kind:"PRIMARY",state:"OPEN",closesAt:new Date(Date.now()+3600000)}});
    const input={workshopId:id,roundId:round.id,memberId:owner,body:"Earlier "+id,requestId:"owner-"+id,assistance:"AI_EDIT"};
    const {contribution}=await submitContribution(db,input);
    const patch={workshopId:id,memberId:owner,contributionId:contribution.id};
    await reviseContribution(db,{...patch,body:"Shared "+id,assistance:"OWN"});
    await submitContribution(db,{...input,memberId:other,body:"Another member",requestId:"peer-"+id});
    if(id===hidden)continue;
    await advanceRound(db,id,other,round.id);
    await reviseContribution(db,{...patch,body:"Fixed "+id});
    if(id===restricted)await db.labModerationCase.create({data:{workshopId:id,contributionId:contribution.id,
      reporterId:other,authorId:owner,rule:"SPAM",status:"RESOLVED",reviewerId:"reviewer"+tag,
      disposition:"RESTRICT",reviewReason:"RULE_APPLIES",resolvedAt:new Date()}});
  }
});
afterAll(async()=>{
  if(safe){
    await db.workshop.deleteMany({where:{id:{in:ids}}});
    await db.passkeyLabAccount.deleteMany({where:{handle:{in:[owner,other]}}});
    await db.member.deleteMany({where:{id:{in:[owner,other]}}});
  }
  await db.$disconnect();
});
it("requires explicit consent on every open and rejects account substitution",async()=>{
  for(const consent of [false,undefined,"true",1])await expect(read(first,{consent})).rejects.toMatchObject({status:403});
  await expect(read(first,{expectedHandle:other})).rejects.toMatchObject({status:403});
  await expect(read(outsider)).rejects.toMatchObject({status:403});
  await expect(read("missing")).rejects.toMatchObject({status:403});
});
it("keeps workshops and authors separate and never reconstructs unrevealed turns",async()=>{
  const mine=await read(first,{memberId:other});
  expect(mine.turns).toHaveLength(1);
  expect(mine.turns[0]).toMatchObject({text:"Shared "+first,earlier:[{text:"Earlier "+first}],corrections:[{text:"Fixed "+first}]});
  expect(JSON.stringify(mine)).not.toContain(another);
  expect(JSON.stringify(mine)).not.toContain("Another member");
  const theirs=await privateHistory(db,second,{expectedHandle:other,consent:true,workshopId:first});
  expect(theirs.turns[0]).toMatchObject({text:"Another member"});
  expect((await read(hidden)).turns).toEqual([]);
  expect(await read(first)).toEqual(mine);
});
it("withholds restricted text and history while preserving the appeal route",async()=>{
  const history=await read(restricted);
  expect(history.turns[0]).toMatchObject({type:"restricted",cases:[{canAppeal:true}]});
  expect(JSON.stringify(history)).not.toMatch(/Earlier |Shared |Fixed |AI helped|reviewer/);
  await db.labModerationCase.updateMany({where:{workshopId:restricted},data:{appealById:owner,appealStatus:"PENDING"}});
  expect((await read(restricted)).turns[0]).toMatchObject({cases:[{canAppeal:false,pending:true}]});
});
it("checks both workshop and membership revocation on subsequent reads",async()=>{
  await read(revoked);
  await db.workshopMember.deleteMany({where:{workshopId:revoked,memberId:owner}});
  await expect(read(revoked)).rejects.toMatchObject({status:403});
  await db.passkeyLabMembership.update({where:{id:owner},data:{revokedAt:new Date()}});
  try{await expect(read(first)).rejects.toMatchObject({status:403})}
  finally{await db.passkeyLabMembership.update({where:{id:owner},data:{revokedAt:null}})}
});

it("shows the exact endorsed version and later corrections only to its endorser",async()=>{
 const {supportVersion}=await import("../lib/endorsement-version");
 const endorsed=await db.contribution.findFirstOrThrow({where:{workshopId:another,memberId:other}});
 const patch={workshopId:another,memberId:other,contributionId:endorsed.id};
 await reviseContribution(db,{...patch,body:"First clarification"});
 const revisions=await db.contributionRevision.findMany({where:{contributionId:endorsed.id}});
 const saved=await db.labEndorsement.create({data:{...patch,memberId:owner,...supportVersion({...endorsed,revisions})}});
 const before=(await read(another)).endorsements;
 expect(before).toMatchObject([{supportedVersion:2,latestVersion:2,included:[{text:"First clarification"}],later:[]}]);
 await reviseContribution(db,{...patch,body:"A new observation"});
 const result=(await read(another)).endorsements;
 expect(result).toMatchObject([{text:"Another member",supportedVersion:2,latestVersion:3,
  included:[{text:"First clarification"}],later:[{text:"A new observation"}]}]);
 expect(JSON.stringify(result)).not.toContain(saved.version);
 expect((await read(first)).endorsements).toEqual([]);
 expect((await privateHistory(db,second,{expectedHandle:other,consent:true,workshopId:another,memberId:owner})).endorsements).toEqual([]);
 await db.labEndorsement.update({where:{id:saved.id},data:{version:"invalid"}});
 expect((await read(another)).endorsements).toEqual([{type:"unavailable",anchor:"#contribution-"+endorsed.id}]);
 await db.labEndorsement.delete({where:{id:saved.id}});
 expect((await read(another)).endorsements).toEqual([]);
});
it("omits unrevealed statements and withholds restricted endorsement wording",async()=>{
 const {supportVersion}=await import("../lib/endorsement-version");
 for(const workshopId of [hidden,restricted]){
  const c=await db.contribution.findFirstOrThrow({where:{workshopId,memberId:owner},
   include:{revisions:{orderBy:[{createdAt:"asc"},{id:"asc"}]}}});
  await db.labEndorsement.create({data:{workshopId,memberId:owner,contributionId:c.id,...supportVersion(c)}});
  expect((await read(workshopId)).endorsements).toEqual(workshopId===hidden?[]:[{type:"unavailable",anchor:"#contribution-"+c.id}]);
 }
});
