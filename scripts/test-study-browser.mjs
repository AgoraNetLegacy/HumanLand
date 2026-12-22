// Use the real offline report with no web server, external requests or model.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { runForecast } from "../sentinel-trial/forecast.mjs";
import { evaluateBlind } from "../sentinel-trial/blind.mjs";
import { blindHtml,studyHtml } from "../sentinel-trial/report.mjs";

const html = studyHtml({forecast:runForecast(),qwen:null});
const browser = await chromium.launch({
  executablePath:process.env.HUMANLAND_BROWSER_TEST_CHROMIUM,
  args:JSON.parse(process.env.HUMANLAND_BROWSER_TEST_ARGS || "[]")
});
try {
  const page = await browser.newPage();
  let requests = 0;
  await page.route("**/*", route => { requests++; return route.abort(); });
  await page.setContent(html);
  await page.getByText("Population split and exclusions").click();
  await page.getByText("Qwen was skipped.",{exact:false}).waitFor();
  for (const width of [390,1280]) {
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),
      "Only individual tables should scroll horizontally");
    assert.equal(await page.getByRole("table").count(),5);
  }
  await page.setContent(blindHtml(await evaluateBlind()));
  await page.getByText("Rules only.",{exact:false}).waitFor();
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    assert.equal(await page.getByRole("table").count(),2);
  }
  assert.equal(requests,0);
  console.log("Offline study passed narrow and wide browser checks.");
} finally {
  await browser.close();
}
