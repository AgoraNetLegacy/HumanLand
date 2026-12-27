import assert from "node:assert/strict";
export async function checkTopics(page,origin){
  await page.goto(origin,{waitUntil:"networkidle"});
  await page.getByRole("link",{name:/Choose a question/}).press("Enter");
  await page.locator("#topics").getByRole("link",{name:/Browse categories/}).press("Enter");
  await page.waitForURL(origin+"/challenges#topics",{waitUntil:"networkidle"});
  const browse=page.locator("#topics");
  const search=browse.getByLabel("Find a category or issue");
  await browse.getByText("15 categories · 124 issues").waitFor();
  await browse.locator("summary").filter({hasText:"Inflation & affordability"}).press("Enter");
  await browse.getByText("Housing affordability",{exact:true}).press("Enter");
  await browse.getByText(/Can two full-time incomes/).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await search.fill("biometric");
  await browse.getByText("1 category · 1 issue").waitFor();
  const prepare=browse.getByRole("link",{name:/Prepare a workshop/});
  assert.equal(await prepare.getAttribute("href"),"/account-workshops?topic=question-biometric-databases");
  await search.fill("nothingmatchesxyz");
  await browse.getByText(/No issues found/).waitFor();
  await browse.getByRole("button",{name:"Clear search"}).press("Enter");
  await browse.getByText("15 categories · 124 issues").waitFor();
  const paths=await page.locator('#topics a[href^="/investigations/"]').evaluateAll(links=>links.map(link=>link.pathname));
  assert.equal(new Set(paths).size,12);
  for(const path of paths){
    const response=await page.goto(origin+path);
    assert.equal(response.status(),200);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path);
    assert.equal(await page.locator("#discussion li").count(),7);
    assert.ok(await page.locator("#links a").count()>0);
  }
  await page.goto(origin+"/investigations/work",{waitUntil:"networkidle"});
  await page.getByText("Practice checking two reports").press("Enter");
  await page.getByLabel(/How many separate counts/).selectOption("two");
  await page.getByText(/Check the origin again/).waitFor();
  const slider=page.getByRole("slider");
  await slider.press("Home");
  await page.getByText(/16 fewer/).waitFor();
  await page.getByRole("button",{name:"Reset comparison"}).press("Enter");
  assert.equal(await slider.inputValue(),"25");
  await page.getByRole("link",{name:/Explore healthcare/}).press("Enter");
  await page.waitForURL(origin+"/investigations/health");
  await page.getByRole("link",{name:/Prepare a workshop/}).press("Enter");
  await page.waitForURL(origin+"/account-workshops?topic=health");
  await page.getByText(/Private workshops require/).waitFor();
  assert.equal((await page.request.get(origin+"/investigations/unknown")).status(),404);
}
