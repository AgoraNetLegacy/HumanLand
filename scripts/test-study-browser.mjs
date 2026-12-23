// Use the real offline report with no web server, external requests or model.
import {pressureStudy} from "../sentinel-trial/pressure.mjs";
import {makeDrill} from "../sentinel-trial/operator.mjs";
import {drillHtml} from "../sentinel-trial/drill-page.mjs";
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
  for(const assisted of [false,true]){
    // A fresh document avoids inheriting the previous static report's CSP.
    const page=await browser.newPage();
    await page.route("**/*", route=>{requests++;return route.abort()});
    const drill=await makeDrill({draw:n=>n-1});
    // Deliberately incorrect stand-in. Scoring must follow the operator.
    if(assisted){
      drill.assigned=drill.valid=8;
      for(const task of drill.tasks.slice(0,8)){
        task.assisted=true;
        task.suggestion="MONITOR";
      }
    }
    await page.setContent(drillHtml(pressureStudy(),drill));
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
    await page.setViewportSize({width:assisted?390:1280,height:850});
    assert.ok(await fits());
    await page.getByText("Start exercise").click();
    for(const task of drill.tasks){
      assert.ok(await fits());
      assert.equal(await page.locator("#suggestion").isVisible(),task.assisted);
      await page.locator('input[value="'+task.expected+'"]').check();
      await page.locator('input[value="'+(task.evidence.refused?"yes":"no")+'"]').check();
      await page.getByText("Record and continue").click();
    }
    await page.getByText("Your operator results").waitFor();
    assert.ok(await fits());
    assert.equal(await page.getByText(assisted?"8 of 8 first checks correct":"16 of 16 first checks correct").count(),assisted?2:1);
    assert.equal(await page.locator("#review li").count(),16);
    await page.close();
  }
  assert.equal(requests,0);
  console.log("Offline study passed narrow and wide browser checks.");
} finally {
  await browser.close();
}
