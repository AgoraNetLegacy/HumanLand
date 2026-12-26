// Only use an isolated, disposable demo. This creates a fictional account.
import {chromium} from "playwright-core";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";

const origin=process.env.HUMANLAND_BROWSER_TEST_ORIGIN;
const executablePath=process.env.HUMANLAND_BROWSER_TEST_CHROMIUM;
const args=JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]");
if(process.env.HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES!=="1" || !origin || !executablePath ||
  !/^http:\/\/localhost:\d+$/.test(origin) || new URL(origin).origin!==origin ||
  !Array.isArray(args) || !args.every(a=>typeof a==="string"))throw Error("Requires an explicit local fixture lab and Chrome.");
const handle="cedar_"+randomBytes(4).toString("hex");
const browser=await chromium.launch({executablePath,args,headless:true});
try {
  const context=await browser.newContext({reducedMotion:"reduce",viewport:{width:390,height:844}});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
  const click=name=>page.getByRole("button",{name,exact:typeof name==="string"}).click();
  const go=path=>page.goto(origin+path,{waitUntil:"networkidle"});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Narrow screen should fit");
  await page.setViewportSize({width:1280,height:900});
  for(const link of [
    page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Membership",exact:true}),
    page.locator(".product-topbar").getByRole("link",{name:/Membership/})
  ]) {
    await go("/");
    await link.click();
    await page.waitForURL(origin+"/passkeys");
    await page.locator('[data-membership="ready"]').waitFor();
    await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
  }
  await page.setViewportSize({width:390,height:844});
  await go("/circles?c=water");
  await page.getByRole("link",{name:/Create account or sign in/}).click();
  await page.waitForLoadState("networkidle");
  await fits();
  await page.getByLabel("Fictional handle").fill(handle);
  await click("Create account with a passkey");
  await click(/Confirm and sign in/);
  await click(/Activate demo membership/);
  await page.getByRole("heading",{name:"Make it yours"}).waitFor();
  await page.waitForLoadState("networkidle");
  await fits();
  // Skipping creates no profile and never joins the circle on the member's behalf.
  await page.getByRole("link",{name:/Skip for now/}).click();
  await page.waitForURL(origin+"/circles?c=water");
  await page.getByRole("button",{name:"Join circle"}).waitFor();
  await go("/profile?start=1&circle=water");
  assert.equal(await page.locator("textarea").inputValue(),"");
  assert.equal(await page.getByRole("checkbox",{checked:true}).count(),0);
  await page.getByText("Sprout",{exact:true}).click();
  const intro="I want to understand fictional water systems. ("+handle+")";
  await page.locator("textarea").fill(intro);
  await click("Water");
  await click("Education");
  const preview=page.getByRole("group",{name:"Question board preview"});
  assert.ok(!(await preview.innerText()).includes(intro));
  await page.getByRole("checkbox",{name:"Introduction"}).check();
  await preview.getByText(intro).waitFor();
  assert.ok(!(await preview.innerText()).includes("Education"));
  await click(/Save and continue/);
  await page.waitForURL(origin+"/circles?c=water");
  await page.waitForLoadState("networkidle");
  await click("Save privately");
  await page.getByRole("button",{name:"Remove private save"}).waitFor();
  await click("Join circle");
  await click("Follow on Explore");
  await page.getByRole("button",{name:"Unfollow",exact:true}).waitFor();
  await fits();
  await go("/");
  await page.getByRole("heading",{name:"Following",exact:true}).waitFor();
  const cases=page.locator("#challenges");
  await cases.getByRole("button",{name:"Housing",exact:true}).click();
  await cases.getByLabel("Fictional region").selectOption("Metropolitan");
  await cases.getByRole("button",{name:"Save preferences"}).click();
  await cases.getByText("Explore preferences saved privately.").waitFor();
  await cases.getByRole("button",{name:/Bookmark Housing/}).click();
  await cases.getByText("Edition bookmarked.").waitFor();
  await go("/");
  assert.equal(await cases.getByRole("article").count(),1);
  assert.equal(await cases.getByLabel("Fictional region").inputValue(),"Metropolitan");
  assert.equal(await cases.getByRole("link",{name:/Resume Housing/}).getAttribute("href"),"/challenges/HL-HOUSING-0001?edition=3");
  await fits();
  const visitor=await browser.newPage();
  try{
    await visitor.goto(origin,{waitUntil:"networkidle"});
    assert.equal(await visitor.locator("#challenges article").count(),3);
    assert.equal(await visitor.getByRole("link",{name:/Resume Housing/}).count(),0);
    assert.equal(await visitor.getByLabel("Fictional region").inputValue(),"");
  }finally{await visitor.close()}
  await click("Clear saved filters");
  await cases.getByText("Saved filters cleared.").waitFor();
  await click("Remove bookmark");
  await cases.getByText("Bookmark removed.").waitFor();
  await go("/");
  assert.equal(await cases.getByRole("article").count(),3);
  assert.equal(await cases.getByRole("link",{name:/Resume Housing/}).count(),0);
  await fits();
  await go("/circles?c=water");
  await page.getByLabel("Your question").fill("Which households are missing from the map?");
  // The shared fixture may already contain questions from another browser exercise.
  const myPost=page.locator("article").filter({has:page.getByText(handle,{exact:true})});
  await click("Share question");
  await myPost.getByText(intro).waitFor();
  assert.ok(!(await myPost.innerText()).includes("Education"));
  await myPost.getByRole("link",{name:/Use this question in a private workshop/}).click();
  const title="Clean drinking water for all";
  const titleField=page.locator('textarea[name="title"]');
  await titleField.waitFor();
  assert.equal(await titleField.inputValue(),"Water commons");
  await titleField.fill(title);
  await page.locator('textarea[name="solving"]').fill("A fictional water supply gap");
  await page.locator('textarea[name="needToKnow"]').fill("Who is missing from the map?");
  await page.locator('textarea[name="success"]').fill("Every household has access.");
  await click("Create lab workshop");
  await page.waitForURL(/account-workshops\?w=/);
  const workshop=new URL(page.url()).searchParams.get("w");
  assert.ok(workshop);
  await go("/");
  await page.getByRole("heading",{name:title,exact:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:/Continue workshop/}).getAttribute("href"),"/account-workshops?w="+workshop);
  assert.ok(!(await page.content()).includes("A fictional water supply gap"));
  await page.getByRole("heading",{name:"Welcome back, "+handle}).waitFor();
  await fits();
  await page.getByRole("link",{name:/Private saves/}).click();
  await page.getByRole("button",{name:"Saved",pressed:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:/Open city hall/}).count(),0);
  await go("/passkeys");
  await click("Create demo recovery code");
  const code=await page.locator("[data-recovery-code]").innerText();
  await click("Sign out");
  await page.getByRole("button",{name:"Create demo passkey"}).waitFor();
  await page.getByLabel("Fictional handle").fill(handle);
  await page.getByText("Replace a lost demo passkey").click();
  await page.getByLabel("Demo recovery code").fill(code);
  await click("Replace demo passkey");
  await page.getByText("Demo passkey replaced.",{exact:false}).waitFor();
  await go("/passkeys?start=1&circle=water");
  await page.getByLabel("Fictional handle").fill(handle);
  await click("Sign in with existing passkey");
  await page.waitForURL(origin+"/circles?c=water");
  await myPost.getByText(intro).waitFor();
  await go("/profile");
  assert.equal(await page.locator("textarea").inputValue(),intro);
  page.once("dialog",dialog=>dialog.accept());
  await click("Clear profile");
  await page.getByText(/Profile saved/).waitFor();
  await go("/circles?c=water");
  await myPost.waitFor();
  assert.ok(!(await page.content()).includes(intro));
  console.log("Passed mobile signup, activation, selective sharing, circle return, private saves, recovery and clearing.");
} finally {await browser.close()}
