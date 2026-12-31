# HumanLand member demo

The public build includes this demo at [Explore HumanLand](https://humanland.org/#/explore). Exit demo returns to the landing page and discards changes.

For a standalone copy, run `npm run build:member-demo` from the repository root after installing the locked dependencies. Open `member-demo-dist/index.html` directly in a browser. It has its own output directory and does not change the public Explore build.

The demo starts as River. Follow the walking survey from **See the evidence** to **Discuss the finding**, try a contribution and vote, then review **Progress**. Select **Reset demo** to restore the original example.

The sidebar, avatars, illustrated landscape, challenge catalogue, comparison controls and discussion phases come from the platform. Profiles, messages, votes, memberships, workshop participants, results and record comparisons are fictional. Navigation uses URL fragments. All edits stay in React state. There are no network calls, uploads, account credentials, browser storage or database connections. Never enter personal information.

With `HUMANLAND_BROWSER_TEST_CHROMIUM` set to a Chrome or Chromium executable, run `node scripts/test-member-demo.mjs` after building. This checks the menu, widths, contribution and voting flows, reset, storage and offline access. To test the public release, run `npm run build:explore`, then `node scripts/test-explore-preview.mjs` and `node scripts/test-member-demo.mjs --public`.
