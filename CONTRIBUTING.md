# Contributing to HumanLand

Start with one question you can answer using fictional material. A walkthrough, a small regression test or a clearer explanation can each be a useful first contribution.

**Review branch** [main](https://github.com/AgoraNetLegacy/HumanLand/tree/main) · [Install](README.md#quick-start) · [Known limits](docs/REVIEW-STATUS.md) · [Development priorities](docs/PILOT.md) · [License](LICENSE)

## Review without writing code

For a review without installing anything, open [the public preview](https://humanland.org/). Take the quick tour using the keyboard. Can you tell which assumptions you changed and what the result means? Report any confusing step with the question title and your browser.

For a closer look at a correction, try the following exercise.

1. Try the [Water case](README.md#try-the-case) here on GitHub. Before opening the answer, write down what you would check. Could you distinguish the town's target from its measurement?
2. In the local demo, [compare Water editions 5 and 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison). Try the comparison with a keyboard and at phone width.
3. Explain in your own words why the shortfall changed. Find an objection and something the audit could not establish. Where did you expect to find them? If you got stuck, that step is useful feedback.

**V4 reader test.** Try [Examine this claim](http://localhost:3000/challenges/HL-WATER-0001/examine) before reading the [review notes](docs/HumanLand-Implementation-Plan-v4.md#review-with-a-fresh-reader). What did opening the question commit you to? How many independent counts did you find in the articles? What changed when you flagged a decision? Describe any point where the interface led you to expect something else.

For a non-sensitive finding, [open an issue](https://github.com/AgoraNetLegacy/HumanLand/issues/new). One observation is enough.

```text
Task and branch / short commit
Environment (browser, input method, OS or Node version if relevant)
Steps using fictional data
Expected result
Observed result and why it matters
```

**Public repository.** Exclude names, handles, personal paths, credentials, invitations, raw logs, databases, private drafts, ballots and sensitive security details. Check screenshots for browser tabs and account information. For a suspected vulnerability, follow the [private reporting instructions](SECURITY.md).

## Make a small change

Fork the repository on GitHub. The following commands fetch the correct base even if your fork contains only the default branch. Replace YOUR-USERNAME with the owner of your fork.

```sh
git clone https://github.com/YOUR-USERNAME/HumanLand.git
cd HumanLand
git remote add upstream https://github.com/AgoraNetLegacy/HumanLand.git
git fetch upstream main
git switch --no-track -c review-water upstream/main
npm ci
npm run doctor
npm run demo
```

Use Node.js 24 as a regular user. No environment file is needed. Run one demo at a time. The launcher repeats the setup checks, regenerates Prisma, migrates the local database and checks the guest pages. The standalone doctor checks installation and ports only. It cannot verify the running schema. Stop the demo with Ctrl+C before updating, reinstalling or building. Keep `.data` intact. See [setup help](docs/DEMO-GUIDE.md#start-the-local-demonstration).

### Find the right files

| If you want to… | Start here | Check your work |
| --- | --- | --- |
| Improve the guest experience | [Explore](app/page.tsx) → [Water exercise](app/components/water-tour.tsx) → [issue page](app/challenges/%5Bid%5D/page.tsx) | Follow the keyboard exercise above and inspect the [browser walkthrough](scripts/test-passkey-browser.mjs). |
| Help verify corrections | [Edition records](lib/issues/edition.ts) → [archive](lib/issues/archive.ts) → [directory checker](lib/issues/directory.ts) | Read the [edition tests](tests/issue-library.test.ts) and [review tests](tests/issue-review.test.ts). Try the [snapshot comparison](docs/DEMO-GUIDE.md#check-a-saved-issue-edition-locally) and review [the conflict tests](tests/issue-directory.test.ts). |
| Improve local setup | [Preflight checks](scripts/demo-setup.mjs) → [launcher](scripts/start-demo.mjs) | Use [setup tests](tests/demo-setup.test.ts). Check that a second launcher leaves the first demo running. |
| Review a design decision | [Current plan](docs/HumanLand-Implementation-Plan-v3.md) → [proposed evidence experiment](docs/HumanLand-Implementation-Plan-v4.md#a-first-experiment) | Show a case where a citation could be mistaken for endorsement or where a correction might reach the wrong audience. |

**A small exercise without a database.** From the repository root on Node 24, pipe the bundled fictional Water record to the local checker. The command should report a match with this checkout. Change the second `6` to `5` and it should fail. This illustrates why a reader still needs an independent reference.

```sh
npm run --silent issues:preview -- HL-WATER-0001 6 | npm run --silent issues:preview -- HL-WATER-0001 6 --check
```

Keep the bundled catalogue and release checksums fixed. Use separate fixtures for changes. Preserve private turns, votes, scoped permissions, dissent and exact publication consent. No KYC, identity ranking or automatic AI enforcement. Keep work local with synthetic data. Discuss changes to scope, schema, admission or dependencies before investing in a large patch.

To add a fictional experiment, follow the [simulation guide](docs/SIMULATIONS.md). You can test the same plan comparisons offline and in the app.

## Verify and submit

1. Run the [isolated suite and build](README.md#tests) for code changes. The suite uses a fresh temporary database. Direct `npm test` and `npm run check` can clear test data. Use the isolated command for local development.
2. Check `git status --short`, stage only intended files and review `git diff --cached` and `git diff --cached --check`. For documentation, check rendered links and commands. For UI work, include a keyboard and narrow-screen walkthrough.
3. Commit on your topic branch and push to your fork. Open a pull request with **base AgoraNetLegacy/HumanLand → main**. Double-check the selected branch before submitting.

In the pull request, describe the problem, what changed, how a reviewer can reproduce it, tests run or skipped, and privacy or accessibility implications. Flag anything unresolved. Please keep one reviewable change per request.
