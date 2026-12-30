import {PrismaClient} from "@prisma/client";
import {checkContracts} from "./check-contracts-browser.mjs";
import {chromium} from "playwright-core";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
const url=new URL(process.env.DATABASE_URL||"");
if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1"||origin!=="http://localhost:3003"||
   process.env.HUMANLAND_ASSURANCE_FIXTURE==="1"||!["localhost","127.0.0.1"].includes(url.hostname)||
   !["/humanland_test","/humanland_assurance_test"].includes(url.pathname))throw Error("Use the isolated assurance suite.");
const db=new PrismaClient();
const browser=await chromium.launch({executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
  args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")});
async function member(width){
  const handle="sc_"+randomBytes(5).toString("hex");
  const context=await browser.newContext({viewport:{width,height:860},reducedMotion:"reduce"});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
  await page.goto(origin+"/passkeys?start=1",{waitUntil:"networkidle"});
  await page.getByLabel("Fictional handle").fill(handle);
  for(const name of [/Create account with a passkey/,/Confirm and sign in/,/Activate demo membership/])
    await page.getByRole("button",{name}).click();
  await page.getByRole("heading",{name:"Make it yours"}).waitFor();
  return {page,handle};
}
try{
  const members=[await member(1200),await member(1200)];
  const guest=await browser.newPage({viewport:{width:390,height:844}});
  // Seed workshop membership and a finding. All contract writes go through
  // the browser, with separate registered virtual devices and sessions.
  const roster=[];
  for(const {handle} of members){
    const membership=await db.passkeyLabMembership.findFirstOrThrow({where:{account:{handle},revokedAt:null}});
    // New accounts get their discussion identity on first workshop use.
    const {memberId}=membership.memberId?membership:await db.passkeyLabMembership.update({
      where:{id:membership.id},data:{member:{create:{handle:"lab_"+membership.accountId,displayName:handle}}}
    });
    roster.push({memberId,role:roster.length?"participant":"facilitator"});
  }
  const id="contracts-"+randomBytes(8).toString("hex");
  await db.workshop.create({data:{id,title:"Fictional budget",question:"What could change?",
    solving:"Continuity",success:"Access",needToKnow:"Cost",passkeyLabWorkshop:{create:{}},
    members:{create:roster},findings:{create:{version:1,summary:"Trace funding",dissent:"Check the cost",nextStep:"Trial"}}}});
  const submitted=[];
  members[0].page.on("request",request=>{
    if(request.url()===origin+"/api/demo/projects"&&request.method()==="POST")
      submitted.push(request.postDataJSON().action);
  });
  await checkContracts({origin,id,guest,passkeys:true,asMember:i=>members[i].page});
  assert.deepEqual(submitted,["contract-propose","contract-propose","contract-publish"]);
  const revisions=await db.labContractRevision.findMany({where:{workshopId:id},orderBy:{revision:"asc"},
    select:{revision:true,edition:true,publishedAt:true}});
  assert.deepEqual(revisions.map(r=>[r.revision,r.edition,!!r.publishedAt]),[[1,null,false],[2,1,true]]);
  const html=await guest.content();
  for(const {handle} of members)assert.ok(!html.includes(handle));
  console.log("Verified cancelled confirmation, simulated dismissal, approved revision and private identities.");
}finally{
  await browser.close();
  await db.$disconnect();
}
