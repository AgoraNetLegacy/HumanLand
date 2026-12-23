// Isolated browser exercise; never run against a database containing real data.
import { chromium } from "playwright-core";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { createPublicRecord } from "../lib/public-record.mjs";

if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1")throw Error("Explicit fixture permission is required.");
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
const url=new URL(origin||"");
if(url.protocol!=="http:"||url.hostname!=="localhost"||url.origin!==origin)throw Error("A localhost origin is required.");
const dbUrl=new URL(process.env.DATABASE_URL||"");
if(!["localhost","127.0.0.1","[::1]"].includes(dbUrl.hostname)||dbUrl.pathname!=="/humanland_cohort_browser")throw Error("Use a fresh isolated humanland_cohort_browser database.");
const executablePath=process.env.HUMANLAND_BROWSER_TEST_CHROMIUM;
if(!executablePath)throw Error("Specify a Chromium executable.");
const args=JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]");
if(!Array.isArray(args)||!args.every(a=>typeof a==="string"))throw Error("Invalid browser args.");
function operator(...args){
 const r=spawnSync(process.execPath,["scripts/cohort-lab.mjs",...args],{encoding:"utf8",env:process.env});
 assert.equal(r.status,0,"Local cohort tool failed");
 return r.stdout;
}
const browser=await chromium.launch({executablePath,headless:true,args});
try{
 const context=await browser.newContext(),page=await context.newPage();
 const cdp=await context.newCDPSession(page);
 await cdp.send("WebAuthn.enable");
 await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
 const handle="cohort"+randomBytes(5).toString("hex");
 // One virtual authenticator can hold both credentials. This exercises
 // separation of accounts without implying independent people or devices.
 const witnesses=["oak","pine"];
 for(const name of witnesses){
  await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
  await page.getByLabel("Fictional handle").fill(name);
  await page.getByRole("button",{name:"Create demo passkey"}).click();
  await page.getByText("Passkey registered.",{exact:false}).waitFor();
 }
 operator("prepare","3",...witnesses);
 for(const name of witnesses){
  assert.match(operator("status"),/Witness review: pending/);
  await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
  await page.getByText("Enrollment is on hold",{exact:false}).waitFor();
  assert.ok(await page.getByRole("button",{name:"Create demo passkey"}).isDisabled());
  assert.equal(await page.getByText(/3 numbered slots/).count(),0);
  await page.getByLabel("Fictional handle").fill(name);
  await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
  await page.getByRole("heading",{name:"Witness attendance"}).waitFor();
  assert.equal(await page.getByText(/Your submitted count/).count(),0);
  assert.equal(await page.getByRole("button",{name:"Redeem demo invitation"}).count(),0);
  await page.getByLabel("Attendees you counted").fill("3");
  await page.getByRole("button",{name:"Submit final count"}).click();
  await page.getByText("Your submitted count: 3",{exact:true}).waitFor();
  assert.equal(await action({action:"witness-count",observed:4}),409);
  assert.equal(await action({action:"activate-demo",handle:name}),403);
  await page.getByRole("button",{name:"Sign out"}).click();
  await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 }
 assert.match(operator("status"),/Witness review: ready/);
 assert.doesNotMatch(operator("status"),/oak|pine|demo_[A-Za-z0-9_-]{32}/);
 const codes=Array.from(operator("release").matchAll(/Slot \d+: (demo_[A-Za-z0-9_-]{32})/g),m=>m[1]);
 assert.equal(codes.length,3);
 operator("cancel","2");
 assert.doesNotMatch(operator("status"),/demo_[A-Za-z0-9_-]{32}/);
 async function register(){
  await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
  await page.getByLabel("Fictional handle").fill(handle);
  await page.getByLabel("Enrollment invitation").fill(codes[0]);
  await page.getByRole("button",{name:"Create demo passkey"}).click();
  await page.getByText("Passkey registered.",{exact:false}).waitFor();
  await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
  await page.getByText("Signed in to this lab as").waitFor();
  await page.getByText("Bounded fictional cohort:",{exact:false}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Generate demo invitation"}).count(),0);
 }
 async function action(data){
  return page.evaluate(async body=>{const r=await fetch("/api/demo/passkey",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});return r.status},data);
 }
 await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
 assert.equal(await action({action:"register-start",handle:"unadmitted"}),403);
 assert.equal(await action({action:"register-start",handle:"unadmitted",code:codes[1]}),409);
 await register();
 assert.equal(await action({action:"issue-invite"}),403);
 assert.equal(await action({action:"redeem-invite",code:codes[1]}),409);
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 await page.getByRole("link",{name:"Open the account-backed workshop experiment"}).click();
 await page.getByText("Create a fictional workshop").click();
 const form=page.locator("form").filter({has:page.getByRole("button",{name:"Create lab workshop"})});
 for(const [name,value] of Object.entries({title:"Bounded cohort private workshop title",question:"A fictional question",solving:"Internal framing",needToKnow:"Internal evidence",success:"Internal measure"}))await form.locator(`[name="${name}"]`).fill(value);
 await form.getByRole("button",{name:"Create lab workshop"}).click();
 await page.waitForURL(/\?w=/);
 const workshopId=new URL(page.url()).searchParams.get("w");
 assert.ok(workshopId);
 await page.goto(origin+"/?w="+encodeURIComponent(workshopId),{waitUntil:"networkidle"});
 await page.getByText("Workshop not found",{exact:true}).waitFor();
 assert.equal(await page.getByText("Bounded cohort private workshop title").count(),0);
 const unpublished=await page.goto(origin+"/public-record/"+encodeURIComponent(workshopId));
 assert.equal(unpublished.status(),404);

 await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 assert.equal(await action({action:"register-start",handle:"otherfiction",code:codes[0]}),409);
 operator("close");
 assert.equal(await action({action:"register-start",handle:"otherfiction",code:codes[2]}),409);
 await page.reload({waitUntil:"networkidle"});
 await page.getByText("Enrollment is closed; existing accounts can still sign in.",{exact:false}).waitFor();
 assert.equal(await page.getByRole("button",{name:"Create demo passkey"}).isDisabled(),true);
 await page.getByLabel("Fictional handle").fill(handle);
 await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 await page.getByText("Closed unused slots: 1").waitFor();
 await page.getByText("No database discrepancies detected in these demo counts.").waitFor();
 // Verify a synthetic public record entirely in the browser.
 await page.goto(origin+"/verify",{waitUntil:"networkidle"});
 const record=createPublicRecord({title:"Fictional test",question:"What next?",findings:[{version:1,summary:"Public example",dissent:"Uncertain",nextStep:"Review",publishedAt:"2026-12-21T00:00:00.000Z",invalidatedAt:null}]});
 async function choose(document){
  await page.getByLabel("Public record JSON file").setInputFiles({name:"example.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(document))});
 }
 await choose(record);
 await page.getByRole("button",{name:"Verify record"}).click();
 await page.getByRole("heading",{name:"Matches the included checksum only"}).waitFor();
 await page.getByLabel("Independently saved checksum").fill(record.manifest.digest);
 await page.getByRole("button",{name:"Verify record"}).click();
 await page.getByRole("heading",{name:"Matches the independently supplied checksum"}).waitFor();
 const altered=structuredClone(record);altered.record.findings[0].summary="Altered";
 await choose(altered);await page.getByRole("button",{name:"Verify record"}).click();
 await page.getByRole("alert").getByText("Verification failed:",{exact:false}).waitFor();
 console.log("Bounded fictional browser admission and local record verification passed.");
}finally{await browser.close()}
