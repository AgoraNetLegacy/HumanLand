import assert from "node:assert/strict";

// Run with a signed-out, phone-width page on the isolated demo.
export async function checkValues(page,origin){
  const directory=page.locator('#values[data-ready="true"]');
  const choose=name=>directory.getByRole("button",{name,exact:true});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const posts=[];
  const capture=req=>{if(req.method()==="POST"&&req.url().startsWith(origin+"/api/"))posts.push(req.url())};
  page.on("request",capture);
  try{
    await page.goto(origin+"/circles",{waitUntil:"networkidle"});
    await directory.waitFor();
    assert.equal(await directory.locator("button[aria-pressed]").count(),7);
    await choose("Harmony").press("Enter");
    await page.getByText("2 communities · Harmony",{exact:true}).waitFor();
    await fits();
    await choose("Compassion").press("Space");
    await page.getByText("3 communities · Harmony · Compassion",{exact:true}).waitFor();
    await choose("Compassion").click();
    await directory.getByRole("link",{name:/Explore challenges/}).click();
    await page.waitForURL(origin+"/challenges#values=harmony",{waitUntil:"networkidle"});
    await directory.locator('button[aria-pressed=true]').waitFor();
    const topics=page.locator("#topics");
    assert.ok(await topics.locator("details[open] > summary").count()>1);
    assert.equal(await page.locator("#challenges article").count(),1);
    assert.equal(await page.locator("#practice a[href^='/investigations/']").count(),4);
    const input=topics.getByLabel("Find a category or issue");
    await input.fill("addiction");
    await topics.getByText("2 categories · 3 issues",{exact:true}).waitFor();
    await topics.getByText(/A crisis response can affect recovery/).waitFor();
    await topics.getByLabel(/With official statistics/).check();
    await topics.getByText(/No issues found/).waitFor();
    await choose("Clear values").click();
    assert.equal(await input.inputValue(),"addiction");
    assert.equal(await page.locator("#challenges article").count(),3);
    assert.equal(await page.locator("#practice a[href^='/investigations/']").count(),12);
    await fits();
    assert.deepEqual(posts,[]);
  }finally{page.off("request",capture)}
}
