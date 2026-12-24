# Your first contribution to HumanLand

A good first contribution can be a question. If you can show where a reader might misunderstand the evidence or where someone might lose a chance to participate, we'd like to hear it.

[Start from scratch](../README.md#quick-start) · [Active source](https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab) · [Full developer guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/CONTRIBUTING.md) · [Pilot criteria](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PILOT.md)

## Already cloned main?

The current application is on `work/passkey-lab`. If you cloned the public repository directly, run these commands inside your checkout. They create a second working folder beside the first. Your current files and local demo database stay in place.

```sh
git fetch origin work/passkey-lab
git worktree add -b try-humanland ../HumanLand-demo FETCH_HEAD
cd ../HumanLand-demo
npm ci
npm run doctor
npm run demo
```

Use a new folder and branch name if either already exists. If you cloned a fork, follow the [upstream instructions](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/CONTRIBUTING.md#make-a-small-change) instead. Stop any previous demo with Ctrl+C before starting the new one. Keep the demo on localhost and use fictional data throughout.

## Pick one question

- **Can a reader spot the correction?** Compare the [fictional Water editions](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/issues/catalogue.ts) on GitHub or try [the comparison](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison) in the running demo. What still needs checking before the town changes its plan?
- **Can a minority objection survive repetition?** Open [the reasoning map](http://localhost:3000/labs/reasoning) in the demo. Try finding the same objection in the visual and list views. Describe the first point where the two experiences differ.
- **What can a saved record establish?** Try the exercise below. Consider what an independent reviewer would need if the original host went offline.

### A first code exercise

From the active checkout with Node.js 24, run the following command. The checker uses the bundled fictional catalogue. You can run this without starting a database.

```sh
npm run --silent issues:preview -- HL-WATER-0001 6 | npm run --silent issues:preview -- HL-WATER-0001 6 --check
```

Expect a match with this checkout. Change the second edition number to `5` and repeat. The mismatch should fail. Now inspect [the checker](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/scripts/preview-issues.mjs) and [its tests](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/tests/issue-library.test.ts). Could a reader detect an omitted edition if both the catalogue and its reference came from one host?

Use a separate fictional fixture to test an idea. Preserve the bundled editions and release checksums.

## Share your work

[Open an issue](https://github.com/AgoraNetLegacy/HumanLand/issues/new) with a short description, branch and commit, fictional steps, what you expected and what happened. Include the browser and input method for a usability issue. A short account of where you got stuck is helpful even without a patch.

**This repository is public.** Check screenshots for identifying details. Keep private drafts, votes, invitations, personal paths, credentials and raw logs out of reports. For a suspected vulnerability, use private vulnerability reporting if available. Otherwise request a private contact route without posting technical details.

For code, [work from a fork](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/CONTRIBUTING.md#make-a-small-change). After `npm ci`, stop the demo and run the following checks from the project root.

```sh
npm run db:generate
npm run typecheck
npm run test:isolated
npm run build
```

The isolated suite uses a disposable PostgreSQL database. Direct `npm test` and `npm run check` can clear test data. Never point them at a shared or personal database.

Choose **AgoraNetLegacy/HumanLand → work/passkey-lab** as the pull request base. Include one focused change, how to reproduce it, tests run or skipped and any privacy or accessibility tradeoffs. For larger design changes, start with a small example and discuss it first.

[What works today](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md) · [Research and architecture](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md) · [License](../LICENSE)
