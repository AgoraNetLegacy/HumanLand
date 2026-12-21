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
 await registerAndSignIn(alice);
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
 await page.getByRole("button",{name:"Revoke my demo membership"}).click();
 await page.getByText("Demo membership revoked",{exact:true}).waitFor();
 await page.reload({waitUntil:"networkidle"});
 await page.getByText("Demo membership revoked",{exact:true}).waitFor();
 const counts=await page.getByText(/^Demo memberships: \d+ \(\d+ revoked\)$/).innerText();
 const match=counts.match(/Demo memberships: (\d+) \((\d+) revoked\)/);
 assert.ok(match && Number(match[1])>=1 && Number(match[2])>=1,"Expected a retained revoked demo membership");
 await page.getByText("No database discrepancies detected in these demo counts.").waitFor();
 await page.getByRole("button",{name:"Sign out"}).click();
 await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
 console.log("Browser check passed: two fictional passkeys, invitation revocation and redemption, membership revocation, reconciliation and sign-out.");
} finally {await browser.close()}
