# Read-only Explore preview

Use Node 24 and a clean checkout. Run `npm ci` and `npm run build:explore`. Open `explore-dist/index.html` directly in a browser. If hosting the preview, the only publish directory is `explore-dist`. Keep the server demo, local settings and databases private.

Explore uses the same guest welcome, question cards, twelve fictional investigations, report exercise and comparison slider as the local application. The short tour uses the work schedule example. Navigation uses URL fragments. Refreshing clears exercise inputs. Public accounts, voting, workshops, live data and the full topic directory are outside this preview.

For the offline browser test, set `HUMANLAND_BROWSER_TEST_CHROMIUM` to a Chromium executable and run `node scripts/test-explore-preview.mjs`. Check phone and desktop widths, the tour and each investigation. The reader requires JavaScript. The source link intentionally leaves the preview when clicked.

Building the file does not publish it or change DNS. Review the output before attaching a domain. For rollback, keep the previous approved build and restore it on the hosting provider.
