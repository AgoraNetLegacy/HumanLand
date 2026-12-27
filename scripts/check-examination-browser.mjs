import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";

const button=(root,name)=>root.getByRole("button",{name,exact:true});
const title="Examine this claim";
const noOverflow=async root=>assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));

async function examineWater(root){
  await root.getByText("One source, opposing readings.",{exact:true}).waitFor();
  await root.getByText("26 originals with the same wording · 1 distinct URL").waitFor();
  const trace=root.getByRole("region",{name:"Source paths"});
  await trace.getByText("Trace a citation",{exact:true}).press("Enter");
  await trace.getByText("26 uses in the selected wording · 38 in this round",{exact:true}).waitFor();
  await trace.getByText("31 supporting · 3 challenging · 4 for context",{exact:true}).waitFor();
  await trace.getByText("Trace a citation",{exact:true}).press("Enter");
  await button(root,"Read challenging citation").press("Enter");
  const context=root.getByRole("region",{name:"Original context"});
  assert.ok(await context.evaluate(el=>el===document.activeElement));
  const current=context.getByLabel("Inspect an original");
  assert.match(await current.locator("option:checked").innerText(),/Reader 015 · Challenges the claim/);
  await button(context,"Back to selected statement ↑").press("Enter");
  assert.ok(await root.getByRole("heading",{name:"Selected statement"}).evaluate(el=>el===document.activeElement));
  assert.match(await current.locator("option:checked").innerText(),/Reader 014/);
  await button(root,"Consequences").press("Enter");
  await root.getByText(/who bears the cost/).waitFor();
  await noOverflow(root);
}

export async function openExamination(page,opener){
  // Before React enables the fieldset, Enter stays on the previous control
  // and can collapse the comparison or close the newly mounted map.
  await opener.and(page.locator("button:enabled")).waitFor();
  await opener.press("Enter");
  const dialog=page.getByRole("dialog",{name:title});
  await dialog.waitFor();
  return dialog;
}

// Called from the existing crowded Water fixture with the campaign selected.
export async function checkExamination(page,map){
  const opener=button(map,title);
  const before=await map.getByLabel("Explore a statement").inputValue();
  const url=page.url(),writes=[];
  const observe=req=>{if(req.method()!=="GET")writes.push(req.method())};
  page.on("request",observe);
  try{
    const dialog=await openExamination(page,opener);
    await examineWater(dialog);
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"detached"});
    await page.waitForFunction(()=>document.activeElement?.textContent==="Examine this claim");
    assert.equal(await map.getByLabel("Explore a statement").inputValue(),before);
    assert.equal(page.url(),url);
    await openExamination(page,opener);
    assert.equal(await button(dialog,"Next test").getAttribute("aria-pressed"),"true");
    await button(dialog,"Return to map").press("Enter");
    await dialog.waitFor({state:"detached"});
    assert.deepEqual(writes,[]);
  }finally{page.off("request",observe)}
}

export async function checkOfflineClaims(browser,path,width=390){
  const page=await browser.newPage({viewport:{width,height:820},offline:true});
  const requests=[],errors=[];
  page.on("request",r=>{if(!r.url().startsWith("file:"))requests.push(r.method())});
  page.on("pageerror",e=>errors.push(e.message));
  try{
    await page.goto(pathToFileURL(path).href);
    await examineWater(page.locator("main"));
    await button(page,"Seven Days").press("Enter");
    await page.getByText("Author correction",{exact:true}).first().waitFor();
    await page.getByText(/^Counterargument ·/).press("Enter");
    await page.getByText(/It does not say who agreed/).last().waitFor();
    await noOverflow(page.locator("body"));
    await button(page,"The Last Bus").press("Enter");
    await page.getByText(/The origin is unknown/).waitFor();
    await button(page,"Assumptions").press("Enter");
    await page.getByText(/Whose experience/).waitFor();
    await noOverflow(page.locator("body"));
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}

export async function practiceEndorsement(page){
  const lab=page.getByRole("region",{name:"Endorsement practice"});
  const writes=[];
  const capture=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",capture);
  try{
    await button(lab,"Ask about the routes").press("Enter");
    await lab.getByText(/Asking leaves your support unchanged/).waitFor();
    await lab.getByText("No endorsement for edition 5.").waitFor();
    await button(lab,"Consider supporting edition 5").press("Enter");
    await button(lab,"Cancel").press("Enter");
    await lab.getByText("No endorsement for edition 5.").waitFor();
    await button(lab,"Consider supporting edition 5").press("Enter");
    await button(lab,"Confirm support for edition 5").press("Enter");
    await button(lab,"Reveal the correction").press("Enter");
    await lab.getByText("You supported the count in edition 5.").waitFor();
    await lab.getByText("No endorsement for edition 6.").waitFor();
    await button(lab,"Withdraw support for edition 5").press("Enter");
    await lab.getByText("Support withdrawn for edition 5.").waitFor();
    await lab.getByText("No endorsement for edition 6.").waitFor();
    await noOverflow(lab);
    await button(lab,"Reset practice").press("Enter");
    await lab.getByText("No endorsement for edition 5.").waitFor();
    assert.deepEqual(writes,[]);
  }finally{page.off("request",capture)}
}

export async function checkRepetition(page,map){
  const writes=[];
  const capture=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",capture);
  try{
    await button(map,"Check repetition").and(page.locator("button:enabled")).press("Enter");
    const panel=map.getByRole("region",{name:"Repetition and dissent"});
    await panel.getByText("Contributions · 26 / Distinct links · 1 / Disputing citations · 1").waitFor();
    await panel.getByText("Reader 015",{exact:true}).waitFor();
    await noOverflow(panel);
    const dialog=await openExamination(page,button(panel,title));
    await dialog.getByText("One source, opposing readings.",{exact:true}).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"detached"});
    await page.waitForFunction(()=>document.activeElement?.textContent==="Examine this claim");
    const groups=panel.getByLabel("What to inspect");
    await groups.selectOption({index:2});
    await panel.getByText("Contributions · 38 / Distinct links · 1 / Disputing citations · 3").waitFor();
    await groups.selectOption("questions");
    await panel.getByText("Who delivers water to residents without a street address?",{exact:true}).waitFor();
    await noOverflow(map);
    assert.deepEqual(writes,[]);
    await button(map,"Map").press("Enter");
  }finally{page.off("request",capture)}
}
