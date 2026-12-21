// Isolated browser exercise; never run against a database containing real data.
import { chromium } from "playwright-core";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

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
const codes=Array.from(operator("create","3").matchAll(/Slot \d+: (demo_[A-Za-z0-9_-]{32})/g),m=>m[1]);
assert.equal(codes.length,3);
operator("cancel","2");
assert.doesNotMatch(operator("status"),/demo_[A-Za-z0-9_-]{32}/);
const browser=await chromium.launch({executablePath,headless:true,args});
try{
 const context=await browser.newContext(),page=await context.newPage();
 const cdp=await context.newCDPSession(page);
 await cdp.send("WebAuthn.enable");
 await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
 async function register(){
  await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
  await page.getByLabel("Fictional handle").fill("cohort"+randomBytes(5).toString("hex"));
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
 await register();
 assert.equal(await action({action:"issue-invite"}),403);
 assert.equal(await action({action:"redeem-invite",code:codes[1]}),409);
 await page.getByLabel("Demo invitation").fill(codes[0]);
 await page.getByRole("button",{name:"Redeem demo invitation"}).click();
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 await page.getByRole("link",{name:"Open the account-backed workshop experiment"}).click();
 await page.getByText("Create a fictional workshop").waitFor();
 await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 await register();
 assert.equal(await action({action:"redeem-invite",code:codes[0]}),409);
 operator("close");
 assert.equal(await action({action:"redeem-invite",code:codes[2]}),409);
 await page.reload({waitUntil:"networkidle"});
 await page.getByText("Fictional cohort enrollment is closed.").waitFor();
 assert.equal(await page.getByRole("button",{name:"Redeem demo invitation"}).count(),0);
 await page.getByText("Closed unused slots: 1").waitFor();
 await page.getByText("No database discrepancies detected in these demo counts.").waitFor();
 console.log("Bounded fictional browser admission passed.");
}finally{await browser.close()}
