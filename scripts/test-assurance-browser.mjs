// Exercise the default policy with a virtual WebAuthn device and fictional data.
// This checks protocol and UI behaviour, never physical human presence.
import {setTimeout as delay} from "node:timers/promises";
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
 await page.goto(origin+"/account-workshops",{waitUntil:"networkidle"});
 assert.equal(await page.getByRole("link",{name:/Sign in with your passkey/}).getAttribute("href"),"/passkeys?start=1&mode=signin");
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
 async function createWorkshop(number){
  await page.goto(origin+"/account-workshops",{waitUntil:"networkidle"});
  await page.getByText("Create a fictional workshop",{exact:true}).click();
  assert.equal(await page.locator('[name="participationChecks"]').count(),0);
  for(const name of ["title","question","solving","needToKnow","success"])
   await page.locator('textarea[name="'+name+'"]').fill("Fictional "+name+" for testing "+number);
  await click("Create lab workshop");
  await page.waitForURL(/\?w=/);
 }
 await createWorkshop(1);
 await page.getByText("Step 1 of 7 · Define the problem",{exact:true}).waitFor();
 await page.getByText("Invite people before anyone submits",{exact:true}).waitFor();
 const invitations=page.locator("summary").filter({hasText:"Invite a participant"});
 await invitations.click();
 await page.getByLabel("Fictional participant handle").waitFor();
 await invitations.click();
 const draft=page.getByLabel("Fictional contribution");
 const check=page.getByRole("dialog",{name:"Confirm your contribution"});
 const recorded=page.getByText("Fictional contribution recorded.",{exact:true});
 const submit=()=>click("Submit contribution");
 await page.getByRole("link",{name:/Write now/}).click();
 await page.getByText("Draft privacy and storage",{exact:true}).click();
 await page.getByLabel("Keep this draft in memory only").check();
 const text="Check that this fictional draft survives.";
 await draft.fill(text);
 // Losing the session while typing must not navigate, reload or silently submit.
 await page.context().clearCookies({name:"humanland-passkey-lab-session"});
 await submit();
 await click("Sign in again as "+handle);
 await page.getByText(/Signed in again. Review your draft/).waitFor();
 assert.equal(await draft.inputValue(),text);
 assert.equal(await recorded.count(),0);
 await submit();
 await click("Back to draft");
 assert.equal(await draft.inputValue(),text);
 await submit();
 await click("Confirm and submit with passkey");
 await recorded.waitFor();
 await draft.waitFor({state:"detached"});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log("In-place sign-in and cancellation preserved the memory-only draft.");
 // Exercise real draws through the UI. Each single-member workshop gives
 // one initial turn and one response. Never read or set the stored allowance.
 const firstWorkshop=page.url();
 const overview=page.getByRole("region",{name:"This round at a glance"});
 assert.equal(await overview.count(),0,"Private turns stay out of the overview");

 for(let turn=1;turn<=7;turn++){
  if(turn%2){
   await page.getByRole("region",{name:"Next step"}).getByRole("button",{name:"Open responses"}).click();
   assert.ok(await page.getByLabel("Respond to").inputValue(),"The sole eligible idea should be selected");
  }else await createWorkshop(1+turn/2);
  if(turn===1){
   const unanswered=overview.getByRole("button",{name:"1 No replies"});
   await unanswered.first().waitFor();
   assert.equal(await overview.count(),1,"Show the round overview only once");
   assert.equal(await unanswered.count(),1,"Duplicate unanswered controls");
   await unanswered.click();
   await overview.getByRole("link",{name:text}).click();
   await page.locator("article:target").filter({hasText:text}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await unanswered.click();
  }
  const body="Fictional follow-up contribution "+turn+" for this discussion.";
  await draft.fill(body);
  await submit();
  await check.or(recorded).waitFor();
  const due=await check.isVisible();
  if(due){
   await click("Back to draft");
   assert.equal(await draft.inputValue(),body);
   assert.ok(await page.evaluate(expected=>Object.keys(sessionStorage).some(key=>
    key.startsWith("humanland:draft:v2:account:")&&JSON.parse(sessionStorage.getItem(key)).body===expected),body),
    "The draft must be saved before reloading");
   await page.reload({waitUntil:"domcontentloaded"});
   // Server HTML contains an empty, disabled field until the tab draft is restored.
   await page.locator("#write textarea:enabled").first().waitFor();
   assert.equal(await draft.inputValue(),body);
   if(turn%2)assert.ok(await page.getByLabel("Respond to").inputValue());
   await submit();
   await check.waitFor();
   if(await check.getByText(/Cloudflare checks for automation/).isVisible()){
    await click("Load Cloudflare check");
    await click("Verify and submit");
   }else await click("Confirm and submit with passkey");
  }
  await recorded.waitFor();
  await draft.waitFor({state:"detached"});
  if(due){
   console.log("Scheduled check on subsequent turn",turn,"survived refresh and preserved draft.");
   break;
  }
  assert.ok(turn<7,"Expected a scheduled check by the seventh subsequent turn");
 }
 // The draft and scheduled-check exercises consume up to six checkpoint
 // requests. Poll creation, voting and objection review can add seven more.
 // Start the next group outside the real 12-per-minute account window.
 console.log("Waiting one request window before the poll and objection checks.");
 await delay(61_000);
 await page.goto(firstWorkshop,{waitUntil:"networkidle"});
 await page.getByRole("link",{name:/Try the guided workshop/}).waitFor();
 assert.equal(await invitations.count(),0);
 await page.getByText("Create a demo poll",{exact:true}).click();
 await page.getByText(/A fresh passkey confirmation casts that vote immediately/).waitFor();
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
 await page.getByText(/Confirming with your passkey casts that vote immediately/).waitFor();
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
 const findings=page.getByRole("region",{name:"Workshop findings"});
 assert.equal(await findings.count(),0);
 await page.getByLabel("Proposed finding").fill("Residents have limited access to the evening bus.");
 await page.getByLabel("Disagreement or uncertainty").fill("Weekend coverage is unknown.");
 await click("Propose finding for review");
 await findings.getByText("Approved findings · 0").waitFor();
 await findings.getByText(/Identify supporting evidence/).first().waitFor();
 await findings.getByRole("link",{name:"Awaiting review"}).click();
 await page.getByLabel("Raise an objection").fill("Check the new timetable.");
 await click("Record objection");
 await findings.getByText("Disagreement · 1 open · 0 preserved").waitFor();
 const response="The new schedule is still pending.";
 const reason=page.getByLabel("Response or reason to preserve");
 const confirmation=page.getByRole("dialog",{name:"Confirm preserving the objection",exact:true});
 const preview=confirmation.getByText(response,{exact:true});
 await reason.fill(response);
 await click("Preserve and address");
 await preview.waitFor();
 await confirmation.getByRole("button",{name:"Cancel",exact:true}).click();
 await page.getByText("Decision cancelled. Nothing was submitted.",{exact:true}).first().waitFor();
 assert.equal(await reason.inputValue(),response);
 await findings.getByText("Disagreement · 1 open · 0 preserved").waitFor();
 await click("Preserve and address");
 await preview.waitFor();
 await confirmation.getByRole("button",{name:"Confirm decision with passkey",exact:true}).click();
 await findings.getByText("Disagreement · 0 open · 1 preserved").waitFor();
 await findings.getByText("Explore findings by phase").click();
 await findings.getByText(/Response recorded · The new schedule/).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log("Pending findings, evidence gaps and preserved objections verified at phone width.");
}finally{await browser.close()}
