import assert from "node:assert/strict";

// Keep the original practice paths usable when Explore features another case.
// Use a fresh, signed-out browser context on the local fixture server.
export async function checkGuestBaseline(page, origin) {
  const intro = page.locator('section[aria-labelledby="welcome-title"]');
  const link = name => intro.getByRole("link", {name});
  assert.equal(await link("Sign in with a passkey").getAttribute("href"), "/passkeys?start=1&mode=signin");
  assert.equal(await link("Create account").getAttribute("href"), "/passkeys?start=1");
  assert.equal(await link(/Try the one-minute case/).getAttribute("href"), "#first-case");
  assert.equal(await link(/Explore world challenges/).getAttribute("href"), "#challenges");
  assert.deepEqual(await page.locator("#challenges article").evaluateAll(
    cards => cards.map(card => card.dataset.topic).sort()
  ), ["Governance", "Housing", "Water"]);
  assert.equal(await page.locator(".account-chip").count(), 0);
  assert.equal(new URL(page.url()).origin, origin);
  const checks = intro.getByText(/How do participation checks work|What do these checks prove/);
  await checks.press("Enter");
  await intro.getByText(/cannot prove who wrote a post/).waitFor();
  await checks.press("Enter");
  await link(/Try the one-minute case/).press("Enter");
}
