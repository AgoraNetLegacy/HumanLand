import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

export async function checkResearch(page,waterURL) {
  const panel=page.locator("[data-research]");
  const button=name=>panel.getByRole("button",{name,exact:true});
  const choose=(name,action)=>panel.getByRole("group",{name,exact:true}).getByRole("button",{name:action}).press("Enter");
  await button("Build a research note").press("Enter");
  await panel.getByText("Manual review · AI off").waitFor();
  const download=button("Download research note");
  const confirm=panel.getByRole("checkbox");
  await choose("Source 5","Keep");
  await confirm.press("Space");
  assert.ok(await download.isEnabled());
  const payload=await (await page.request.get(waterURL+"/download?edition=6")).json();
  const packet={format:"humanland-research-v1",issue:"HL-WATER-0001",edition:6,
    digest:payload.manifest.digest,selection:{sources:[5,6],focus:"access"}};
  await panel.getByText("Optional · Review local Qwen suggestions").press("Enter");
  const input=panel.getByLabel("Suggestion JSON");
  await input.fill(JSON.stringify({...packet,selection:{...packet.selection,sources:[99]}}));
  await button("Load suggestions").press("Enter");
  await panel.getByRole("alert").waitFor();
  assert.ok(await download.isEnabled());
  await input.fill(JSON.stringify(packet));
  await button("Load suggestions").press("Enter");
  await panel.getByText(/AI-assisted review/).waitFor();
  assert.ok(await download.isDisabled());
  await choose("Source 6","Keep");
  await choose("Source 5","Reject");
  await confirm.press("Space");
  assert.ok(await download.isDisabled());
  await choose("Review question","Keep");
  assert.ok(!await confirm.isChecked());
  await confirm.press("Space");
  await panel.getByText("Draft preview",{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Research note must fit mobile");
  const pending=page.waitForEvent("download");
  await download.press("Enter");
  const file=await pending;
  const text=await readFile(await file.path(),"utf8");
  assert.match(text,/AI suggestion retained by reviewer/);
  assert.match(text,/AI-selected review question/);
  assert.match(text,/Unresolved disagreement/);
  assert.doesNotMatch(text,/First route count/);
  await file.delete();
  await button("Reset to manual review").press("Enter");
  assert.ok(await download.isDisabled());
  await button("Close research notes").press("Enter");
}
