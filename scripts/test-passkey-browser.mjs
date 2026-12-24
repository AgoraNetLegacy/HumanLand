// Optional isolated browser check. It creates three fictional test accounts on a running LOCAL lab.
import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { verifyPublicRecord } from "../lib/public-record.mjs";

if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1") throw new Error("Set HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES=1 after starting an isolated, fictional-data-only lab.");
const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN||"http://localhost:3000";
const url=new URL(origin);
if(url.protocol!=="http:" || url.hostname!=="localhost" || url.origin!==origin || url.pathname!=="/" || url.search || url.hash || url.username || url.password) throw new Error("Browser tests are limited to an explicit localhost origin.");
const executablePath=process.env.HUMANLAND_BROWSER_TEST_CHROMIUM;
if(!executablePath)throw new Error("Set HUMANLAND_BROWSER_TEST_CHROMIUM to a Chromium or Chrome executable.");
const args=JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]");
if(!Array.isArray(args) || !args.every(a=>typeof a==="string"))throw new Error("Browser args must be a JSON array of strings.");
const suffix=randomBytes(5).toString("hex"), workshopTitle="Fictional account workshop "+suffix, alice=`testa${suffix}`,ben=`testb${suffix}`,casey=`testc${suffix}`;
const browser=await chromium.launch({executablePath,headless:true,args});
const context=await browser.newContext({reducedMotion:"reduce"});
const page=await context.newPage();
// Exercise the browser response to a short, scoped refusal without exhausting
// shared budgets. The next manual click goes to the real isolated app.
async function checkManualRetry(action,buttonName,label){
 const path=origin+"/api/demo/account-workshops";
 let attempts=0,payload;
 const intercept=async route=>{
  const request=route.request();
  if(request.method()!=="POST"||request.postDataJSON().action!==action)return route.continue();
  attempts++;
  payload=request.postDataJSON();
  return route.fulfill({status:429,headers:{"Retry-After":"2","Cache-Control":"no-store"},json:{error:"Fictional budget exhausted."}});
 };
 const button=page.getByRole("button",{name:buttonName});
 await page.route(path,intercept);
 try{
  await button.click();
  await page.getByText("This "+label+" was rate limited.",{exact:false}).waitFor();
  assert.ok(await button.isDisabled());
  await page.getByText("You can retry your "+label+" now.",{exact:false}).waitFor();
  assert.ok(await button.isEnabled());
  assert.equal(attempts,1,"Reaching the retry time must never submit an action");
  assert.ok(payload.requestId);
 }finally{await page.unroute(path,intercept)}
 const submitted=page.waitForRequest(r=>r.url()===path&&r.method()==="POST"&&r.postDataJSON().action===action);
 await button.click();
 assert.deepEqual((await submitted).postDataJSON(),payload,"Manual retry must preserve input and reuse the request ID");
}
try {
 const cdp=await context.newCDPSession(page);
 await cdp.send("WebAuthn.enable");
 await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
 // The guided demo is a separate route, not a login or public identity.
 const guideContext=await browser.newContext({viewport:{width:390,height:844}});
 try {
  const guidePage=await guideContext.newPage();
  await guidePage.goto(origin,{waitUntil:"networkidle"});
  await guidePage.getByRole("heading",{name:"Explore discussions"}).waitFor();
  assert.ok(await guidePage.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Membership",exact:true}).isVisible(),"Mobile navigation must show membership");
  assert.equal(await guidePage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"The mobile directory must not overflow");
  await guidePage.getByRole("link",{name:"Projects",exact:true}).press("Enter");
  await guidePage.waitForURL(origin+"/projects",{waitUntil:"networkidle"});
  const homes=guidePage.getByRole("slider",{name:"Homes within a 10-minute walk"});
  await homes.press("End");
  await guidePage.getByText("Target met",{exact:true}).waitFor();
  await guidePage.getByRole("button",{name:"Reset to 72 homes"}).press("Enter");
  await guidePage.getByText("Target missed by 18 homes",{exact:true}).waitFor();
  assert.ok(await guidePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Projects must fit mobile");
  await guidePage.goto(origin,{waitUntil:"networkidle"});
  await guidePage.getByRole("link",{name:/Needs evidence/}).click();
  await guidePage.getByRole("heading",{name:"Try it yourself"}).waitFor();
  await guidePage.getByText("Compare the two arguments",{exact:true}).first().press("Enter");
  const comparison=guidePage.getByRole("region",{name:"Argument comparison"});
  await comparison.locator("p").filter({hasText:"ten-minute walk on a map"}).waitFor();
  const left=comparison.getByRole("combobox",{name:"Argument A"});
  const right=comparison.getByRole("combobox",{name:"Argument B"});
  const first=await left.inputValue(),second=await right.inputValue();
  await left.selectOption(second);
  await comparison.locator("select").nth(1).locator("option:checked").filter({hasText:"Evidence claim"}).waitFor({state:"attached"});
  assert.equal(await right.inputValue(),first);
  assert.equal(await left.inputValue(),second);
  assert.ok(await guidePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Comparison must fit mobile");
  await guidePage.getByRole("button",{name:"List view",exact:true}).press("Enter");
  const ordered=guidePage.getByRole("list",{name:"Statements in discussion order"});
  await ordered.waitFor();
  assert.equal(await ordered.getByRole("listitem").count(),2);
  await guidePage.getByRole("link",{name:"Question an assumption",exact:true}).click();
  await guidePage.getByRole("heading",{name:/Every student who needs/}).waitFor();
  await guidePage.getByRole("link",{name:"Ready for a test",exact:true}).click();
  await guidePage.getByRole("heading",{name:/Try evening appointments/}).waitFor();
  await guidePage.goto(origin,{waitUntil:"networkidle"});
  await guidePage.getByRole("link",{name:/See all circles/}).click();
  await guidePage.waitForLoadState("networkidle");
  await guidePage.getByLabel("Search circles").fill("water");
  assert.equal(await guidePage.getByRole("link",{name:/Homes for everyone/}).count(),0);
  assert.equal(await guidePage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"Mobile circles must fit");
  await guidePage.getByRole("link",{name:/Water commons/}).click();
  await guidePage.getByText(/Join to see the question board/).waitFor();
  assert.equal(await guidePage.getByLabel("Your question").count(),0);
  await guidePage.goto(origin,{waitUntil:"networkidle"});
  await guidePage.getByRole("button",{name:"Guided demo",exact:true}).click();
  await guidePage.getByRole("link",{name:"Open workshop"}).click();
  await guidePage.waitForURL("**/workshop");
  await guidePage.waitForLoadState("networkidle");
  await guidePage.locator("#participant").selectOption("alice");
  await guidePage.getByText("Share your perspective").waitFor();
  const editor=guidePage.getByLabel("Your contribution");
  const memory=guidePage.getByRole("checkbox",{name:"Keep this draft in memory only"});
  await memory.check();
  await editor.fill("Ephemeral fictional text");
  assert.ok(await guidePage.evaluate(()=>![JSON.stringify(localStorage),JSON.stringify(sessionStorage)].join("").includes("Ephemeral fictional text")));
  await guidePage.reload({waitUntil:"networkidle"});
  assert.equal(await editor.inputValue(),"");
  await editor.fill("Discarded fictional text");
  const savedDraft=()=>guidePage.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("humanland:draft:v2:guided:")));
  assert.equal((await savedDraft()).length,1);
  guidePage.once("dialog",dialog=>dialog.accept());
  await guidePage.getByRole("button",{name:"Discard draft"}).click();
  assert.equal(await editor.inputValue(),"");
  assert.equal((await savedDraft()).length,0);
  await guidePage.getByLabel("Your contribution").fill("A fictional guided contribution.");
  await guidePage.getByRole("button",{name:"Share contribution"}).click();
  await guidePage.getByRole("button",{name:/Turn used/}).waitFor();
  await guidePage.goto(origin,{waitUntil:"networkidle"});
  await guidePage.getByLabel("Search discussions and findings").fill("nonmatchingqueryxyz");
  await guidePage.getByRole("heading",{name:"No matching discussions"}).waitFor();
  await guidePage.getByRole("button",{name:"Clear search"}).click();
  await guidePage.getByRole("link",{name:"Open workshop"}).waitFor();
  await guidePage.goto(origin+"/labs",{waitUntil:"networkidle"});
  await guidePage.getByRole("link",{name:/Compare admission methods/}).click();
  await guidePage.getByRole("heading",{name:"Who gets a turn?"}).waitFor();
  await guidePage.waitForLoadState("networkidle");
  const scenarios=guidePage.getByLabel("Choose a fictional scenario");
  const table=guidePage.getByRole("table");
  const counts=label=>table.getByRole("row",{name:new RegExp("^"+label)}).locator("td").allTextContents();
  assert.equal(await scenarios.inputValue(),"sharedControl");
  assert.deepEqual(await counts("Extra turns"),["1","1"]);
  assert.deepEqual(await counts("Count discrepancies"),["0","0"]);
  await scenarios.selectOption("missingWitness");
  await guidePage.getByText("Witness decision · pending",{exact:true}).waitFor();
  assert.deepEqual(await counts("Codes issued"),["2","0"]);
  assert.deepEqual(await counts("Intended participants"),["0","2"]);
  assert.ok(await guidePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Admission results should fit a narrow screen");
  const jsonLink=await guidePage.getByRole("link",{name:/Download all 13 comparisons/}).getAttribute("href");
  assert.ok(jsonLink.startsWith("data:application/json;charset=utf-8,"));
  const trial=JSON.parse(decodeURIComponent(jsonLink.slice(jsonLink.indexOf(",")+1)));
  assert.equal(trial.humanUniquenessProven,false);
  assert.equal(trial.cases.length,13);
  assert.equal(trial.peer.length,6);
  await guidePage.goto(origin+"/labs",{waitUntil:"networkidle"});
  await guidePage.getByRole("link",{name:/Explore the reasoning map/}).click();
  await guidePage.getByRole("heading",{name:"Can one objection survive a crowd?"}).waitFor();
  await guidePage.waitForLoadState("networkidle");
  const map=guidePage.getByRole("region",{name:"Reasoning map"});
  await map.getByRole("button",{name:"Challenge link"}).first().click();
  await map.getByText("Link challenged",{exact:true}).waitFor();
  await map.getByRole("button",{name:"Explore this idea"}).first().click();
  await map.getByRole("button",{name:"Restore suggestion"}).click();
  assert.equal(await map.getByText("Link challenged",{exact:true}).count(),0);
  await map.getByLabel("Explore a statement").selectOption({index:15});
  await map.getByText("Showing 8 of 11 connections",{exact:false}).waitFor();
  await map.getByRole("button",{name:"Show more connections"}).click();
  await map.getByText("Showing 11 of 11 connections",{exact:false}).waitFor();
  await map.getByRole("button",{name:/Challenges/}).click();
  await map.getByLabel("Explore a statement").selectOption({index:2});
  await map.getByText("Originals and sources (26)",{exact:true}).click();
  await map.getByText(/Reader 015 · Challenges the claim/).waitFor();
  assert.ok(await guidePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"The reasoning map should fit a narrow screen");
  await map.getByRole("button",{name:"List view",exact:true}).click();
  await map.getByRole("listitem").filter({hasText:"Reader 015"}).getByText("Challenges the claim",{exact:true}).waitFor();
  await map.getByRole("button",{name:"Map",exact:true}).click();
  await map.getByLabel("Discussion round").selectOption({index:4});
  await map.getByRole("button",{name:/Questions/}).click();
  await map.locator("p").filter({hasText:"Could an elected cooperative manage the wells?"}).waitFor();
  await guidePage.goto(origin+"/labs",{waitUntil:"networkidle"});
  await guidePage.getByRole("link",{name:"View recorded Midnight exercise"}).click();
  await guidePage.getByRole("heading",{name:"Private speaking turns"}).waitFor();
  await guidePage.getByText("networkVerified: false",{exact:true}).waitFor();
  const evidenceResponse=await guidePage.request.get(origin+"/api/demo/midnight-evidence");
  assert.equal(evidenceResponse.status(),200);
  const evidence=await evidenceResponse.json();
  assert.equal(evidence.proofOfHumanity,false);
  assert.equal(evidence.network,"undeployed");
  assert.equal(evidence.events.length,7);
 } catch(error) {console.error("Guided demo:",await guideContext.pages()[0]?.locator("main").innerText());throw error} finally {await guideContext.close()}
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
 await page.goto(origin+"/circles",{waitUntil:"networkidle"});
 await page.getByText("Start a circle",{exact:true}).click();
 const circleName="Fictional parks "+suffix;
 await page.getByLabel("Circle name").fill(circleName);
 await page.getByRole("combobox",{name:"Topic",exact:true}).selectOption("Other");
 await page.getByLabel("Shared purpose").fill("Look after our fictional parks.");
 await page.getByLabel("Opening question").fill("Who checks the park trails?");
 await page.getByRole("button",{name:"Create and join circle"}).click();
 await page.getByRole("heading",{name:circleName,exact:true}).waitFor();
 await page.getByText("Steward tools",{exact:true}).click();
 await page.getByLabel("Shared purpose").fill("Care for our fictional park trails in winter.");
 await page.getByRole("button",{name:"Publish revision"}).click();
 await page.getByText(/Participation rules · Version 2/).waitFor();
 await page.getByText("Leave this circle",{exact:true}).click();
 await page.getByRole("button",{name:"Confirm and leave"}).click();
 await page.getByRole("button",{name:"Join circle"}).waitFor();
 await page.goto(origin+"/circles?c=water",{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Save privately"}).click();
 await page.getByRole("button",{name:"Remove private save"}).waitFor();
 await page.getByRole("button",{name:"Join circle"}).click();
 const idea="Who should test this fictional water supply?";
 await page.getByLabel("Your question").fill(idea);
 await page.getByRole("button",{name:"Share question"}).click();
 await page.getByRole("link",{name:/Use this question in a private workshop/}).click();
 await page.locator('textarea[name="question"]').waitFor();
 assert.equal(await page.locator('textarea[name="question"]').inputValue(),idea);
 assert.equal(await page.locator('textarea[name="solving"]').inputValue(),"");
 assert.ok(!page.url().includes(encodeURIComponent(idea)));
 await page.goto(origin+"/passkeys",{waitUntil:"networkidle"});
 await page.getByRole("link",{name:"Open the account-backed workshop experiment"}).click();
 await page.waitForLoadState("networkidle");
 await page.getByText("Create a fictional workshop").click();
 const form=page.locator("form").filter({has:page.getByRole("button",{name:"Create lab workshop"})});
 for(const [name,value] of Object.entries({title:workshopTitle,question:"What should we improve?",solving:"A fictional problem",needToKnow:"What is known",success:"A testable next step"})) await form.locator(`[name="${name}"]`).fill(value);
 await form.getByRole("button",{name:"Create lab workshop"}).click();
 await page.waitForURL(/\?w=/);
 await page.getByText("Turn open; see available actions",{exact:false}).waitFor();
 await page.getByRole("heading",{name:"Your next actions"}).waitFor();
 await page.getByRole("link",{name:/Define the problem — initial turn/}).waitFor();
 const workshopUrl=page.url();
 const workshopId=new URL(workshopUrl).searchParams.get("w");
 const visitorContext=await browser.newContext();
 try {
  const visitor=await visitorContext.newPage();
  await visitor.goto(origin,{waitUntil:"networkidle"});
  assert.equal(await visitor.getByRole("heading",{name:workshopTitle,exact:true}).count(),0,"An unpublished account workshop must not appear in the directory");
  await visitor.goto(origin+"/account-workshops?w="+encodeURIComponent(workshopId),{waitUntil:"networkidle"});
  assert.equal(await visitor.getByRole("heading",{name:workshopTitle,exact:true}).count(),0,"An anonymous visitor must not access the workshop");
 } finally {await visitorContext.close()}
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
 await page.getByRole("button",{name:"Generate demo invitation"}).click();
 const thirdCode=await page.locator("code").innerText();
 await signOut();await registerAndSignIn(casey);
 await page.getByLabel("Demo invitation").fill(thirdCode);
 await page.getByRole("button",{name:"Redeem demo invitation"}).click();
 await page.getByText("Demo membership active",{exact:true}).waitFor();
 // An invitation gives no access until the intended recipient accepts.
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 for(const handle of [ben,casey]){
  await page.getByLabel("Fictional participant handle").fill(handle);
  await page.getByRole("button",{name:"Send invitation"}).click();
  await page.getByText("Invitation requested for "+handle+".",{exact:false}).waitFor();
 }
 assert.equal(await page.getByText(new RegExp(`Participants:.*${ben}`)).count(),0);
 const oldAdd=await page.evaluate(async ({workshopId,ben})=>(await fetch("/api/demo/account-workshops",{
   method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"add",workshopId,handle:ben})
 })).status,{workshopId,ben});
 assert.equal(oldAdd,409);
 for(const handle of [ben,casey]){
  await signOut();await signIn(handle);
  await page.goto(origin,{waitUntil:"networkidle"});
  await page.getByRole("link",{name:/Review invitations/}).click();
  await page.getByRole("heading",{name:workshopTitle,exact:true}).waitFor();
  assert.ok(!(await page.locator("main").innerText()).includes("A fictional problem"));
  const accept=page.getByRole("button",{name:"Accept and join"});
  await page.waitForLoadState("networkidle");
  await page.locator("#invitations button:enabled").first().waitFor();
  await accept.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(workshopUrl);
  await page.getByLabel("Fictional contribution").waitFor();
 }
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByText(new RegExp(`Participants:.*${casey}`)).waitFor();
 await page.getByLabel("Fictional contribution").fill("Clear this on sign-out.");
 const accountDraftKeys=()=>page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("humanland:draft:v2:account:")));
 assert.equal((await accountDraftKeys()).length,1);
 await signOut();
 assert.equal((await accountDraftKeys()).length,0);
 // The second account contributes; the facilitator cannot see it until reveal.
 await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByLabel("Fictional contribution").fill("A private fictional workshop contribution.");
 await page.getByLabel("Contribution type").selectOption("EVIDENCE");
 await page.getByText("Add a source, describe a firsthand observation, or explain the evidence gap.",{exact:true}).waitFor();
 await page.getByLabel("Source URL (optional)").fill("https://example.org/evidence");
 await page.getByLabel("How the source relates").selectOption("SUPPORTS");
 // A time request is independent of the draft, source, checkpoint and turn.
 await page.getByText("Need more time to participate?").click();
 const moreTime=page.waitForRequest(r=>r.url().endsWith("/api/demo/account-workshops")&&r.method()==="POST"&&r.postDataJSON().action==="round-access-time");
 await page.getByRole("button",{name:"Add 24 hours for everyone"}).click();
 assert.deepEqual(Object.keys((await moreTime).postDataJSON()).sort(),["action","roundId","workshopId"]);
 await page.getByText("Everyone received 24 extra hours",{exact:false}).waitFor();
 assert.equal(await page.getByLabel("Fictional contribution").inputValue(),"A private fictional workshop contribution.");
 await page.getByRole("link",{name:/initial turn · deadline extended/}).click();
 await page.locator(".round-time:target").waitFor();
 await page.reload({waitUntil:"networkidle"});
 await page.waitForFunction(()=>Array.from(document.querySelectorAll("textarea")).some(e=>e.value==="A private fictional workshop contribution."));
 assert.equal(await page.getByLabel("Source URL (optional)").inputValue(),"https://example.org/evidence","The local draft should survive a reload");
 assert.equal(await page.getByLabel("Contribution type").inputValue(),"EVIDENCE");
 assert.equal(await page.getByLabel("How the source relates").inputValue(),"SUPPORTS");
 await checkManualRetry("submit","Submit demo contribution","contribution");
 await page.getByText("Fictional contribution recorded.").waitFor();
 assert.equal((await accountDraftKeys()).length,0);
 await page.getByText("Edit before reveal").click();
 await page.getByLabel("Revised contribution").fill("A revised private workshop contribution.");
 await page.getByRole("button",{name:"Save revision"}).click();
 await page.locator("article > p").filter({hasText:"A revised private workshop contribution."}).waitFor();
 assert.equal(await page.getByRole("button",{name:"Explore reasoning map"}).count(),0,"Private drafts cannot start a map");
 async function passProtectedTurn(){
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Pass this round"}).click();
  await page.getByRole("button",{name:"Demo turn already used"}).waitFor();
 }
 await signOut();await signIn(casey);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await passProtectedTurn();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 assert.equal(await page.locator("article > p").filter({hasText:"A revised private workshop contribution."}).count(),0,"Initial contribution must stay hidden before reveal");
 assert.ok(await page.getByRole("button",{name:"Open responses"}).isDisabled());
 await passProtectedTurn();
 await page.getByRole("button",{name:"Open responses"}).click();
 await page.locator("article > p").filter({hasText:"A revised private workshop contribution."}).waitFor();
 await page.getByRole("button",{name:"Explore reasoning map"}).click();
 const privateMap=page.getByRole("region",{name:"Reasoning map"});
 await privateMap.locator("p").filter({hasText:"A revised private workshop contribution."}).waitFor();
 await privateMap.getByText("Originals and sources (1)",{exact:true}).click();
 assert.match(await privateMap.getByRole("link",{name:"Open original 1"}).getAttribute("href"),/^#contribution-/);
 await page.getByRole("button",{name:"Close reasoning map"}).click();
 assert.equal(await page.getByRole("link",{name:"View source",exact:true}).getAttribute("href"),"https://example.org/evidence");
 await page.getByText("Author label: Evidence claim").waitFor();
 await page.getByText("Supports the claim",{exact:false}).first().waitFor();
 const thanksPage=await context.newPage();
 const feedbackLink=await page.getByRole("link",{name:/Acknowledge this contribution/}).getAttribute("href");
 assert.ok(feedbackLink?.startsWith("/contribute?view=feedback#item-"));
 await thanksPage.goto(origin+feedbackLink,{waitUntil:"networkidle"});
 const thanks=thanksPage.getByRole("button",{name:"This source helped",exact:true});
 await thanksPage.locator("button:enabled").filter({hasText:"This source helped"}).waitFor();
 await thanksPage.route(origin+"/api/demo/acknowledge",route=>route.fulfill({status:429,json:{error:"Fictional feedback limit."}}),{times:1});
 await thanks.press("Enter");
 await thanksPage.getByText("Fictional feedback limit.",{exact:true}).waitFor();
 assert.equal(await thanks.getAttribute("aria-pressed"),"false");
 await thanks.press("Enter");
 await thanksPage.getByText(/Acknowledged · Select again/).waitFor();
 await thanksPage.reload({waitUntil:"networkidle"});
 assert.equal(await thanks.getAttribute("aria-pressed"),"true");
 await thanks.click();
 await thanksPage.locator('button[aria-pressed="false"]').filter({hasText:"This source helped"}).waitFor();
 await thanksPage.close();
 await page.getByLabel("Respond to").selectOption({index:1});
 await page.getByLabel("Fictional contribution").fill("A fictional response.");
 await page.getByRole("button",{name:"Submit demo contribution"}).click();
 await page.getByText("Fictional contribution recorded.").waitFor();
 await page.getByLabel("Proposed finding").fill("A fictional finding.");
 await page.getByLabel("Disagreement or uncertainty").fill("An unresolved question.");
 await page.getByRole("checkbox",{name:/A revised private workshop contribution/}).check();
 await page.getByRole("button",{name:"Propose finding for review"}).click();
 await page.getByRole("heading",{name:"Review: Define the problem"}).waitFor();
 await page.getByRole("link",{name:/A revised private workshop contribution/}).waitFor();
 assert.match(await page.getByRole("link",{name:/A revised private workshop contribution/}).getAttribute("href"),/^#contribution-/);
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByText("A fictional response.").waitFor();
 const responseArticle=page.locator("article").filter({hasText:"A fictional response."});
 await responseArticle.getByText("Report this fictional contribution").click();
 await responseArticle.getByLabel("Demo rule").selectOption("SPAM");
 await responseArticle.getByRole("button",{name:"Submit demo report"}).click();
 await responseArticle.getByText("Report: Spam · open").waitFor();
 await signOut();await signIn(casey);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 const reportLink=page.getByRole("link",{name:/Review an open report/});
 assert.match(await reportLink.getAttribute("href"),/#moderation-/);
 await reportLink.click();
 await page.locator(".moderation-case:target").getByLabel("Independent demo review").selectOption("RESTRICT");
 await page.getByLabel("Review reason").selectOption("RULE_APPLIES");
 await page.getByRole("button",{name:"Record review"}).click();
 await page.getByText("Restricted in this fictional moderation exercise.").waitFor();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 const appealLink=page.getByRole("link",{name:/You can appeal a moderation decision/});
 await appealLink.click();
 await page.locator(".moderation-case:target").getByRole("button",{name:"Appeal this decision"}).click();
 await page.getByText("The appeal needs a participant who was not the author, reporter, or original reviewer.",{exact:false}).waitFor();
 assert.equal(await appealLink.count(),0);
 assert.equal(await page.getByRole("link",{name:/Review a pending appeal/}).count(),0);
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByText("Add a correction").click();
 await page.getByLabel("Correction",{exact:true}).fill("A fictional correction.");
 await page.getByRole("button",{name:"Add correction"}).click();
 await page.locator("article > p").filter({hasText:"A fictional correction."}).waitFor();
 await page.getByLabel("Raise an objection").fill("A fictional objection.");
 await page.getByRole("button",{name:"Record objection"}).click();
 await page.getByText("A fictional objection.",{exact:true}).waitFor();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByLabel("Response or reason to preserve").fill("The objection is preserved.");
 await page.getByRole("button",{name:"Preserve and address"}).click();
 await page.getByText("Response: The objection is preserved.").waitFor();
 await page.getByRole("button",{name:"End challenge period for demo"}).click();
 await page.getByText("Ended early for the demo.",{exact:false}).waitFor();
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Approve and continue"}).click();
 await page.locator(".product-phase-path li[aria-current=step]").getByText("Establish evidence",{exact:true}).waitFor();
 page.once("dialog",dialog=>dialog.accept());
 await page.getByRole("button",{name:"Pass this round"}).click();
 await page.getByText("Your demo turn was passed.").waitFor();
 await page.getByRole("button",{name:"Demo turn already used"}).waitFor();
 await page.getByText("Your turn is used",{exact:false}).waitFor();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByText("Turn open; see available actions",{exact:false}).waitFor();
 await page.getByText("Create a demo poll").click();
 await page.getByLabel("Poll question").fill("Which fictional next step?");
 const choices=page.getByLabel("Options, one per line");
 for(const [value,message] of [["How important is this?",/Enter 2 to 6 choices/],["Yes\n YES ",/must be distinct/]]){
  await choices.fill(value);
  await page.getByRole("button",{name:"Open demo poll"}).click();
  await page.locator(".workshop-polls").getByRole("alert").filter({hasText:message}).waitFor();
  assert.equal(await choices.evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.getByLabel("Poll question").inputValue(),"Which fictional next step?");
 }
 await page.getByLabel("Options, one per line").fill("First option\nSecond option");
 await page.getByLabel("Major decision — require a fresh participation check from every voter").check();
 await page.getByRole("button",{name:"Open demo poll"}).click();
 await page.getByRole("heading",{name:"Which fictional next step?"}).waitFor();
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByLabel("First option").check();
 await page.getByRole("button",{name:"Cast demo vote"}).click();
 await page.getByText("Complete the fresh participation check for this action first.",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Start or renew check"}).click();
 const prompt=await page.getByText(/^What is [0-9]+ \+ [0-9]+\?$/).innerText();
 const answer=prompt.match(/\d+/g).map(Number).reduce((a,b)=>a+b,0);
 // The pause belongs only to this specific challenge. Correcting an answer
 // after the pause must still permit the original vote.
 for(let i=0;i<3;i++){
  await page.getByLabel(prompt).fill("99");
  const response=page.waitForResponse(r=>r.url().endsWith("/api/demo/account-workshops")&&r.request().method()==="POST");
  await page.getByRole("button",{name:"Verify check"}).click();
  const result=await response;
  assert.equal(result.status(),i<2?400:429);
  if(i===2)assert.ok(Number(result.headers()["retry-after"])>0);
 }
 await page.getByText(/Too many incorrect answers/).waitFor();
 assert.ok(await page.getByRole("button",{name:"Verify check"}).isDisabled());
 await page.getByText("You can try the check again now.").waitFor();
 await page.getByLabel(prompt).fill(String(answer));
 await page.getByRole("button",{name:"Verify check"}).click();
 await page.getByText("Check accepted until",{exact:false}).waitFor();
 await page.getByLabel("First option").check();
 await checkManualRetry("poll-vote","Cast demo vote","vote");
 await page.getByText("Your demo vote was recorded.",{exact:false}).waitFor();
 assert.equal(await page.getByText("Votes cast:",{exact:false}).count(),0,"Interim totals must be hidden");
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Close demo poll early"}).click();
 await page.getByText("Eligible demo memberships: 3. Votes cast: 1.").waitFor();
 await page.getByText("First option: 1",{exact:true}).waitFor();
 // New poll, same account. The WebAuthn assertion is separate from the ballot.
 await page.getByText("Create a demo poll").click();
 await page.getByLabel("Poll question").fill("Confirm with a local passkey?");
 await page.getByLabel("Options, one per line").fill("Fictional A\nFictional B");
 await page.getByLabel("Require passkey confirmation from every voter",{exact:false}).check();
 await page.getByRole("button",{name:"Open demo poll"}).click();
 await page.getByRole("heading",{name:"Confirm with a local passkey?"}).waitFor();
 await page.getByLabel("Fictional B",{exact:true}).check();
 await page.getByRole("button",{name:"Start or renew check"}).click();
 const check=page.waitForRequest(r=>r.url().endsWith("/api/demo/account-workshops")&&r.method()==="POST"&&r.postDataJSON().action==="checkpoint-verify");
 await page.getByRole("button",{name:"Confirm with passkey"}).click();
 const payload=(await check).postDataJSON();
 assert.equal(payload.response.type,"public-key");
 assert.equal("choice" in payload,false);
 assert.equal("body" in payload,false);
 await page.getByText("Check accepted until",{exact:false}).waitFor();
 await page.getByLabel("Fictional B",{exact:true}).check();
 await page.getByRole("button",{name:"Cast demo vote"}).click();
 await page.getByText("Your demo vote was recorded.",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Close demo poll early"}).click();
 await page.getByText("Fictional B: 1",{exact:true}).waitFor();
 // A voter can request time independently of a fresh check. A facilitator
 // can extend the deadline once without revealing totals or removing checks.
 await page.getByText("Create a demo poll").click();
 await page.getByLabel("Poll question").fill("Fictional access issue?");
 await page.getByLabel("Options, one per line").fill("Option X\nOption Y");
 await page.getByLabel("Require passkey confirmation from every voter",{exact:false}).check();
 await page.getByRole("button",{name:"Open demo poll"}).click();
 const extendedPoll=page.locator("article").filter({has:page.getByRole("heading",{name:"Fictional access issue?"})}).last();
 await extendedPoll.waitFor();
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await extendedPoll.getByLabel("Option X").check();
 await extendedPoll.getByText("Having trouble completing the check?").click();
 const requestTime=page.waitForRequest(r=>r.url().endsWith("/api/demo/account-workshops")&&r.method()==="POST"&&r.postDataJSON().action==="poll-request-time");
 await extendedPoll.getByRole("button",{name:"Request more voting time"}).click();
 assert.deepEqual(Object.keys((await requestTime).postDataJSON()).sort(),["action","pollId","workshopId"]);
 await extendedPoll.getByText("Request recorded.",{exact:false}).waitFor();
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByRole("link",{name:/Review a request for extra voting time/}).click();
 await page.locator(".workshop-polls article:target").getByText("Extra voting time has been requested.",{exact:false}).waitFor();
 assert.equal(await extendedPoll.getByRole("button",{name:"Close demo poll early"}).count(),0);
 await extendedPoll.getByText("Extend voting after a problem with checks").click();
 await extendedPoll.getByRole("button",{name:"Extend voting by 24 hours"}).click();
 await extendedPoll.getByText("Voting was extended by 24 hours",{exact:false}).waitFor();
 assert.equal(await extendedPoll.getByRole("button",{name:"Close demo poll early"}).count(),0);
 assert.equal(await extendedPoll.getByText(/Votes cast:/).count(),0);
 await extendedPoll.getByRole("button",{name:"Start or renew check"}).waitFor();
 // Complete the remaining six phases and have each distinct fictional account consent.
 const remaining=["Establish evidence","Trace causes","Challenge assumptions","Propose changes","Evaluate","Publish & revisit"];
 for(const [i,phase] of remaining.entries()){
  await page.locator(".product-phase-path li[aria-current=step]").getByText(phase,{exact:true}).waitFor();
  if(i===1){
   // Another participant's initial contribution is still sealed.
   assert.equal(await page.locator("[data-idea-group]").count(),0);
   assert.ok(!(await page.content()).includes("https://example.org/trace-source"));
   await page.getByLabel("Source URL (optional)").fill("https://example.org/trace-source");
   await page.getByLabel("How the source relates").selectOption("SUPPORTS");
  }
  await page.getByLabel("Fictional contribution").fill("Fictional initial contribution for "+phase);
  await page.getByRole("button",{name:"Submit demo contribution"}).click();
  await page.getByRole("button",{name:"Demo turn already used"}).waitFor();
  await page.getByRole("button",{name:"Open responses"}).click();
  if(i===1){
   const grouped=page.locator("[data-idea-group]");
   await grouped.waitFor();
   assert.equal(await grouped.count(),1);
   assert.equal(await grouped.getByRole("link",{name:"https://example.org/trace-source"}).count(),1);
   await grouped.getByText("Challenges the claim",{exact:false}).first().waitFor();
   await page.getByRole("button",{name:"In order",exact:true}).click();
   assert.equal(await page.locator("article > p").filter({hasText:"Fictional initial contribution for "+phase}).count(),2);
   await page.getByRole("button",{name:"By idea",exact:true}).click();
   await page.getByText("Choose originals for",{exact:false}).click();
   await page.getByRole("checkbox",{name:/Fictional initial contribution for Trace causes.*Supports the claim/}).check();
  }
  await page.getByLabel("Proposed finding").fill("Reviewed fictional result for "+phase);
  await page.getByLabel("Disagreement or uncertainty").fill("Uncertainty remains fictional.");
  await page.getByRole("button",{name:"Propose finding for review"}).click();
  await page.getByRole("heading",{name:"Review: "+phase}).waitFor();
  if(i===1){
   const gap=page.getByRole("complementary",{name:"Evidence to check"});
   await gap.getByRole("link",{name:"Fictional initial contribution for Trace causes"}).click();
   await page.locator("[data-idea-group] article:target").waitFor();
  }
  await page.getByRole("button",{name:"End challenge period for demo"}).click();
  await page.getByText("Ended early for the demo.",{exact:false}).waitFor();
  await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Approve and continue"}).click();
  if(i+1<remaining.length)await page.locator(".product-phase-path li[aria-current=step]").getByText(remaining[i+1],{exact:true}).waitFor();
  else await page.getByRole("heading",{name:"All seven phases reviewed",exact:true}).waitFor();
  if(i===0){
   await page.getByLabel("Fictional contribution").fill("Fictional initial contribution for Trace causes");
   await page.getByLabel("Source URL (optional)").fill("https://example.org/trace-source");
   await page.getByLabel("How the source relates").selectOption("DISPUTES");
   await page.getByRole("button",{name:"Submit demo contribution"}).click();
   await page.getByRole("button",{name:"Demo turn already used"}).waitFor();
  }
  await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 }
 await page.getByLabel("Public conclusion").fill("Consented public fictional conclusion.");
 await page.getByLabel("Disagreement and uncertainty",{exact:true}).fill("Some uncertainty was preserved.");
 await page.getByLabel("Next step",{exact:true}).fill("Review at a later fictional meeting.");
 await page.getByRole("button",{name:"Prepare public preview"}).click();
 await page.getByRole("heading",{name:"Publication consent"}).waitFor();
 async function consent(handle){
  await page.getByRole("button",{name:"I consent to this version"}).click();
  await page.getByText(handle+" · consented",{exact:true}).waitFor();
 }
 await consent(alice);
 assert.ok(await page.getByRole("button",{name:"Publish approved finding"}).isDisabled());
 await signOut();await signIn(ben);await page.goto(workshopUrl,{waitUntil:"networkidle"});await consent(ben);
 await signOut();await signIn(casey);await page.goto(workshopUrl,{waitUntil:"networkidle"});await consent(casey);
 await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Publish approved finding"}).click();
 await page.getByRole("heading",{name:"Published finding · version 1"}).waitFor();
 const reader=await context.newPage();
 await reader.goto(origin+"/inbox?view=manage&record="+encodeURIComponent(workshopId),{waitUntil:"networkidle"});
 await reader.getByRole("button",{name:"Save for later",exact:true}).click();
 await reader.getByRole("button",{name:"Remove from reading list",exact:true}).waitFor();
 await reader.getByRole("button",{name:"Follow finding",exact:true}).click();
 await reader.getByRole("button",{name:"Unfollow finding",exact:true}).waitFor();
 const publicContext=await browser.newContext();
 try{
  const publicPage=await publicContext.newPage(),id=new URL(workshopUrl).searchParams.get("w");
  await publicPage.goto(origin,{waitUntil:"networkidle"});
  await publicPage.getByRole("button",{name:"Published findings",exact:true}).click();
  await publicPage.getByLabel("Search discussions and findings").fill(workshopTitle);
  const card=publicPage.locator("article.directory-card").filter({has:publicPage.getByRole("heading",{name:workshopTitle,exact:true})});
  await card.getByRole("link",{name:"Read finding"}).waitFor();
  const directoryText=await publicPage.locator("main").innerText();
  for(const privateValue of [alice,ben,casey,"A revised private workshop contribution.","A fictional problem","What is known"])assert.ok(!directoryText.includes(privateValue),"Public directory leaked private material");
  await card.getByRole("link",{name:"Read finding"}).click();
  await publicPage.getByRole("heading",{name:workshopTitle,exact:true}).waitFor();
  await publicPage.goto(origin+"/public-record/"+encodeURIComponent(id),{waitUntil:"networkidle"});
  await publicPage.getByText("Consented public fictional conclusion.",{exact:true}).waitFor();
  const text=await publicPage.locator("main").innerText();
  for(const privateValue of [alice,ben,casey,"A revised private workshop contribution.","A fictional problem","What is known"])assert.ok(!text.includes(privateValue),"Public reader leaked private material");
  const record=await publicPage.evaluate(async path=>{const r=await fetch(path);if(!r.ok)throw Error("No public record");return r.json()},"/api/finding?workshopId="+encodeURIComponent(id));
  assert.equal(verifyPublicRecord(record).digest,record.manifest.digest);
  assert.equal(record.record.findings[0].summary,"Consented public fictional conclusion.");
  assert.deepEqual(Object.keys(record.record).sort(),["findings","question","title"]);
  assert.equal(record.format,"humanland-public-record-v3");
  const original=record.record.findings[0];
  assert.equal(original.tracking.kind,"ORIGINAL");
  const readExport=async()=>publicPage.evaluate(async path=>{
   const response=await fetch(path,{cache:"no-store"});
   if(!response.ok)throw Error("Public record unavailable");
   return response.json();
  },"/api/finding?workshopId="+encodeURIComponent(id));

  // A new preview must never replace the anonymous snapshot, even after partial consent.
  const note="Corrected the trial month.",replacement="The fictional trial starts in June.";
  assert.equal(await page.getByLabel("Public conclusion").inputValue(),original.summary);
  await page.getByLabel("Update type").selectOption("CORRECTION");
  await page.getByLabel("Public change note").fill(note);
  await page.getByLabel("Public conclusion").fill(replacement);
  await page.getByRole("button",{name:"Prepare public preview"}).click();
  await page.getByRole("heading",{name:"Publication consent"}).waitFor();
  await consent(alice);
  assert.ok(await page.getByRole("button",{name:"Publish approved finding"}).isDisabled());
  await publicPage.reload({waitUntil:"networkidle"});
  for(const privateValue of [note,replacement])assert.ok(!(await publicPage.content()).includes(privateValue));
  assert.deepEqual(await readExport(),record);
  for(const reviewer of [ben,casey]){
   await signOut();await signIn(reviewer);await page.goto(workshopUrl,{waitUntil:"networkidle"});
   await page.getByText(note,{exact:true}).waitFor();
   await consent(reviewer);
  }
  await signOut();await signIn(alice);await page.goto(workshopUrl,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Publish approved finding"}).click();
  await page.getByRole("heading",{name:"Published finding · version 2"}).waitFor();
  await reader.goto(origin+"/inbox",{waitUntil:"networkidle"});
  const correctionAlert=reader.locator("article").filter({hasText:"Correction · Version 2"});
  await correctionAlert.waitFor();
  assert.equal(await correctionAlert.count(),1);
  await correctionAlert.getByRole("button",{name:"Clear notice",exact:true}).click();
  await correctionAlert.waitFor({state:"hidden"});
  await reader.close();
  await publicPage.reload({waitUntil:"networkidle"});
  await publicPage.getByText(note,{exact:true}).waitFor();
  await publicPage.getByText(original.summary,{exact:true}).waitFor();
  assert.equal(await publicPage.getByRole("link",{name:"Compare with version 1"}).getAttribute("href"),"#finding-1");
  const corrected=await readExport();
  assert.equal(verifyPublicRecord(corrected).digest,corrected.manifest.digest);
  assert.deepEqual(corrected.record.findings,[{...original,version:2,summary:replacement,
   publishedAt:corrected.record.findings[0].publishedAt,
   tracking:{kind:"CORRECTION",baseVersion:1,note,reviewAt:original.tracking.reviewAt}},original]);

  // Run the project review against a real, consented version two in this isolated lab.
  await page.getByRole("link",{name:/Open institution project/}).click();
  const projectUrl=origin+"/projects?w="+encodeURIComponent(id);
  await page.waitForURL(projectUrl,{waitUntil:"networkidle"});
  const committee="Fictional committee "+suffix;
  for(const [field,value] of Object.entries({
   institution:committee,authority:"Local charter",ruleChange:"Post a register",evidence:"Fictional minutes",
   experiment:"Run a one month trial",safeguards:"No names",metric:"Days to post",target:"5",reviewOn:"2028-01-02"
  }))await page.locator('[name="'+field+'"]').fill(value);
  await page.locator('select[name="direction"]').selectOption("MAX");
  await page.route("**/api/demo/projects",route=>route.fulfill({status:429,json:{error:"Fictional project delay"}}),{times:1});
  const prepare=page.getByRole("button",{name:"Prepare for review"});
  await prepare.click();
  await page.getByText("Fictional project delay",{exact:true}).waitFor();
  assert.equal(await page.locator('[name="institution"]').inputValue(),committee);
  await prepare.click();
  const approve=async()=>{
   await page.getByRole("heading",{name:"Review version 1"}).waitFor();
   await page.getByRole("button",{name:"Approve this version"}).click();
   await page.getByText("Your decision · Approved",{exact:true}).waitFor();
  };
  await approve();
  const publishProject=page.getByRole("button",{name:"Publish project version"});
  assert.ok(await publishProject.isDisabled());
  await publicPage.getByRole("link",{name:/Check for an approved institution project/}).click();
  await publicPage.getByText("No approved project is available for this finding.").waitFor();
  assert.ok(!(await publicPage.content()).includes(committee));
  for(const reviewer of [ben,casey]){
   await signOut();await signIn(reviewer);await page.goto(projectUrl,{waitUntil:"networkidle"});
   await approve();
  }
  await signOut();await signIn(alice);await page.goto(projectUrl,{waitUntil:"networkidle"});
  await publishProject.click();
  await page.getByRole("button",{name:"Volunteer to help"}).click();
  await page.getByRole("button",{name:"Withdraw my offer"}).waitFor();
  await publicPage.reload({waitUntil:"networkidle"});
  await publicPage.getByText(committee,{exact:true}).waitFor();
  assert.equal(await publicPage.getByRole("link",{name:/Read finding 2/}).getAttribute("href"),"/public-record/"+id+"#finding-2");
  const projectHtml=await publicPage.content();
  for(const value of [alice,ben,casey,"A revised private workshop contribution.","A fictional problem","What is known"])
    assert.ok(!projectHtml.includes(value),"Private material reached the public project");
  assert.deepEqual(await readExport(),corrected);
  await page.getByRole("button",{name:"Withdraw my offer"}).click();
  await page.getByRole("button",{name:"Volunteer to help"}).waitFor();
 }finally{await publicContext.close()}
 await signOut();await signIn(ben);
 await page.goto(`${origin}/passkeys`,{waitUntil:"networkidle"});
 await page.getByText("Signed in to this lab as "+ben+".",{exact:true}).waitFor();
 const singleTurn=page.getByRole("textbox",{name:"Fictional contribution",exact:true});
 const sendTurn=page.getByRole("button",{name:"Use demo turn",exact:true});
 const example="A fictional example contribution.";
 await singleTurn.fill("   ");
 assert.ok(await sendTurn.isDisabled(),"Whitespace cannot spend the turn");
 await singleTurn.fill(example);
 assert.equal(await singleTurn.inputValue(),example);
 const [recorded]=await Promise.all([
  page.waitForResponse(r=>r.url()===origin+"/api/demo/passkey"&&r.request().method()==="POST"&&
   r.request().postDataJSON().action==="submit-turn"),
  sendTurn.click()
 ]);
 assert.equal(recorded.status(),200,"The speaking turn must reach the server and be accepted");
 assert.equal((await recorded.json()).replayed,false);
 await page.getByText("Your fictional contribution: "+example,{exact:true}).waitFor();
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
 console.log("Browser check passed: responsive directory, guided demo, unpublished privacy, published discovery, three passkey accounts, invitations, workshop privacy and responses, objection and review, all seven phases, unanimous consent, anonymous public export, one-turn rule, a major fictional poll with scoped freshness check, revocation, reconciliation and recovery.");
} catch(error) {console.error("Lab notice:",await page.locator("[role=status]").allTextContents().catch(()=>[]));throw error} finally {await browser.close()}
