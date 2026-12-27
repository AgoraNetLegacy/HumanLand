import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

// Reuse the signed-out, narrow-screen context in the isolated browser suite.
export async function checkRentExample(page, origin) {
  const path = "/investigations/metro-vancouver-rent/1";
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(origin, {waitUntil:"networkidle"});
  const guest = page.locator('section[aria-labelledby="welcome-title"]');
  assert.equal(await guest.getByRole("link", {name:"Read the sources"}).getAttribute("href"), path+"#sources");
  await guest.getByRole("link", {name:/Check the numbers/}).press("Enter");
  await page.waitForURL(origin+path, {waitUntil:"networkidle"});
  const tool = page.getByRole("region", {name:"Rent calculator"});
  const status = tool.getByRole("status");
  const field = name => tool.getByRole("textbox", {name});
  const rent = field(/Monthly rent/);
  const check = async text => assert.ok((await status.innerText()).includes(text), text);
  await check("$370 above");
  await check("35.3%");
  await tool.getByRole("link",{name:/See comparison/}).press("Enter");
  await page.waitForURL(origin+path+"#monthly-result");
  await page.getByRole("link", {name:/Where did the numbers/}).press("Enter");
  await page.waitForURL(origin+path+"#sources");
  await page.locator("#sources").getByText(/No listings/).waitFor();
  await page.getByRole("link", {name:/Return to the calculator/}).press("Enter");
  await page.waitForURL(origin+path+"#calculator");

  const requests = [];
  const track = req => requests.push(req);
  page.on("request", track);
  try {
    await rent.fill("1980");
    await check("$100 below");
    await rent.fill("2080");
    await check("Exactly at the benchmark");
    await rent.fill("");
    await check("Check the highlighted values");
    assert.equal(await rent.getAttribute("aria-invalid"), "true");
    await rent.fill("2719.84");
    await field(/Hours per person/).fill("0");
    await check("undefined");
    await field(/Hours per person/).fill("40");
    await check("$639.84 above");
    await tool.getByText("Show the calculation").press("Enter");
    await tool.getByText(/Annual pay ÷ 12/).waitFor();
    await page.getByText("Keep a question for later").press("Enter");
    const note = page.getByLabel(/What would you ask someone/);
    const save = page.getByRole("button", {name:"Download my question"});
    assert.ok(await save.isDisabled());
    const words = "Would the fare change the comparison?";
    await note.fill(words);
    const downloading = page.waitForEvent("download");
    await save.press("Enter");
    const file = await downloading;
    assert.equal(await readFile(await file.path(),"utf8"),
      "HumanLand · Fictional rent exercise · Edition 1\n\nMy question\n"+words+"\n");
    await file.delete();
    assert.equal(page.url(), origin+path+"#calculator");
    const stored = await page.evaluate(() =>
      JSON.stringify([localStorage,sessionStorage,history.state,document.cookie]));
    assert.ok(!stored.includes(words) && !stored.includes("2719.84"));
    assert.ok(!requests.some(r => r.method() !== "GET" || r.url().includes("2719.84") || r.postData()));
    await page.getByRole("button", {name:"Clear note"}).press("Enter");
    assert.equal(await note.inputValue(),"");
    await tool.getByRole("button", {name:"Reset example"}).press("Enter");
    await check("$370 above");
    await rent.fill("2719.84");
    await note.fill(words);
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:860});
      await fits();
    }
  } finally {
    page.off("request",track);
    await page.setViewportSize({width:390,height:844});
  }
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await rent.inputValue(),"2450");
  assert.equal(await page.locator("#private-question").inputValue(),"");
  await page.goto(origin+"/challenges",{waitUntil:"networkidle"});
  await page.getByRole("searchbox",{name:"Search world challenges"}).fill("rent");
  const sample = page.getByRole("complementary",{name:"Separate practice exercise"});
  assert.equal(await sample.getByRole("link",{name:/two full-time jobs/}).getAttribute("href"),path);
  await page.getByRole("searchbox",{name:"Search world challenges"}).fill("locked gate");
  assert.equal(await sample.count(),0);
  for (const invalid of [path+"0", path.replace("metro-vancouver-rent","HL-HOUSING-0001")]) {
    assert.equal((await page.request.get(origin+invalid)).status(),404);
  }
}
