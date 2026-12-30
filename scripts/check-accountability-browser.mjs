import assert from "node:assert/strict";

export async function checkAccountability(page,origin){
  const challenge=origin+"/challenges";
  const writes=[];
  const track=req=>{if(req.method()==="POST"&&req.url().startsWith(origin+"/api/"))writes.push(req.url())};
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const link=name=>page.getByRole("link",{name,exact:true});
  page.on("request",track);
  try{
    await page.goto(challenge+"#question-addiction-and-mental-health",{waitUntil:"networkidle"});
    await link("Addiction treatment access →").press("Enter");
    await page.getByText("Current openings unknown",{exact:true}).waitFor();
    await page.getByText(/B.C. counted 3,780/).waitFor();
    await link("Revisit the crisis response question →").first().press("Enter");
    await link("Mental health and follow-up →").click();
    await page.locator("#question-care-after-crisis[open]").waitFor();
    await fits();
    await link("Mental health").click();
    await page.getByText(/one in ten waited at least 143 days/).waitFor();
    await page.getByLabel("Find a category or issue").fill("BCLC");
    await page.locator("#topics").getByText("1 category · 1 issue",{exact:true}).waitFor();
    await link("Investigate gambling revenue →").press("Enter");
    await page.waitForURL(challenge+"/gambling",{waitUntil:"networkidle"});
    const ledger=page.getByRole("region",{name:"What reached the province?"}).locator("dl");
    for(const value of ["$2.8 billion CAD","$2,803,327,000 CAD","−$1,320,603,000 CAD","$1,394,827,000 CAD"]){
      await ledger.getByText(value,{exact:true}).waitFor();
    }
    const scenario=page.locator("#scenario");
    const gap=scenario.getByRole("status").locator("strong");
    await gap.getByText("$69.74 million CAD",{exact:true}).waitFor();
    await gap.getByText("$69,741,350 CAD",{exact:true}).waitFor();
    await scenario.getByRole("slider",{name:/Share of loss replaced/}).press("End");
    await gap.getByText("$0 CAD",{exact:true}).waitFor();
    await scenario.getByRole("button",{name:"Reset scenario"}).click();
    await gap.getByText("$69.74 million CAD",{exact:true}).waitFor();
    assert.equal(await link("Prepare a workshop →").getAttribute("href"),"/account-workshops?topic=question-gambling-revenue");
    await fits();
    await link("Examine the system →").click();
    await page.waitForURL(challenge+"/dependencies?topic=question-gambling-revenue",{waitUntil:"networkidle"});
    await page.getByRole("button",{name:"What if prevention works?"}).press("Enter");
    await page.locator("#current-question").getByText(/use of gambling income in public budgets/).waitFor();
    assert.equal(await link("Prepare a workshop").getAttribute("href"),"/account-workshops?topic=dependency-success-question-gambling-revenue");
    await fits();
    assert.deepEqual(writes,[]);
  }finally{page.off("request",track)}
}
