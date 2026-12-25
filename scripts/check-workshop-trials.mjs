import assert from "node:assert/strict";

const button=(page,name)=>page.getByRole("button",{name,exact:true});
const editor=page=>page.getByRole("textbox",{name:"Fictional contribution",exact:true});
const dialog=page=>page.getByRole("dialog");
const preview=page=>button(dialog(page),"Preview for my draft →").press("Enter");
const append=page=>button(dialog(page),"Append to draft").press("Enter");

export async function bringTrial(page,origin,title){
  await page.goto(origin+"/projects/seven-days",{waitUntil:"networkidle"});
  await page.getByRole("radio",{name:/Hold a joint meeting/}).press("Space");
  await button(page,"Compare against this plan").press("Enter");
  await page.getByRole("radio",{name:/Give the clerk/}).press("Space");
  const link=page.getByRole("link",{name:"Discuss this comparison →"});
  const href=await link.getAttribute("href");
  assert.equal(href,"/account-workshops?issue=HL-GOVERNANCE-0001&edition=3#trial=v1.seven-days.fallback.meeting.0");
  await link.press("Enter");
  const destination=page.getByRole("region",{name:"Workshop destination"});
  await destination.waitFor();
  if(title)await destination.getByRole("link",{name:title+" →",exact:true}).press("Enter");
  else assert.ok(await page.locator('textarea[name="question"]').inputValue());
}

export async function checkTrialDraft(page){
  const text=editor(page);
  const original=await text.inputValue();
  const writes=[];
  const capture=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",capture);
  try{
    await button(page,"Review my Seven Days comparison").press("Enter");
    await dialog(page).getByRole("status").getByText(/8 agreed · 2 provisional/).waitFor();
    await preview(page);
    await dialog(page).getByText(/10 agreed · 0 provisional/).last().waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({state:"detached"});
    assert.equal(await text.inputValue(),original);
    const memory=page.getByRole("checkbox",{name:"Keep this draft in memory only"});
    await memory.check();
    await text.fill("Keep my private reasoning.");
    await button(page,"Review my Seven Days comparison").press("Enter");
    await preview(page);
    await append(page);
    const body=await text.inputValue();
    assert.ok(body.startsWith("Keep my private reasoning.\n\nFictional simulation"));
    assert.ok(body.includes("[trial v1.seven-days.fallback.meeting.0]"));
    assert.ok(await page.evaluate(()=>!JSON.stringify([localStorage,sessionStorage]).includes("Keep my private reasoning.")));
    await button(page,"Review my Seven Days comparison").press("Enter");
    await preview(page);
    assert.ok(await button(page,"Append to draft").isDisabled());
    await button(page,"Close experiment").press("Enter");
    await text.fill("x".repeat(4000));
    await button(page,"Try The Last Bus").press("Enter");
    await preview(page);
    assert.ok(await button(page,"Append to draft").isDisabled());
    await button(page,"Close experiment").press("Enter");
    assert.equal((await text.inputValue()).length,4000);
    await text.fill(original);
    await memory.uncheck();
    assert.deepEqual(writes,[]);
  }finally{page.off("request",capture)}
}

export async function appendBus(page){
  const before=await editor(page).inputValue();
  await button(page,"Try The Last Bus").press("Enter");
  await dialog(page).getByRole("radio",{name:/Bypass Mill Row/}).press("Space");
  await preview(page);
  await append(page);
  const body=await editor(page).inputValue();
  assert.ok(body.startsWith(before+"\n\n"));
  assert.ok(body.includes("6 lost (Mill Row)"));
  assert.ok(body.includes("[trial v1.last-bus.express-5.local-5.0]"));
  return body;
}

export async function checkReplay(page){
  const reply=page.getByLabel("Respond to");
  const target=await reply.inputValue();
  assert.ok(target);
  await button(page,"Rerun The Last Bus").press("Enter");
  assert.ok(await dialog(page).getByRole("radio",{name:/Bypass Mill Row/}).isChecked());
  await dialog(page).getByRole("status").getByText("Lost access · Mill Row").waitFor();
  await button(page,"Compare against this plan").press("Enter");
  await dialog(page).getByRole("radio",{name:/Open the footbridge/}).press("Space");
  await preview(page);
  await append(page);
  assert.equal(await reply.inputValue(),target);
  assert.ok((await editor(page).inputValue()).includes("[trial v1.last-bus.bridge-5.express-5.0]"));
}
