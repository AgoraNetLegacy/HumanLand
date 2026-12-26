// Exercise the default policy with a virtual WebAuthn device and fictional data.
// This checks protocol and UI behaviour, never physical human presence.
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {chromium} from "playwright-core";

const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
const db=new URL(process.env.DATABASE_URL||"");
if(origin!=="http://localhost:3003"||process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1"||
   !["/humanland_test","/humanland_assurance_test"].includes(db.pathname)||!["localhost","127.0.0.1"].includes(db.hostname)||
   process.env.HUMANLAND_ASSURANCE_FIXTURE==="1")throw Error("Use the isolated assurance CI setup.");
const browser=await chromium.launch({executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
 args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const cdp=await page.context().newCDPSession(page);
 await cdp.send("WebAuthn.enable");
 await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
 const click=name=>page.getByRole("button",{name,exact:true}).click();
 const handle="assure"+randomBytes(5).toString("hex");
 await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
 await page.getByLabel("Fictional handle").fill(handle);
 await click("Create demo passkey");
 await page.getByText("Passkey registered.",{exact:false}).waitFor();
 await click("Sign in with demo passkey");
 await page.getByText("Signed in to this lab as").waitFor();
 await click("Generate demo invitation");
 await page.getByLabel("Demo invitation").fill(await page.locator("code").innerText());
 await click("Redeem demo invitation");
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 await page.goto(origin+"/account-workshops",{waitUntil:"networkidle"});
 await page.getByText("Create a fictional workshop",{exact:true}).click();
 assert.equal(await page.locator('[name="participationChecks"]').count(),0);
 for(const name of ["title","question","solving","needToKnow","success"])
  await page.locator('textarea[name="'+name+'"]').fill("Fictional "+name+" for testing");
 await click("Create lab workshop");
 await page.waitForURL(/\?w=/);
 const draft=page.getByLabel("Fictional contribution");
 const confirm=async()=>{
  await click("Start or renew check");
  await click("Confirm with passkey");
  await page.getByText(/Check accepted until/).waitFor();
 };
 await draft.fill("Check that this fictional draft survives.");
 await click("Submit demo contribution");
 await page.getByText(/Complete the fresh participation check/).waitFor();
 await confirm();
 assert.equal(await draft.inputValue(),"Check that this fictional draft survives.");
 await click("Submit demo contribution");
 await page.getByText("Fictional contribution recorded.").waitFor();
 await page.getByText("Your turn is used",{exact:false}).waitFor();
 await page.getByText("Create a demo poll",{exact:true}).click();
 await page.getByLabel("Poll question").fill("Which fictional option?");
 await page.getByLabel("Options, one per line").fill("First option\nSecond option");
 assert.equal(await page.locator('[name="checkMode"]').count(),0);
 // An authenticated caller bypassing the UI must still be stopped.
 const direct=await page.request.post(origin+"/api/demo/account-workshops",{headers:{Origin:origin},
  data:{workshopId:new URL(page.url()).searchParams.get("w"),expectedHandle:handle,action:"poll-create",
   question:"Direct attempt",options:["Yes","No"],major:false,preferPasskey:true}});
 assert.equal(direct.status(),428);
 await click("Open demo poll");
 await page.getByRole("dialog").getByText("Cancel",{exact:true}).click();
 await page.getByText(/Decision cancelled/).waitFor();
 assert.equal(await page.getByLabel("Poll question").inputValue(),"Which fictional option?");
 await click("Open demo poll");
 await click("Confirm decision with passkey");
 await page.getByLabel("First option").waitFor();
 const optionCount=await page.locator('input[name="choice"]').count();
 assert.equal(optionCount,2);
 await page.getByLabel("First option").check();
 await click("Review vote");
 const review=page.getByRole("dialog",{name:"Review your vote"});
 await review.getByText("Your choice: First option",{exact:true}).waitFor();
 await click("Change answer");
 await page.getByLabel("Second option").check();
 await click("Review vote");
 await review.getByText("Your choice: Second option",{exact:true}).waitFor();
 await click("Confirm and cast with passkey");
 await page.getByText(/Your demo vote was recorded/).waitFor();
 console.log("First turn and separate vote required fresh passkeys. Draft survived.");
}finally{await browser.close()}
