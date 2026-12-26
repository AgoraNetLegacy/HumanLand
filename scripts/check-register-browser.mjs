import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

export async function checkRegisterBrowser(page,origin){
  const path=origin+"/challenges/HL-GOVERNANCE-0001";
  await page.goto(path+"?edition=2",{waitUntil:"networkidle"});
  assert.equal(await page.getByRole("link",{name:"Try Seven Days →"}).count(),0);
  await page.goto(path+"?edition=3",{waitUntil:"networkidle"});
  await page.getByRole("link",{name:"Try Seven Days →"}).press("Enter");
  await page.waitForURL(origin+"/projects/seven-days",{waitUntil:"networkidle"});
  const writes=[];
  const capture=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",capture);
  try{
    await exerciseRegister(page);
    assert.deepEqual(writes,[]);
  }finally{page.off("request",capture)}
  await page.getByRole("radio",{name:/Hold a joint meeting/}).press("Space");
  await page.reload({waitUntil:"networkidle"});
  await page.getByRole("status").getByText("2 short").waitFor();
  assert.ok(await page.getByRole("radio",{name:/Wait for both offices/}).isChecked());
  assert.equal(await page.getByRole("link",{name:/Read the original Governance/}).getAttribute("href"),
    "/challenges/HL-GOVERNANCE-0001?edition=3#experiment");
  await page.getByRole("link",{name:"Try The Last Bus →"}).press("Enter");
  await page.waitForURL(origin+"/projects/last-bus",{waitUntil:"networkidle"});
  await page.getByRole("status").getByText("6 short").waitFor();
}

export async function exerciseRegister(page){
  const radio=name=>page.getByRole("radio",{name});
  const status=page.getByRole("status");
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await status.getByText("2 short").waitFor();
  await fits();
  await radio(/Hold a joint meeting/).press("Space");
  await status.getByText(/10 agreed · 0 provisional/).waitFor();
  await page.getByRole("button",{name:"Compare against this plan"}).press("Enter");
  await radio(/Give the clerk a fallback/).press("Space");
  await status.getByText(/8 agreed · 2 provisional/).waitFor();
  await status.getByText("0 gained · 0 lost").waitFor();
  await status.getByText(/still need to agree/).waitFor();
  const crossing=page.getByRole("row",{name:/Crossing/});
  await crossing.getByText("Agreed · day 7").waitFor();
  await crossing.getByText("Clerk · day 5").waitFor();
  const pending=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download trial proposal (.md)"}).press("Enter");
  const download=await pending;
  assert.equal(download.suggestedFilename(),"HumanLand-Seven-Days.md");
  const text=await readFile(await download.path(),"utf8");
  for(const term of ["8 agreed · 2 provisional","10 agreed · 0 provisional","Agreed · day 7 → Clerk · day 5"])
    assert.ok(text.includes(term));
  await radio(/^3 days$/).press("Space");
  await status.getByText(/6 agreed · 1 provisional/).waitFor();
  await page.getByText("Check the filing days").press("Enter");
  await page.getByText(/Crossing · details on day 8/).waitFor();
  await fits();
  await page.getByRole("button",{name:"Reset",exact:true}).press("Enter");
  await status.getByText("2 short").waitFor();
  assert.ok(await radio(/^0 days$/).isChecked());
}
