// Optional isolated browser check. It creates two fictional test accounts on a running LOCAL lab.
import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1") throw new Error("Set HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES=1 after starting an isolated, fictional-data-only lab.");
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN||"http://localhost:3000";
const url=new URL(origin);
if(url.protocol!=="http:" || url.hostname!=="localhost" || url.origin!==origin || url.pathname!=="/" || url.search || url.hash || url.username || url.password) throw new Error("Browser tests are limited to an explicit localhost origin.");
const executablePath=process.env.HUMANLAND_BROWSER_TEST_CHROMIUM;
if(!executablePath)throw new Error("Set HUMANLAND_BROWSER_TEST_CHROMIUM to a Chromium or Chrome executable.");
const args=JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]");
if(!Array.isArray(args) || !args.every(a=>typeof a==="string"))throw new Error("Browser args must be a JSON array of strings.");
const suffix=randomBytes(5).toString("hex"), alice=`testa${suffix}`,ben=`testb${suffix}`;
const browser=await chromium.launch({executablePath,headless:true,args});
const context=await browser.newContext();
const page=await context.newPage();
try {
 const cdp=await context.newCDPSession(page);
 await cdp.send("WebAuthn.enable");
 await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
 await page.goto(`${origin}/passkeys`,{waitUntil:"networkidle"});
 async function registerAndSignIn(handle){
  await page.getByLabel("Fictional handle").fill(handle);
  await page.getByRole("button",{name:"Create demo passkey"}).click();
  await page.getByText("Passkey registered.",{exact:false}).waitFor();
  await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
  await page.getByText("Signed in to this lab as").waitFor();
  const cookie=(await context.cookies()).find(c=>c.name==="humanland-passkey-lab-session");
  assert.ok(cookie?.httpOnly && cookie.sameSite==="Strict","Lab session cookie is missing expected flags");
 }
 async function signOut(){
  await page.goto(`${origin}/passkeys`,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Sign out"}).click();
  await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 }
 async function signIn(handle){
  await page.getByLabel("Fictional handle").fill(handle);
  await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
  await page.getByText("Signed in to this lab as").waitFor();
 }
 await registerAndSignIn(alice);
 // Give the first fictional account an active demo membership.
 await page.getByRole("button",{name:"Generate demo invitation"}).click();
 const ownCode=await page.locator("code").innerText();
 await page.getByLabel("Demo invitation").fill(ownCode);
 await page.getByRole("button",{name:"Redeem demo invitation"}).click();
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 await page.getByRole("link",{name:"Open the account-backed workshop experiment"}).click();
 await page.getByText("Create a fictional workshop").click();
 const form=page.locator("form").filter({has:page.getByRole("button",{name:"Create lab workshop"})});
 for(const [name,value] of Object.entries({title:"Fictional account workshop",question:"What should we improve?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable next step"})) await form.locator(`[name="${name}"]`).fill(value);
 await form.getByRole("button",{name:"Create lab workshop"}).click();
 await page.waitForURL(/\?w=/);
 const workshopUrl=page.url();
 await page.goto(`${origin}/passkeys`,{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Generate demo invitation"}).click();
 await page.locator("code").waitFor();
 await page.getByRole("button",{name:"Revoke this demo invitation"}).click();
 await page.getByText("Fictional invitation revoked.").waitFor();
 await page.getByRole("button",{name:"Generate demo invitation"}).click();
 await page.locator("code").waitFor();
 const code=await page.locator("code").innerText();
 assert.match(code,/^demo_[A-Za-z0-9_-]{32}$/);
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 await registerAndSignIn(ben);
 await page.getByLabel("Demo invitation").fill(code);
 await page.getByRole("button",{name:"Redeem demo invitation"}).click();
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 // The facilitator admits the second active account before contributions begin.
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByLabel("Add another active fictional lab handle").fill(ben);
 await page.getByRole("button",{name:"Add lab participant"}).click();
 await page.getByText("Fictional account added.").waitFor();
 // The second account contributes; the facilitator cannot see it until reveal.
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByLabel("Fictional contribution").fill("A private fictional workshop contribution.");
 await page.getByRole("button",{name:"Submit demo contribution"}).click();
 await page.getByText("Fictional contribution recorded.").waitFor();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 assert.equal(await page.getByText("A private fictional workshop contribution.",{exact:true}).count(),0,"Initial contribution must stay hidden before reveal");
 await page.getByRole("button",{name:"Open responses"}).click();
 await page.getByText("A private fictional workshop contribution.",{exact:true}).waitFor();
 await page.getByLabel("Respond to").selectOption({index:1});
 await page.getByLabel("Fictional contribution").fill("A fictional response.");
 await page.getByRole("button",{name:"Submit demo contribution"}).click();
 await page.getByText("Fictional contribution recorded.").waitFor();
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByText("A fictional response.").waitFor();
 await page.goto(`${origin}/passkeys`,{waitUntil:"networkidle"});
 await page.getByLabel("Fictional contribution").fill("A fictional example contribution.");
 await page.getByRole("button",{name:"Use demo turn"}).click();
 await page.getByText("Your fictional contribution: A fictional example contribution.").waitFor();
 const duplicate=await page.evaluate(async()=>{const r=await fetch("/api/demo/passkey",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"submit-turn",body:"Another fictional turn",requestId:crypto.randomUUID()})});return r.status});
 assert.equal(duplicate,409,"A second turn must be rejected");
 await page.getByRole("button",{name:"Revoke my demo membership"}).click();
 await page.getByText("Demo membership revoked",{exact:true}).waitFor();
 const blocked=await page.evaluate(async()=>{const r=await fetch("/api/demo/passkey",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"submit-turn",body:"After revocation",requestId:crypto.randomUUID()})});return r.status});
 assert.equal(blocked,403,"A revoked membership must be rejected");
 await page.reload({waitUntil:"networkidle"});
 await page.getByText("Demo membership revoked",{exact:true}).waitFor();
 const counts=await page.getByText(/^Demo memberships: \d+ \(\d+ revoked\)$/).innerText();
 const match=counts.match(/Demo memberships: (\d+) \((\d+) revoked\)/);
 assert.ok(match && Number(match[1])>=1 && Number(match[2])>=1,"Expected a retained revoked demo membership");
 await page.getByText("No database discrepancies detected in these demo counts.").waitFor();
 await page.getByRole("button",{name:"Create demo recovery code"}).click();
 const recovery=await page.locator("[data-recovery-code]").innerText();
 assert.match(recovery,/^recovery_[A-Za-z0-9_-]{32}$/);
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 await page.getByLabel("Fictional handle").fill(ben);
 await page.getByText("Replace a lost demo passkey").click();
 await page.getByLabel("Demo recovery code").fill(recovery);
 await page.getByRole("button",{name:"Replace demo passkey"}).click();
 await page.getByText("Demo passkey replaced.",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Sign in with demo passkey"}).click();
 await page.getByText("Demo membership revoked",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 await page.getByLabel("Fictional handle").fill(ben);
 await page.getByText("Replace a lost demo passkey").click();
 await page.getByLabel("Demo recovery code").fill(recovery);
 await page.getByRole("button",{name:"Replace demo passkey"}).click();
 await page.getByText("Invalid demo handle or recovery code.").waitFor();
 console.log("Browser check passed: two passkey accounts, invitations, account-backed workshop privacy and responses, one-turn rule, revocation, reconciliation and recovery.");
} finally {await browser.close()}
