import {chromium} from "playwright-core";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1"||!origin||!/^http:\/\/localhost:\d+$/.test(origin))
  throw Error("Use an isolated demo only.");
const browser=await chromium.launch({executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
  args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")});
const topic="/challenges/review?topic=question-housing-affordability";
async function member(width){
  const handle="ev_"+randomBytes(5).toString("hex");
  const context=await browser.newContext({viewport:{width,height:860},reducedMotion:"reduce"});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
  await page.goto(origin+topic,{waitUntil:"networkidle"});
  await page.getByText("Join the local demo to contribute").waitFor();
  await page.goto(origin+"/passkeys?start=1",{waitUntil:"networkidle"});
  await page.getByLabel("Fictional handle").fill(handle);
  for(const name of [/Create account with a passkey/,/Confirm and sign in/,/Activate demo membership/])
    await page.getByRole("button",{name}).click();
  await page.getByRole("heading",{name:"Make it yours"}).waitFor();
  return {page,handle};
}
async function submit(page,name){
  const reply=page.waitForResponse(r=>r.url().endsWith("/api/demo/evidence-review"));
  await page.getByRole("button",{name,exact:true}).click();
  const response=await reply;
  assert.equal(response.status(),200);
}
try{
  const {page:a}=await member(320);
  const {page:b,handle}=await member(1200);
  await a.goto(origin+"/challenges",{waitUntil:"networkidle"});
  await a.getByLabel("Find a category or issue").fill("housing affordability");
  await a.getByRole("link",{name:/Contribute evidence/}).click();
  await a.getByLabel("What would you like to do?").selectOption("correction");
  await a.getByLabel("Original figure").selectOption({index:1});
  for(const [name,value] of Object.entries({source:"https://example.org/measure",publisher:"Demo publisher",
    period:"2025",area:"Canada",description:"Check the reported period against table 1.",limitation:"Only one year."}))
    await a.locator('#compose [name="'+name+'"]').fill(value);
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await submit(a,"Save private draft");
  await a.getByText(/Private draft ·/).waitFor();
  await b.goto(origin+"/challenges/review",{waitUntil:"networkidle"});
  assert.equal(await b.locator("article").count(),0);
  await a.getByLabel("Reviewer’s demo handle").fill(handle);
  await submit(a,"Send for review");
  await a.getByText(/Awaiting review ·/).waitFor();
  await b.reload({waitUntil:"networkidle"});
  await b.getByRole("combobox",{name:"Decision",exact:true}).selectOption("changes");
  await b.getByLabel("Why did you reach this decision?").fill("Please check the observation period.");
  await b.getByRole("checkbox").check();
  await submit(b,"Record decision");
  await b.getByText(/Changes requested ·/).waitFor();
  await a.reload({waitUntil:"networkidle"});
  await a.getByText(/Please check the observation period/).waitFor();
  await a.getByRole("button",{name:"Revise as a new draft"}).click();
  assert.equal(await a.getByLabel("Publisher").inputValue(),"Demo publisher");
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await a.goto(origin+"/challenges",{waitUntil:"networkidle"});
  await a.getByLabel("Find a category or issue").fill("housing affordability");
  await a.getByLabel("Country",{exact:true}).selectOption("Canada");
  await a.getByLabel("Province or territory").selectOption("British Columbia");
  await a.getByLabel("City or community").fill("New Westminster");
  await a.locator("details details").getByRole("link",{name:/Explore connections/}).click();
  await a.waitForLoadState("networkidle");
  const debt=a.getByRole("button",{name:"Household debt"});
  await debt.press("Enter");
  await a.getByText(/New Westminster.*Do renters borrow/).waitFor();
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await a.getByRole("link",{name:"Prepare a workshop"}).click();
  await a.locator('textarea[name="question"]:not([readonly])').waitFor();
  assert.match(await a.locator('textarea[name="question"]').inputValue(),/New Westminster.*Do renters borrow/);
  await a.goto(origin+"/challenges/connections?topic=question-housing-affordability",{waitUntil:"networkidle"});
  await debt.click();
  await a.getByRole("link",{name:/Explore Household debt/}).click();
  await a.getByRole("heading",{name:"Household debt",exact:true}).waitFor();
  await a.waitForLoadState("networkidle");
  await a.getByRole("button",{name:"Housing affordability"}).click();
  await a.getByRole("link",{name:/Support or challenge/}).click();
  const target=a.locator('#compose select[name="target"]');
  assert.match(await target.inputValue(),/Housing affordability → Household debt.*Do renters borrow/);
  for(const [name,value] of Object.entries({source:"https://example.org/panel",publisher:"Sample panel",
    period:"2025",area:"Canada",description:"Check income loss.",limitation:"Survey response bias."}))
    await a.locator('#compose [name="'+name+'"]').fill(value);
  await submit(a,"Save private draft");
  await a.getByText(/Private draft ·/).waitFor();
  await a.getByLabel("Reviewer’s demo handle").fill(handle);
  await submit(a,"Send for review");
  await a.getByText(/Awaiting review ·/).waitFor();
  await b.reload({waitUntil:"networkidle"});
  await b.locator("#incoming").getByText(/Housing affordability → Household debt.*Do renters borrow/).waitFor();
  assert.equal((await b.request.get(origin+"/challenges/connections?topic=bad")).status(),404);
  assert.equal((await b.request.get(origin+topic+"&link=bad")).status(),404);
  await a.goto(origin+"/challenges/dependencies",{waitUntil:"networkidle"});
  const lost=a.getByRole("button",{name:"What if access is lost?"});
  await lost.press("Enter");
  await a.getByText(/New Westminster.*usual process for approval of rental applications/).waitFor();
  const result=a.getByRole("status").filter({hasText:/affected/});
  await result.getByText(/2 affected · 1 with/).waitFor();
  await a.getByLabel("Decision maker for option 3").selectOption("A");
  await result.getByText(/3 affected · 0 with/).waitFor();
  await a.getByLabel("Decision maker for option 3").selectOption("");
  await result.getByText(/1 with unknown control/).waitFor();
  await a.getByRole("button",{name:"Reset example"}).click();
  await result.getByText(/2 affected · 1 with/).waitFor();
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await a.getByRole("link",{name:"Prepare a workshop"}).click();
  await a.locator('textarea[name="question"]:not([readonly])').waitFor();
  assert.match(await a.locator('textarea[name="question"]').inputValue(),/New Westminster.*usual process for approval of rental applications/);
  await a.goto(origin+"/challenges/dependencies",{waitUntil:"networkidle"});
  await lost.click();
  await a.getByRole("link",{name:/Contribute evidence/}).click();
  assert.match(await target.inputValue(),/usual process for approval of rental applications/);
  for(const [name,value] of Object.entries({source:"https://example.org/rent",publisher:"Demo agency",
    period:"2025",area:"Canada",description:"Check the appeals process.",limitation:"One provider."}))
    await a.locator('#compose [name="'+name+'"]').fill(value);
  await submit(a,"Save private draft");
  await a.getByText(/Private draft ·/).waitFor();
  await a.getByLabel("Reviewer’s demo handle").fill(handle);
  await submit(a,"Send for review");
  await a.locator("article:target").getByText(/Awaiting review ·/).waitFor();
  await b.reload({waitUntil:"networkidle"});
  await b.locator("#incoming").getByText(/usual process for approval of rental applications/).waitFor();
  assert.equal((await b.request.get(origin+topic+"&dependency=bad")).status(),404);
  console.log("Passed dependency exercise, scoped workshop and assigned review.");
  console.log("Passed connection navigation, scoped drafts and review handoff.");
  console.log("Passed private draft, assignment, feedback and revision on two accounts.");
}finally{await browser.close()}
