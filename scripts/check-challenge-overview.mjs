import assert from "node:assert/strict";

export async function checkChallengeOverview(page,origin){
  const directory=origin+"/challenges";
  const water=directory+"/HL-WATER-0001";
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(directory,{waitUntil:"networkidle"});
  const cards=page.locator("#challenges").getByRole("article");
  assert.equal(await cards.count(),3);
  for(const [topic,count,gap] of [["Water","72 of 100",18],["Housing","24 of 40",6],["Governance","8 of 10",2]]){
    const card=cards.and(page.locator('[data-topic="'+topic+'"]'));
    assert.ok((await card.innerText()).includes(count));
    assert.ok((await card.innerText()).includes(gap+" short of target"));
    await card.getByText("Where you can help",{exact:true}).waitFor();
  }
  await fits();
  await cards.getByRole("link",{name:/Universal access/}).press("Enter");
  await page.waitForURL(water,{waitUntil:"networkidle"});
  const focus=page.getByRole("region",{name:"Questions to explore"});
  await focus.getByText(/Where could we relocate/).waitFor();
  await focus.getByRole("heading",{name:"Unresolved disagreements"}).waitFor();
  await focus.getByRole("link",{name:/Take part/}).press("Enter");
  await page.waitForURL(water+"#next");
  assert.equal(await page.getByRole("link",{name:/Prepare a workshop/}).getAttribute("href"),"/account-workshops?issue=HL-WATER-0001&edition=6");
  await fits();
  await page.goto(water+"?edition=1",{waitUntil:"networkidle"});
  await focus.getByText(/Where are the taps/).waitFor();
  assert.equal(await focus.getByRole("link",{name:/Examine this claim/}).count(),0);
  await focus.getByRole("link",{name:/Review the evidence/}).press("Enter");
  await page.waitForURL(water+"?edition=1#sources");
  await fits();
}
