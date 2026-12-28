import assert from "node:assert/strict";

export async function checkHelp(page,origin){
  const button=name=>page.getByRole("button",{name,exact:true});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(origin+"/help",{waitUntil:"networkidle"});
  await fits();
  await button("Start tour").click();
  await button("A doctor this week").click();
  await button("Next").click();
  await button("Next").click();
  await button("Who was surveyed?").click();
  await page.getByText(/Exactly\. If only/).waitFor();
  await button("Exit tour").click();
  await page.reload({waitUntil:"networkidle"});
  await button("Resume tour").click();
  await page.getByText("Try a practice reply").waitFor();
  for(let i=0;i<3;i++)await button("Next").click();
  await fits();
  await page.getByText("Open A doctor this week →").click();
  await page.locator("#pilot-panel").waitFor();
  assert.match(page.url(),/#guide-question-public-healthcare$/);
  await page.goto(origin+"/help?topic=HLC-04",{waitUntil:"networkidle"});
  await page.getByText("Open Membership →").waitFor();
  const search=page.getByRole("searchbox");
  await search.fill("vote");
  await page.locator("summary").filter({hasText:"Why can’t I vote?"}).click();
  await page.getByText("Find my polls →").waitFor();
  await search.fill("xyzxyz");
  await button("Show all questions").click();
  await page.getByRole("link",{name:"Progress",exact:true}).click();
  await page.getByRole("heading",{name:"Collective progress"}).waitFor();
  await fits();
}
