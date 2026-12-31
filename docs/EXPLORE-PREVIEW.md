# Public Explore preview

[Open HumanLand](https://humanland.org/) · [Release PR #46](https://github.com/AgoraNetLegacy/HumanLand/pull/46)

## Landing page

[![HumanLand landing page with a mountain village and the invitation to explore](images/welcome.png)](https://humanland.org/)

The public site opens on the mission page. **Explore HumanLand** opens the [member demo](https://humanland.org/#/explore) as River, a fictional member. Try the water workshop, compare evidence and review a practice vote in Progress. **Reset demo** restores River’s starting state. **Exit demo** clears the session and returns to the landing page. **Create an account** explains the registration restriction without collecting data.

The [member demo](../scripts/member-preview/README.md) uses `#/` routes. The [original investigations](https://humanland.org/#all) and existing links to `#home`, `#topics`, `#tour` and `#question/<id>` still work.

In the [local demo](../README.md#quick-start), visit [the landing page](http://localhost:3000/welcome) to test the same layout. Explore opens the full local application at `/`. Account creation opens the local passkey lab at `/passkeys?start=1`. This route requires a local development server with demo mode enabled.

## Public release · 30 December 2026

The GitHub-connected Cloudflare deployment serves the static Explore build at `https://humanland.org/`. The launch included moving DNS to Cloudflare, activating DNSSEC, enforcing HTTPS and connecting the production domain. Development previews require access approval. Only the public reader is open to visitors.

## From pull request to production

Open a pull request to run the [Checks workflow](../.github/workflows/ci.yml). Feature branch pushes alone do not run this workflow. The required `test` check passes only when both the full platform suite and the offline Explore browser checks pass. A push to `main` runs the checks again. Cloudflare builds independently on changes to `main`, so verify the deployment separately.

In the HumanLand Worker's **Settings → Builds → Build watch paths**, include `*` and exclude `*.md` and `docs/images/*`. This skips ordinary documentation-only deployments. A change that also touches application code still builds. Keep data files such as `docs/corpus/REGISTRY.json` in scope. If the reader starts importing Markdown or documentation images, update the filters first. [Cloudflare's watch path rules](https://developers.cloudflare.com/workers/ci-cd/builds/build-watch-paths/) describe exceptions for empty or large pushes.

## Reproduce the build

Use Node 24 and a clean checkout. Run `npm ci` and `npm run build:explore`. Open `explore-dist/index.html` directly in a browser. If hosting the preview, the only publish directory is `explore-dist`. Keep the server demo, local settings and databases private.

The static build reuses the platform sidebar, challenge catalogue, discussion phases, practice investigations and comparison controls. The member demo keeps fictional changes in memory. Reloading clears them. The build has no account service, shared workshops, binding votes or connection to platform data.

For the offline browser test, set `HUMANLAND_BROWSER_TEST_CHROMIUM` to a Chromium executable and run `node scripts/test-explore-preview.mjs` and `node scripts/test-member-demo.mjs --public`. These cover phone and desktop widths, keyboard focus, registration, demo entry and exit, the menu, workshops, reset, the tour and each investigation. The reader requires JavaScript. The source link intentionally leaves the preview when clicked.

## Verify a release and roll back

1. Match the deployment revision to the approved commit on `main`. Confirm the build command is `npm run build:explore` and the publish directory is `explore-dist`. A local build leaves the hosted site and DNS unchanged.
2. In a signed-out browser, check that HTTP redirects to HTTPS and the public domain opens without a login. Check separately that a protected preview requires authentication.
3. Open Explore, try a workshop, reset, exit and check the tour on a phone and desktop. Reload to confirm inputs clear. Check that the source link goes to HumanLand on GitHub.
4. If the release fails, restore the last known good production deployment in Cloudflare. Repeat the public checks and record the restored revision. Keep the local application and database private throughout.
