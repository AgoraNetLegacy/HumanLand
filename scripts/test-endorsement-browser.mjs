import {chromium} from "playwright-core";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1"||!origin||!/^http:\/\/localhost:\d+$/.test(origin))
  throw Error("Use an isolated demo only.");
const browser=await chromium.launch({executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
  args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")});
async function member(width){
  const handle="ev_"+randomBytes(5).toString("hex");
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
 const {page}=await member(390);
 const duplicateKeys=[];
 page.on("console",message=>{if(message.text().includes("two children with the same key"))duplicateKeys.push(message.text())});
 page.setDefaultTimeout(12000);
 const button=name=>page.getByRole("button",{name,exact:true});
 const toggle=name=>page.locator("summary").filter({hasText:name}).press("Enter");
 await page.goto(origin+"/account-workshops",{waitUntil:"networkidle"});
 await toggle("Create a fictional workshop");
 const form=page.locator("form").filter({has:button("Create lab workshop")});
 for(const [key,value] of Object.entries({title:"Fictional transit survey",question:"When did the buses run?",solving:"Measure delays",needToKnow:"Which routes were surveyed?",success:"Record the observed times"}))
  await form.locator('[name="'+key+'"]').fill(value);
 await button("Create lab workshop").click();
 await page.getByLabel("Fictional contribution",{exact:true}).fill("The survey covered seven days.");
 await button("Submit contribution").click();
 await button("Confirm and submit with passkey").click();
 await button("Open responses").click();
 const review="Review for private endorsement";
 await toggle(review);
 await button("Endorse version 1 privately").click();
 const dialog=page.getByRole("dialog");
 await dialog.getByRole("button",{name:"Cancel"}).click();
 await page.getByText(/Decision cancelled/).waitFor();
 await button("Endorse version 1 privately").click();
 await button("Confirm decision with passkey").click();
 await page.getByText("You endorse version 1",{exact:true}).waitFor();
 await page.reload({waitUntil:"networkidle"});
 await page.getByText("You endorse version 1",{exact:true}).waitFor();
 await toggle("Add a correction");
 await page.locator('details').filter({has:button("Add correction")}).locator('textarea[name="body"]').fill("Only weekdays were measured.");
 await button("Add correction").click();
 await toggle("You endorse an earlier version");
 await page.getByText(/Your endorsement does not cover version 2/).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const changes="Review changes to the evidence";
 await toggle(changes);
 await page.getByText(/You endorsed version 1. Your choice/).waitFor();
 await toggle(changes);
 const history=page.getByRole("region",{name:"My private history",exact:true});
 const openHistory=async()=>{
  await toggle("My private history");
  const response=page.waitForResponse(r=>r.url().endsWith("/api/demo/account-workshops")&&
    r.request().method()==="POST"&&r.request().postDataJSON().action==="my-history");
  await button("Show my private history").click();
  const snapshot=await response;
  assert.equal(snapshot.status(),200);
  assert.match(snapshot.headers()["cache-control"],/no-store/);
 };
 await openHistory();
 await button("Review 1 updated statement").press("Enter");
 await history.getByText("You endorsed version 1",{exact:true}).waitFor();
 await history.getByText("The survey covered seven days.",{exact:true}).waitFor();
 await history.getByText("Only weekdays were measured.",{exact:true}).waitFor();
 const link=history.getByRole("link",{name:"Review or withdraw in discussion"});
 assert.match(await link.getAttribute("href"),/#contribution-/);
 assert.ok(await history.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await toggle("My private history");
 await page.getByRole("group",{name:"History sections"}).waitFor({state:"detached"});
 await button("Withdraw endorsement").click();
 await page.locator("summary").filter({hasText:review}).waitFor();
 await page.locator("summary").filter({hasText:changes}).waitFor({state:"detached"});
 await page.reload({waitUntil:"networkidle"});
 await toggle(review);
 await button("Endorse version 2 privately").waitFor();
 await openHistory();
 await button("Endorsements").click();
 await history.getByText("No active endorsements in this workshop.").waitFor();
 await button("Close and clear view").click();
 await page.goto(origin+"/labs/reasoning#correction-trail",{waitUntil:"networkidle"});
 const exercise=page.getByRole("region",{name:"Correction exercise"});
 await toggle("Follow the correction");
 await exercise.getByText(/The project used finding 1/).waitFor();
 await toggle("Compare the two conclusions");
 await exercise.getByText(/The gap grew from 9 homes to 18/).waitFor();
 assert.ok(await exercise.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.deepEqual(duplicateKeys,[]);
 console.log("Passed cancellation, passkey, reload, correction, private history, withdrawal and revision review.");
}finally{await browser.close()}
