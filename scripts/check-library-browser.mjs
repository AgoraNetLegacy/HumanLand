import {generateKeyPairSync,sign} from "node:crypto";
import {canonicalJson} from "../lib/public-record-schema.mjs";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

// Use only downloaded fictional records. Exercise the reader after cutting
// connectivity so a successful check cannot rely on another server lookup.
export async function checkLibraryBrowser(page,origin){
  await page.goto(origin+"/challenges",{waitUntil:"networkidle"});
  const download=page.waitForEvent("download");
  await page.getByRole("link",{name:"Download snapshot (JSON)"}).press("Enter");
  const copy=await download;
  assert.match(copy.suggestedFilename(),/^HumanLand-library-[0-9a-f]{12}\.json$/);
  const data=await readFile(await copy.path());
  const reading=page.waitForEvent("download");
  await page.getByRole("link",{name:"Save offline reader (HTML)"}).press("Enter");
  const html=await reading;
  assert.equal(html.suggestedFilename(),copy.suggestedFilename().replace("library","reader").replace(".json",".html"));
  const contents=await readFile(await html.path(),"utf8");
  assert.match(contents,/Unresolved disagreement/);
  assert.doesNotMatch(contents,/<script|<iframe/i);
  const edition=await page.request.get(origin+"/challenges/HL-WATER-0001/download?edition=6");
  await page.getByRole("link",{name:"Check saved files →"}).press("Enter");
  await page.waitForURL(origin+"/verify#library",{waitUntil:"networkidle"});
  const panel=page.locator("#library");
  const input=panel.getByLabel("Library snapshot or issue edition");
  const saved=panel.getByLabel("Saved library snapshot (optional)");
  const submit=panel.getByRole("button",{name:"Check library file"});
  const file=buffer=>({buffer,name:"fictional.json",mimeType:"application/json"});
  const writes=[];
  const capture=req=>{if(req.method()==="POST")writes.push(req.method())};
  page.on("request",capture);
  const editionData=await edition.body();
  await page.context().setOffline(true);
  try{
    await input.setInputFiles(file(data));
    await submit.press("Enter");
    await panel.getByText(/Internally consistent/).waitFor();
    await saved.setInputFiles(file(data));
    assert.equal(await panel.getByText(/Internally consistent/).count(),0);
    await submit.press("Enter");
    await panel.getByText("Matches the saved snapshot").waitFor();
    await input.setInputFiles(file(editionData));
    await submit.press("Enter");
    await panel.getByText("Edition matches the saved snapshot").waitFor();
    await panel.getByText(/Freshness unknown/).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    const partial=JSON.parse(data);
    partial.histories.pop();
    await input.setInputFiles(file(Buffer.from(JSON.stringify(partial))));
    await submit.press("Enter");
    await panel.getByRole("alert").filter({hasText:/Incomplete directory/}).waitFor();
    await panel.getByRole("button",{name:"Clear files"}).press("Enter");
    assert.equal(await input.inputValue(),"");
    assert.equal(await saved.inputValue(),"");
    // Independently construct a one-release fixture. Only public data enters Chrome.
    const {publicKey,privateKey}=generateKeyPairSync("ed25519");
    const ed25519=Buffer.from(publicKey.export({format:"jwk"}).x,"base64url").toString("hex");
    const {entries,registry,count}=JSON.parse(data).directory;
    const manifest={format:"humanland-checkpoint-v1",registry,fictional:true,sequence:1,previous:null,count,entries};
    const signature=sign(null,Buffer.from(canonicalJson(manifest)),privateKey).toString("hex");
    const json=value=>file(Buffer.from(JSON.stringify(value)));
    await panel.getByText("Check a signed release (optional)").press("Enter");
    await input.setInputFiles(file(data));
    await panel.getByLabel("Public key").setInputFiles(json({ed25519}));
    const release=panel.getByLabel("Release chain");
    await release.setInputFiles(json([{manifest,signature}]));
    await panel.getByLabel("Separately saved chain (optional)").setInputFiles(json([{manifest,signature}]));
    await submit.press("Enter");
    await panel.getByText("Matches saved checkpoint").waitFor();
    await release.setInputFiles(json([{manifest,signature:"0".repeat(128)}]));
    await submit.press("Enter");
    await panel.getByRole("alert").filter({hasText:/Signed check failed/}).waitFor();
    assert.deepEqual(writes,[]);
  }finally{
    page.off("request",capture);
    await page.context().setOffline(false);
  }
}
