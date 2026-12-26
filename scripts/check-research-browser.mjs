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
  const search=panel.getByRole("searchbox");
  const comparison=panel.getByRole("region",{name:"Evidence comparison"});
  await search.fill("weekday detours");
  assert.equal(await button("S5 · First route count").count(),0);
  await button("S6 · Walking audit").press("Enter");
  await search.fill("S5");
  await button("S5 · First route count").press("Enter");
  assert.match(await comparison.innerText(),/81 homes/);
  assert.match(await comparison.innerText(),/leaves 72/);
  await button("Dismiss comparison").press("Enter");
  assert.equal(await comparison.count(),0);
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
  assert.equal(await search.inputValue(),"");
  assert.match(await comparison.innerText(),/HL-WATER-0001 · Edition 6/);
  await panel.getByText(/People left out/).waitFor();
  await search.fill("private-search-marker");
  await panel.getByText("0 matching sources").waitFor();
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
  assert.doesNotMatch(text,/First route count|private-search-marker|People left out/);
  await file.delete();
  await button("Reset to manual review").press("Enter");
  assert.ok(await download.isDisabled());
  await button("Close research notes").press("Enter");
}

export async function checkWorkshopResearch(page,origin,title,publishedTitle){
  const issue=publishedTitle?"HL-GOVERNANCE-0001":"HL-WATER-0001";
  const edition=publishedTitle?4:6;
  const source=publishedTitle?4:5;
  await page.goto(origin+"/challenges/"+issue+"?edition="+edition,{waitUntil:"networkidle"});
  const review=page.locator("[data-research]");
  await review.getByRole("button",{name:"Build a research note"}).press("Enter");
  if(publishedTitle)assert.equal(await review.getByText(/Optional · Review local Qwen/).count(),0);
  await review.getByRole("group",{name:"Source "+source,exact:true}).getByRole("button",{name:"Keep"}).press("Enter");
  const link=review.getByRole("link",{name:"Discuss this note →"});
  assert.equal(await link.count(),0);
  const check=review.getByRole("checkbox");
  if(publishedTitle){
    const setEarlier=async action=>{
      for(const n of [1,2,3])
        await review.getByRole("group",{name:"Source "+n,exact:true}).getByRole("button",{name:action}).press("Enter");
    };
    await setEarlier("Keep");
    await check.check();
    await review.getByText(/Workshop note exceeds the 4,000-character limit/).waitFor();
    assert.equal(await link.count(),0);
    const pending=page.waitForEvent("download");
    await review.getByRole("button",{name:"Download research note"}).press("Enter");
    const file=await pending;
    const text=await readFile(await file.path(),"utf8");
    assert.ok(text.length>4000 && text.includes(publishedTitle));
    for(const part of ["[S1]","[S4]","Unresolved disagreement","Edition SHA-256"])assert.ok(text.includes(part));
    await file.delete();
    await setEarlier("Reject");
    assert.ok(!await check.isChecked());
    assert.equal(await link.count(),0);
  }
  await check.check();
  const budget=await review.getByText(/Workshop note uses/).innerText();
  const size=Number(budget.match(/uses (\d+) of/)[1]);
  assert.ok(budget.includes((4000-size)+" remaining"));
  await link.press("Enter");
  const preview=page.getByRole("region",{name:"Research note preview"});
  await preview.getByRole("link",{name:title+" →",exact:true}).press("Enter");
  await page.waitForURL(url=>url.searchParams.get("research")===issue+"."+edition && url.hash.startsWith("#research="),{waitUntil:"networkidle"});
  const editor=page.getByRole("textbox",{name:"Fictional contribution",exact:true});
  const memory=page.getByRole("checkbox",{name:"Keep this draft in memory only"});
  const append=preview.getByRole("button",{name:"Append research to draft"});
  await append.waitFor();
  assert.ok(await append.isDisabled());
  assert.equal(await editor.inputValue(),"");
  const writes=[];
  const capture=r=>{if(r.method()!=="GET")writes.push(r.method())};
  page.on("request",capture);
  try{
    await memory.check();
    const reasoning=publishedTitle?"Did we check each register date?":"What if we checked this route on Sunday?";
    const exact="x".repeat(4000-size-2);
    await editor.fill(exact+"x");
    await preview.getByText(/exceed 4,000 characters by 1\./).waitFor();
    assert.equal(await append.count(),0);
    assert.equal(await editor.inputValue(),exact+"x");
    await editor.fill(exact);
    await preview.getByText("0 characters remaining after adding this note.",{exact:true}).waitFor();
    assert.ok(await append.isDisabled());
    await editor.fill(reasoning);
    await preview.getByRole("checkbox").press("Space");
    await append.press("Enter");
    await preview.getByText(/already in your draft/).waitFor();
    const body=await editor.inputValue();
    assert.equal(body.length,reasoning.length+2+size);
    assert.ok(body.startsWith(reasoning+"\n\nResearch note · "+issue+" · Edition "+edition));
    await page.getByText(/Matches the cited edition/).waitFor();
    if(publishedTitle){
      assert.ok(body.includes(publishedTitle));
      await editor.fill(body.replace("Edition 4","Edition 5"));
      await page.getByText(/Research edition unavailable/).waitFor();
      await editor.fill(body);
    }
    for(const phrase of [...(publishedTitle?[publishedTitle]:["First route count","Walking audit"]),"Unresolved disagreement","Edition SHA-256"])
      assert.ok(body.includes(phrase),phrase);
    assert.ok(!page.url().includes("Sunday"));
    assert.ok(await page.evaluate(()=>!JSON.stringify([localStorage,sessionStorage]).includes("Sunday?")));
    const missing=body.replace(/^Unresolved disagreement · .+\n\n/m,"");
    assert.notEqual(missing,body);
    await editor.fill(missing);
    await page.getByRole("button",{name:"Restore original disagreement",exact:true}).click();
    assert.equal(await editor.inputValue(),body);
    await editor.fill(body.replace("[S"+source+"]","[S99]"));
    await page.getByText(/Unmatched research note/).waitFor();
    page.once("dialog",dialog=>dialog.accept());
    await page.getByRole("button",{name:"Remove unmatched note",exact:true}).click();
    assert.equal((await editor.inputValue()).trim(),reasoning);
    await editor.fill("");
    await memory.uncheck();
    assert.deepEqual(writes,[]);
  }finally{page.off("request",capture)}
}
