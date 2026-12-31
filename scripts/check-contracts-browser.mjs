import assert from "node:assert/strict";

// Use a real workshop publication in the isolated walkthrough. No staff API
// or draft seeds. The same steps can run with virtual passkeys in a local lab.
export async function checkContracts({origin,id,guest,asMember,passkeys=false}){
  const open=async(page,route)=>page.goto(origin+route,{waitUntil:"networkidle"});
  const fits=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Contract page overflowed");
  const send=async(page,name)=>{
    const [reply]=await Promise.all([
      page.waitForResponse(r=>r.url()===origin+"/api/demo/projects"&&r.request().method()==="POST"),
      (async()=>{
        await page.getByRole("button",{name,exact:true}).click();
        if(passkeys)await page.getByRole("button",{name:"Confirm decision with passkey"}).click();
      })()
    ]);
    assert.equal(reply.status(),200,name+" was refused");
  };
  const workspace=async index=>{
    const page=await asMember(index);
    await open(page,"/contracts?w="+encodeURIComponent(id));
    return page;
  };
  const history="/contracts?record="+encodeURIComponent(id);
  const title="Fictional service trial "+id;
  await open(guest,"/contracts");
  await fits(guest);
  const example=guest.getByRole("region",{name:/Protecting services if gambling income falls/});
  assert.equal(await example.locator('a[href^="/circles"]').count(),5);
  assert.equal(await example.getByRole("link",{name:/Investigate the evidence/}).getAttribute("href"),"/challenges/gambling");
  await example.getByRole("link",{name:/Explore the proposal/}).click();
  await guest.getByText(/Compare versions 1 and 2/).click();
  await guest.getByText("Before",{exact:true}).first().waitFor();
  await fits(guest);
  await guest.getByRole("link",{name:/Disclose funding/}).click();
  await guest.getByText(/Illustrative proposal · Version 1/).waitFor();

  let author=await workspace(0);
  await author.getByText("Draft a social contract",{exact:true}).click();
  await author.locator('select[name="topic"]').selectOption("question-gambling-revenue");
  const inputs=author.locator("form input[name],form textarea[name]");
  assert.equal(await inputs.count(),16);
  for(const input of await inputs.all()){
    const key=await input.getAttribute("name");
    await input.fill(key==="reviewOn"?"2099-07-01":key==="title"?title:"Fictional draft "+key);
  }
  await fits(author);
  await send(author,"Submit for workshop review");
  await author.getByRole("heading",{name:title,exact:true}).waitFor();
  assert.ok(await author.getByRole("button",{name:"Publish proposal"}).isDisabled());
  await open(guest,history);
  assert.ok(!(await guest.content()).includes(title));
  await open(guest,"/contracts?w="+encodeURIComponent(id));
  assert.ok(!(await guest.content()).includes(title));
  const reviewer=await workspace(1);
  await reviewer.getByText("Draft a social contract",{exact:true}).waitFor();
  await reviewer.getByRole("link",{name:"Review · "+title,exact:true}).click();
  await reviewer.getByRole("heading",{name:title,exact:true}).waitFor();
  assert.equal(await reviewer.getByRole("button",{name:"Publish proposal"}).count(),0);
  await reviewer.getByText("Request a change",{exact:true}).click();
  await reviewer.locator('select[name="field"]').selectOption("evidence");
  await reviewer.locator('select[name="reason"]').selectOption("missing");
  await send(reviewer,"Send change request");
  await reviewer.getByText(/Your response · Change requested/).waitFor();

  author=await workspace(0);
  await author.getByText("Prepare a revised proposal",{exact:true}).click();
  await author.locator('textarea[name="evidence"]').fill("Revised trial evidence includes the affected groups.");
  await author.locator('textarea[name="change"]').fill("Include the missing groups.");
  await send(author,"Submit for workshop review");
  await author.getByRole("heading",{name:"Requests from the previous revision"}).waitFor();
  await author.getByText(/Compare with the previous revision/).click();
  await author.getByText("Before",{exact:true}).first().waitFor();
  const peer=await workspace(1);
  await peer.getByRole("link",{name:"Review · "+title,exact:true}).click();
  await peer.getByText("Request a change",{exact:true}).click();
  await peer.locator('select[name="field"]').selectOption("trial");
  await peer.locator('select[name="reason"]').selectOption("dissent");
  await send(peer,"Send change request");
  await peer.getByText(/Your response · Change requested/).waitFor();
  author=await workspace(0);
  await author.locator("li").filter({hasText:"Preserve a disagreement"}).waitFor();
  await author.getByLabel(/I can publish these exact terms/).check();
  const reviewed=await author.locator("dl dd").allTextContents();
  assert.equal(reviewed.length,16);
  if(passkeys){
    const account=await author.locator(".account-chip").innerText();
    const publish=author.getByRole("button",{name:"Publish proposal",exact:true});
    const dialog=author.getByRole("dialog",{name:/Confirm publishing your own proposal/});
    const cancelled=async()=>{
      await author.getByText("Confirmation did not finish. No proposal change was sent.",{exact:true}).waitFor();
      await open(guest,history);
      await guest.getByText("No public proposal is available for this finding.",{exact:true}).waitFor();
      assert.ok(!(await guest.content()).includes(title));
    };
    await publish.click();
    await dialog.getByRole("button",{name:"Cancel"}).click();
    await cancelled();

    // Simulate the browser reporting a dismissed OS prompt once. Restore
    // the actual WebAuthn method before the subsequent successful attempt.
    await publish.click();
    await dialog.waitFor();
    await author.evaluate(()=>{
      const credentials=navigator.credentials;
      Object.defineProperty(credentials,"get",{configurable:true,value:async()=>{
        delete credentials.get;
        throw new DOMException("Cancelled","NotAllowedError");
      }});
    });
    await dialog.getByRole("button",{name:"Confirm decision with passkey"}).click();
    await cancelled();
    await open(author,history);
    assert.equal(await author.locator(".account-chip").innerText(),account);
    author=await workspace(0);
    await author.locator("li").filter({hasText:"Preserve a disagreement"}).waitFor();
    assert.deepEqual(await author.locator("dl dd").allTextContents(),reviewed);
    await author.getByLabel(/I can publish these exact terms/).check();
  }
  await send(author,"Publish proposal");
  await author.getByRole("link",{name:/Read public edition 1/}).waitFor();
  await open(guest,history);
  await guest.getByRole("heading",{level:1,name:title,exact:true}).waitFor();
  await guest.getByText("Revised trial evidence includes the affected groups.",{exact:true}).waitFor();
  assert.equal(await guest.locator('article[id^="edition-"]').count(),1);
  assert.deepEqual(await guest.locator("#edition-1 dl dd").allTextContents(),reviewed);
  assert.equal(await guest.locator(".account-chip").count(),0);
  const html=await guest.content();
  assert.ok(!html.includes("Fictional draft evidence")&&!html.includes("Include an affected group")&&!html.includes("Preserve a disagreement"));
  await fits(guest);
  if(passkeys){
    const account=await author.locator(".account-chip").innerText();
    await open(author,history);
    assert.equal(await author.locator(".account-chip").innerText(),account);
    await author.getByRole("heading",{level:1,name:title,exact:true}).waitFor();
  }
  console.log("Living Social Contracts passed private review, revision and publication checks.");
}
