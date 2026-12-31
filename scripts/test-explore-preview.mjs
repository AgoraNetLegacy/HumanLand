import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const browser=await chromium.launch({executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")});
try{
  const page=await browser.newPage({offline:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(4000);
  const failures=[];
  page.on("request",req=>{if(/^https?:/.test(req.url()))failures.push(req.url())});
  page.on("pageerror",e=>failures.push(e.message));
  page.on("console",m=>{if(m.type()==="error")failures.push(m.text())});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const link=name=>page.getByRole("link",{name});
  const url=pathToFileURL("explore-dist/index.html").href;
  await page.goto(url);
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await page.getByText("Welcome to HumanLand").waitFor();
    await fits();
  }
  const intro=page.getByRole("region",{name:"Welcome"});
  const create=intro.getByRole("button",{name:"Create an account"});
  await create.press("Enter");
  const dialog=page.getByRole("dialog",{name:/Registration is not yet open/});
  await dialog.waitFor();
  assert.equal(await dialog.locator("input,form").count(),0);
  await fits();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  assert.ok(await create.evaluate(el=>el===document.activeElement));
  await link(/Our vision/).click();
  await page.waitForURL(url+"#vision");
  await page.getByText("We believe we all do.").waitFor();
  await page.getByRole("article").getByRole("button",{name:"Create an account"}).click();
  const enterAndExit=async entry=>{
    await entry.press("Enter");
    await page.waitForURL(url+"#/explore");
    await page.getByRole("heading",{name:/Welcome back, River/}).waitFor();
    await fits();
    await page.getByRole("link",{name:/Exit demo/}).click();
    await page.waitForURL(url+"#welcome");
    await intro.waitFor();
  };
  await enterAndExit(dialog.getByRole("link",{name:"Explore HumanLand"}));
  await enterAndExit(intro.getByRole("link",{name:"Explore HumanLand"}));
  await enterAndExit(page.getByRole("article").getByRole("link",{name:"Explore HumanLand"}));
  await page.setViewportSize({width:1440,height:900});
  await enterAndExit(link(/^Explore$/));
  await page.setViewportSize({width:320,height:900});
  await page.goto(url+"#home");
  await link(/Choose a question/).press("Enter");
  await page.waitForURL(url+"#topics");
  await link(/Take a quick tour/).press("Enter");
  await link(/Try the work schedule/).click();
  await page.getByText("Practice checking two reports").click();
  await page.getByRole("combobox").selectOption("two");
  await page.getByText(/Check the origin again/).waitFor();
  await link(/^All questions$/).click();
  const cards=page.locator('main #practice a[href^="#question/"]');
  await cards.first().waitFor();
  assert.equal(await cards.count(),12);
  const targets=await cards.evaluateAll(links=>links.map(a=>a.hash));
  for(const hash of targets){
    await page.locator('main a[href="'+hash+'"]').click();
    const slider=page.getByRole("slider");
    await slider.press("Home");
    assert.equal(await slider.inputValue(),"0");
    await page.getByRole("button",{name:"Reset comparison"}).click();
    await fits();
    await page.goBack();
    await cards.first().waitFor();
  }
  assert.deepEqual(failures,[]);
  console.log("Offline checks passed for the landing page, registration notice, demo entry and exit, guest tour and all 12 investigations.");
}finally{await browser.close()}
