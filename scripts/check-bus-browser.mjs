import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

export async function checkBusBrowser(page,origin){
  await page.goto(origin+"/challenges/HL-HOUSING-0001?edition=3",{waitUntil:"networkidle"});
  await page.getByRole("link",{name:"Try The Last Bus →"}).press("Enter");
  await page.waitForURL(origin+"/projects/last-bus",{waitUntil:"networkidle"});
  const writes=[];
  const observe=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",observe);
  try{
    await exerciseBus(page);
    assert.deepEqual(writes,[]);
  }finally{page.off("request",observe)}
  await page.getByRole("radio",{name:/Bypass Mill Row/}).press("Space");
  await page.reload({waitUntil:"networkidle"});
  assert.ok(await page.getByRole("radio",{name:/All stops/}).isChecked());
  await page.getByRole("status").getByText("6 short",{exact:true}).waitFor();
}

export async function exerciseBus(page){
  const radio=name=>page.getByRole("radio",{name});
  const status=page.getByRole("status");
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await status.getByText("6 short",{exact:true}).waitFor();
  await fits();
  await radio(/Bypass Mill Row/).press("Space");
  await status.getByText("Target met").waitFor();
  await status.getByText("Lost access · Mill Row").waitFor();
  await page.getByRole("button",{name:"Compare against this plan"}).press("Enter");
  await radio(/Open the footbridge/).press("Space");
  await radio(/^00:15$/).press("Space");
  await status.getByText("6 gained · 6 lost").waitFor();
  await status.getByText("Lost access · Heights").waitFor();
  await radio(/^10 min$/).press("Space");
  await status.getByText("22 gained · 0 lost").waitFor();
  await page.getByText("Check the travel times",{exact:true}).press("Enter");
  await page.getByText("Northbank · 15 min after boarding").waitFor();
  await fits();
  const event=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download trial proposal (.md)"}).press("Enter");
  const file=await event;
  assert.equal(file.suggestedFilename(),"HumanLand-Last-Bus.md");
  const note=await readFile(await file.path(),"utf8");
  for(const s of ["Fictional","Open the footbridge · 00:15","Bypass Mill Row · 00:05","34 of 40","22 gained"])
    assert.ok(note.includes(s));
  await radio(/^15 min$/).press("Space");
  await status.getByText(/Misses the 00:15 bus/).waitFor();
  await page.getByRole("button",{name:"Reset",exact:true}).press("Enter");
  await status.getByText("6 short",{exact:true}).waitFor();
  assert.ok(await radio(/^0 min$/).isChecked());
  assert.ok(await radio(/^00:05$/).isChecked());
  assert.ok(await page.getByRole("button",{name:"Compare against this plan"}).isDisabled());
}
