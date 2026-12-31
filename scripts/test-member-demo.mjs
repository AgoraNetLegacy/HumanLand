import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch({
  executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
  args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS||"[]")
});
const researchHosts=["arxiv.org","metr.org","www.nature.com","www.nber.org","www.ilo.org"];
const integrated=process.argv.includes("--public");
const url=pathToFileURL(integrated?"explore-dist/index.html":"member-demo-dist/index.html").href;
try{
  const page=await browser.newPage({offline:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(!/^(file:|data:)/.test(r.url()))errors.push(r.url())});
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  const main=page.locator("main");
  const button=name=>page.getByRole("button",{name,exact:true});
  const visit=async path=>{
    await page.goto(url+"#/"+path);
    await page.waitForFunction(expected=>document.querySelector("main")?.dataset.route===expected,path);
    const outside=page.locator("a:not([href^='#/'])"+(integrated?":not([href='#welcome'])":""));
    if(path==="account-workshops/question-productivity-gains"){
      assert.deepEqual(await outside.evaluateAll(links=>links.map(a=>[a.protocol,a.hostname,a.target,a.rel])),
        researchHosts.map(host=>["https:",host,"_blank","noopener noreferrer"]));
      assert.equal(await outside.evaluateAll(links=>links.filter(a=>!a.closest("#research")).length),0);
      const gain=await main.getByRole("slider",{name:/Productivity change/}).boundingBox();
      assert.ok(gain.y+gain.height<820,"Simulator must be in the first viewport");
    }else assert.equal(await outside.count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+" overflows");
  };
  await page.goto(url+(integrated?"#/explore":""));
  await main.waitFor();
  const paths=await page.locator("aside.sidebar nav a").evaluateAll(links=>links.map(a=>a.hash.slice(2)));
  assert.equal(paths.length,12);
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:820});
    for(const path of [...paths,"profile","account-workshops/water","projects/last-bus","investigations/housing","challenges/question-productivity-gains","account-workshops/question-productivity-gains","challenges/question-housing-affordability"]){
      await visit(path);
      assert.equal(await main.locator("h1").count(),1);
    }
  }
  await button("Menu").press("Enter");
  await page.getByRole("navigation",{name:"Main navigation"}).getByText("World challenges").click();
  await main.getByText("142 questions").waitFor();
  await page.getByRole("searchbox").fill("grocery prices");
  await main.getByText("Grocery prices",{exact:true}).click();
  await button("Save to reading list").click();
  await button("Remove from reading list").waitFor();
  await main.getByText(/Start a demo workshop/).click();
  await main.getByText("Phase 1 of 7",{exact:false}).first().waitFor();
  await visit("inbox/saved");
  await main.getByText(/Grocery prices/).waitFor();
  await visit("profile");
  await page.getByRole("combobox").selectOption("Robin");
  await button("Sprout").click();
  await visit("");
  await main.getByText(/Robin\./).waitFor();
  await main.getByText(/Continue workshop/).click();
  await page.getByRole("textbox").fill("Practice note about accessible paths.");
  await button("Add demo contribution").press("Enter");
  await main.getByText(/Practice note/).waitFor();
  await main.getByText(/Next phase/).click();
  for(let i=0;i<3;i++)await main.getByText(/Pass and continue/).click();
  await main.getByText(/Open the park gate/).click();
  await main.getByText(/Your demo vote/).waitFor();
  await main.getByText(/Pass and continue/).click();
  await button("Finish demo workshop").click();
  await main.getByText(/Review your progress/).click();
  await main.getByText(/Practice note/).waitFor();
  await main.getByText(/Your practice vote/).waitFor();
  await visit("contracts");
  await button("Support this revision").click();
  await visit("verify");
  await button("Compare records").click();
  await main.getByText(/A correction is available/).waitFor();
  await visit("projects/last-bus");
  await page.getByRole("slider").press("End");
  await main.getByText(/Missed the bus/).waitFor();
  await visit("inbox");
  await button("Mark all read").click();
  await visit("circles");
  await button("Follow circle").first().click();
  await visit("");
  await main.getByText("3 followed").waitFor();
  await main.getByText("0 unread").waitFor();
  await button("Reset demo").click();
  await button("Reset everything").click();
  await main.getByText(/River\./).waitFor();
  await main.getByText("1 saved").waitFor();
  await visit("progress");
  assert.doesNotMatch(await main.innerText(),/Practice note|Open the park gate|Support this revision/);
  if(integrated){
    await visit("inbox");
    await button("Mark all read").click();
    await page.getByRole("link",{name:/Exit demo/}).click();
    await page.getByRole("region",{name:"Welcome"}).getByRole("link",{name:"Explore HumanLand"}).click();
    await main.getByText("2 unread").waitFor();
  }
  if(integrated){
    await page.goto(url+"#welcome");
    const feature=page.getByRole("link",{name:/If AI saves us time/});
    const box=await feature.boundingBox();
    assert.ok(box.y+box.height<820,"Workshop must be visible on the welcome page");
    await feature.click();
  }else{
    await visit("");
    await main.getByText(/Could AI give everyone/).click();
  }
  await main.getByText("112.5% of original capacity").waitFor();
  await main.getByText(/208 hours back/).waitFor();
  await main.getByText(/Compare the two weeks/).click();
  await main.getByText(/80 people working/).waitFor();
  await button("View evidence ↓").click();
  await main.getByText(/Customer support · Faster/).waitFor();
  assert.ok(await page.locator("#research summary").evaluate(el=>el===document.activeElement));
  await main.getByRole("slider",{name:/Productivity change/}).press("Home");
  await main.getByText("72% of original capacity").waitFor();
  await button("Fewer jobs").click();
  await main.getByText("80 (-20)").waitFor();
  await button("Weak demand").click();
  await main.locator("dd").getByText("-$9,500",{exact:true}).waitFor();
  await button("Extra review").click();
  await main.getByText("0 hours back",{exact:true}).waitFor();
  await main.getByText(/Jobs, pay, costs/).click();
  await main.getByRole("slider",{name:"Household price change"}).press("End");
  await main.locator("dd").getByText("$76,923").waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await visit("progress");
  await visit("account-workshops/question-productivity-gains");
  await main.locator("dd").getByText("$76,923").waitFor();
  await button("Restore example").click();
  await main.locator("dd").getByText("$23,000").waitFor();
  await button("Discuss this plan ↓").click();
  assert.ok(await page.locator("#discussion").evaluate(el=>el===document.activeElement));
  for(let i=0;i<5;i++)await main.getByText(/Pass and continue/).click();
  await main.getByText(/Trial a shorter week/).click();
  await main.getByText(/Your demo vote · Trial a shorter week/).waitFor();
  await main.getByText(/Pass and continue/).click();
  await button("Finish demo workshop").click();
  await main.getByText(/Review your progress/).click();
  await main.getByText(/Your practice vote · Trial a shorter week/).waitFor();
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);
  console.log("Member demo passed all 12 menu destinations, four widths, practice flows, reset and offline checks.");
}finally{await browser.close()}
