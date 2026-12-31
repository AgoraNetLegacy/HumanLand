# Read-only Explore preview

[Open HumanLand](https://humanland.org/) · [Release PR #46](https://github.com/AgoraNetLegacy/HumanLand/pull/46)

## Public release · 30 December 2026

The GitHub-connected Cloudflare deployment serves the static Explore build at `https://humanland.org/`. The launch included moving DNS to Cloudflare, activating DNSSEC, enforcing HTTPS and connecting the production domain. Development previews require access approval. Only the public reader is open to visitors.

## Reproduce the build

Use Node 24 and a clean checkout. Run `npm ci` and `npm run build:explore`. Open `explore-dist/index.html` directly in a browser. If hosting the preview, the only publish directory is `explore-dist`. Keep the server demo, local settings and databases private.

Explore uses the same guest welcome, question cards, twelve fictional investigations, report exercise and comparison slider as the local application. The short tour uses the work schedule example. Navigation uses URL fragments. Refreshing clears exercise inputs. Public accounts, voting, workshops, live data and the full topic directory are outside this preview.

For the offline browser test, set `HUMANLAND_BROWSER_TEST_CHROMIUM` to a Chromium executable and run `node scripts/test-explore-preview.mjs`. Check phone and desktop widths, the tour and each investigation. The reader requires JavaScript. The source link intentionally leaves the preview when clicked.

## Verify a release and roll back

1. Match the deployment revision to the approved commit on `main`. Confirm the build command is `npm run build:explore` and the publish directory is `explore-dist`. A local build leaves the hosted site and DNS unchanged.
2. In a signed-out browser, check that HTTP redirects to HTTPS and the public domain opens without a login. Check separately that a protected preview requires authentication.
3. Try the tour and a question on a phone and desktop. Reload to confirm inputs clear. Check that the source link goes to HumanLand on GitHub.
4. If the release fails, restore the last known good production deployment in Cloudflare. Repeat the public checks and record the restored revision. Keep the local application and database private throughout.
