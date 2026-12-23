// Only use an isolated, disposable demo. This creates four fictional accounts.
import {chromium} from "playwright-core";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";

const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
const executablePath=process.env.HUMANLAND_BROWSER_TEST_CHROMIUM;
const args=JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]");
if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1" || !origin || !executablePath ||
  !/^http:\/\/localhost:\d+$/.test(origin) || new URL(origin).origin!==origin ||
  !Array.isArray(args) || !args.every(a=>typeof a==="string"))throw Error("Requires an explicit local fixture lab and Chrome.");
const suffix=randomBytes(4).toString("hex");
const browser=await chromium.launch({executablePath,args,headless:true});
const visit=(page,url)=>page.goto(url,{waitUntil:"networkidle"});
const button=(page,name)=>page.getByRole("button",{name,exact:typeof name==="string"});
const fits=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
async function participant(label){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
  await visit(page,origin+"/passkeys?start=1");
  await page.getByLabel("Fictional handle").fill(label+suffix);
  await button(page,"Create account with a passkey").click();
  await button(page,/Confirm and sign in/).click();
  await button(page,/Activate demo membership/).click();
  await page.getByRole("heading",{name:"Make it yours"}).waitFor();
  return page;
}
try {
  const owner=await participant("oak"),author=await participant("ash");
  const reporter=await participant("fern"),moderator=await participant("elm");
  await visit(owner,origin+"/circles");
  await owner.getByText("Start a circle",{exact:true}).click();
  await owner.getByLabel("Circle name").fill("Fictional wells "+suffix);
  await owner.getByLabel("Shared purpose").fill("Protect the shared well in a fictional village.");
  await owner.getByLabel("Opening question").fill("Who tests our shared well?");
  await button(owner,"Create and join circle").click();
  await owner.waitForURL(/circles\?c=/);
  const circle=owner.url();
  for(const page of [author,reporter,moderator]){
    await visit(page,circle);
    await page.getByText(/Participation rules · Version 1/).waitFor();
    await button(page,"Join circle").click();
    await page.getByLabel("Your question").waitFor();
  }
  await moderator.getByText("Volunteer to moderate",{exact:true}).click();
  await button(moderator,"Offer to moderate").click();
  await moderator.getByText("Volunteer request sent",{exact:true}).waitFor();
  await visit(owner,circle);
  await owner.getByText("Steward tools",{exact:true}).click();
  await button(owner,"Appoint elm"+suffix).click();
  await button(owner,"Remove moderator elm"+suffix).waitFor();
  const text="Which institution should publish water quality tests?";
  await author.getByLabel("Your question").fill(text);
  await button(author,"Share question").click();
  await button(author,"Replace question").waitFor();
  await visit(reporter,circle);
  await button(reporter,"Follow on Explore").click();
  await button(reporter,"Unfollow").waitFor();
  await visit(reporter,origin);
  await reporter.getByRole("link",{name:text,exact:true}).click();
  await reporter.waitForLoadState("networkidle");
  await reporter.getByText("Report or block",{exact:true}).click();
  await button(reporter,"Send for review").click();
  await reporter.getByText(/Report sent/).waitFor();
  await visit(moderator,circle);
  await button(moderator,/Hide · Rule applies/).click();
  await moderator.getByRole("heading",{name:"Question reviews"}).waitFor({state:"hidden"});
  await visit(reporter,origin);
  assert.ok(!(await reporter.content()).includes(text));
  await visit(author,circle);
  const appeal=button(author,"Appeal decision");
  await appeal.focus();
  await author.keyboard.press("Enter");
  await author.getByText(/Awaiting independent review/).waitFor();
  await fits(author);
  await visit(moderator,circle);
  assert.equal(await button(moderator,/Restore ·/).count(),0);
  await visit(owner,circle);
  await fits(owner);
  await button(owner,/Restore · Rule misapplied/).click();
  await owner.getByRole("heading",{name:"Question reviews"}).waitFor({state:"hidden"});
  await visit(reporter,origin);
  await reporter.getByRole("link",{name:text,exact:true}).waitFor();
  await fits(reporter);
  console.log("Passed mobile moderation, hidden feed, keyboard appeal and independent restoration.");
} finally {await browser.close()}
