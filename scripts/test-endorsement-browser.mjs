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
 await button("Withdraw endorsement").click();
 await page.reload({waitUntil:"networkidle"});
 await toggle(review);
 await button("Endorse version 2 privately").waitFor();
 console.log("Passed cancellation, passkey, reload, correction, withdrawal and revision review.");
}finally{await browser.close()}
