import assert from "node:assert/strict";

// Start at the original citation. No account, saved choices or write calls.
export async function checkInquiryBrowser(page,origin){
  const water=origin+"/challenges/HL-WATER-0001";
  await page.goto(water+"?edition=5",{waitUntil:"networkidle"});
  await page.getByRole("link",{name:"Examine this claim →"}).press("Enter");
  await page.waitForURL(water+"/examine",{waitUntil:"networkidle"});
  const writes=[];
  const capture=req=>{if(req.method()==="POST")writes.push(req.method())};
  page.on("request",capture);
  try{
    await exerciseInquiry(page);
    await page.getByText("Challenge the Bulletin’s source link").press("Enter");
    await page.getByLabel("The article gives no map date.").press("Space");
    await page.reload({waitUntil:"networkidle"});
    assert.equal(await page.getByRole("radio",{checked:true,includeHidden:true}).count(),0);
    assert.equal(await page.getByText(/Open source dispute/).count(),0);
    assert.deepEqual(writes,[]);
    assert.equal(await page.getByRole("link",{name:/Latest Water edition/}).getAttribute("href"),"/challenges/HL-WATER-0001");
    const other=await page.request.get(origin+"/challenges/HL-HOUSING-0001/examine");
    assert.equal(other.status(),404);
  }finally{
    page.off("request",capture);
  }
}

export async function exerciseInquiry(page){
  const heading=page.locator("#stage");
  const button=name=>page.getByRole("button",{name,exact:true});
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByText(/Asking adds no endorsement/).waitFor();
  await page.getByText("2 articles · 1 known origin").waitFor();
  await fits();
  await page.getByText("Challenge the Bulletin’s source link").press("Enter");
  const objection=page.getByLabel("The article gives no map date.");
  await objection.press("Space");
  await page.getByText(/No second count/).waitFor();
  await button("Restore the suggested link").press("Enter");
  await page.getByText(/Neither adds another observation/).waitFor();
  await objection.press("Space");
  await button("See the walking audit →").press("Enter");
  await page.getByText(/The audit covered one weekday/).first().waitFor();
  await page.waitForFunction(()=>document.activeElement?.id==="stage");
  assert.equal(await heading.textContent(),"What did the map miss?");
  await page.getByText("Original record · Edition 5").press("Enter");
  await page.getByText("81 homes appear within a ten-minute walk.",{exact:true}).waitFor();
  await page.getByText("Original record · Edition 5").press("Enter");
  await fits();
  await button("Follow the correction →").press("Enter");
  // The dispute is visible on both steps. Wait for the new heading's
  // scheduled focus before sending Space to the radio control.
  await page.waitForFunction(()=>document.activeElement?.id==="stage");
  assert.equal(await heading.textContent(),"Which plan needs a second look?");
  await page.getByText(/Open source dispute/).waitFor();
  await page.getByLabel("Both plans",{exact:true}).press("Space");
  await page.getByText("Follow the number that changed.").waitFor();
  await page.getByLabel("The service gap estimate",{exact:true}).press("Space");
  await page.getByText("Review needed · Service gap estimate").waitFor();
  await page.getByText("Outside correction · Access pledge").waitFor();
  await button("Read the board’s review").press("Enter");
  const outcome=page.getByRole("region",{name:"Fictional board review"});
  await outcome.getByText(/90 − 81 = 9 homes/).waitFor();
  await outcome.getByText(/90 − 72 = 18 homes/).waitFor();
  await outcome.getByText(/28 homes remain/).waitFor();
  await outcome.getByText(/Water quality requires/).waitFor();
  await fits();
  await button("Start over").press("Enter");
  await page.waitForFunction(()=>document.activeElement?.id==="stage");
  await page.getByText("2 articles · 1 known origin").waitFor();
  assert.equal(await page.getByText(/Open source dispute/).count(),0);
}
