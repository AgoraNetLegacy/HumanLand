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

export async function checkAmplification(page,map){
  const writes=[];
  const capture=r=>{if(r.method()!=="GET"||new URL(r.url()).hostname==="water.example")writes.push(r.method())};
  page.on("request",capture);
  try{
    await button(map,"Trace amplification").and(page.locator("button:enabled")).press("Enter");
    const panel=map.getByRole("region",{name:"Amplification review"});
    const initial=panel.getByText("3 unresolved steps · Independence unknown");
    await initial.waitFor();
    await button(panel,"Try one shared survey").press("Enter");
    const result=panel.getByText("Links · 3 / Contributions · 51 / Idea cards · 14 / Disputing citations · 3");
    await result.waitFor();
    await panel.getByText(/Repeated cards account for 39 of these 51/).waitFor();
    await noOverflow(map);
    const opener=button(panel,"Inspect disputing citation");
    const dialog=await openExamination(page,opener);
    await dialog.getByText("One source, opposing readings.",{exact:true}).waitFor();
    // Move on as soon as the dialog unmounts, even on a slow CI runner.
    // Restoring focus a frame late used to redirect Enter to the opener.
    const summary=panel.locator("summary").filter({hasText:"Trace a citation"});
    const focus=await summary.evaluateHandle(next=>{
      const modal=document.querySelector("dialog[open]");
      const state={};
      const observer=new MutationObserver(()=>{
        if(modal.isConnected)return;
        observer.disconnect();
        state.restored=document.activeElement.textContent.trim();
        next.focus();
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          state.retained=document.activeElement===next;
        }));
      });
      observer.observe(document.body,{childList:true});
      return state;
    });
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"detached"});
    await page.waitForFunction(state=>state.retained!==undefined,focus);
    assert.deepEqual(await focus.jsonValue(),{
      restored:"Inspect disputing citation",retained:true
    });
    await focus.dispose();
    await page.keyboard.press("Enter");
    assert.equal(await summary.evaluate(el=>el.parentElement.open),true);
    await panel.getByLabel("Visible citation").selectOption({index:1});
    await panel.getByLabel("Why might this link be wrong?").fill("A different sample could have been used.");
    await button(panel,"Dispute this link").press("Enter");
    await panel.getByText(/Links · 2 \/ Contributions · 44/).waitFor();
    await button(panel,"Restore this link").press("Enter");
    await result.waitFor();
    await button(panel,"Clear assumptions").press("Enter");
    await initial.waitFor();
    const target=panel.getByLabel("What does it draw on?");
    const reason=panel.getByLabel("Reason for this link");
    await target.selectOption("original");
    await reason.fill("The report describes the survey.");
    await button(panel,"Test this link").press("Enter");
    await panel.getByText(/Links · 1 \/ Contributions · 38/).waitFor();
    await panel.getByLabel("Visible citation").selectOption({index:1});
    await target.selectOption({index:2});
    await reason.fill("The brief quotes the report.");
    await button(panel,"Test this link").press("Enter");
    await panel.getByText(/Links · 2 \/ Contributions · 45/).waitFor();
    await button(panel,"Try one shared survey").press("Enter");
    await result.waitFor();
    await map.getByLabel("Discussion round").selectOption({index:1});
    await button(map,"Trace amplification").press("Enter");
    await initial.waitFor();
    await map.getByLabel("Discussion round").selectOption({index:0});
    await button(map,"Trace amplification").press("Enter");
    await initial.waitFor();
    assert.deepEqual(writes,[]);
    await button(map,"Map").press("Enter");
  }finally{page.off("request",capture)}
}
