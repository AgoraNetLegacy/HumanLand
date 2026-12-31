import assert from "node:assert/strict";

// Fresh signed-out phone viewport, including the legacy guest flag.
export async function checkGuestBaseline(page, origin) {
  const intro = page.locator('section[aria-labelledby="welcome-title"]');
  const link = name => page.getByRole("link", {name,exact:true});
  const menu = page.getByRole("button",{name:"Menu",exact:true});
  const membership=page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Membership",exact:true});
  const current=await intro.locator('a[href="#topics"]').count();
  if(current){
    assert.equal(await intro.getByRole("link").count(),2);
    assert.equal(await link("Take a quick tour →").getAttribute("href"),"/help?tour=1");
    assert.equal(await menu.getAttribute("aria-expanded"),"false");
    assert.equal(await membership.isVisible(),false);
    await menu.press("Enter");
  }
  assert.ok(await membership.isVisible(),"Mobile navigation must show membership");
  if(current){
    await menu.press("Space");
    assert.equal(await membership.isVisible(),false);
    await intro.getByRole("link",{name:/Choose a question/}).press("Enter");
    await page.waitForURL(origin+"/#topics");
    assert.ok(await page.locator("#topics").evaluate(el=>el.getBoundingClientRect().top<innerHeight));
  }
  assert.equal(await link("Sign in with a passkey").getAttribute("href"), "/passkeys?start=1&mode=signin");
  assert.equal(await link("Create account").getAttribute("href"), "/passkeys?start=1");
  assert.equal(await page.getByRole("link",{name:/Explore world challenges/}).getAttribute("href"), "#challenges");
  assert.deepEqual(await page.locator("#challenges article").evaluateAll(
    cards => cards.map(card => card.dataset.topic).sort()
  ), ["Governance", "Housing", "Water"]);
  assert.equal(await page.locator(".account-chip").count(), 0);
  assert.equal(new URL(page.url()).origin, origin);
  const guide=current?page.locator('[aria-labelledby="guide-title"]'):intro;
  const checks = guide.getByText(/How do participation checks work|What do these checks prove/);
  await checks.press("Enter");
  await guide.getByText(/cannot prove who wrote a post/).waitFor();
  await checks.press("Enter");
  if(current)await page.locator("[data-water-tour] > summary").press("Enter");
  else await intro.getByRole("link",{name:/Try the one-minute case/}).press("Enter");
}
