# <img src="docs/images/flower-of-life.svg" width="40" height="40" alt=""> HumanLand

**A community should be able to change its mind and show its work.**

HumanLand is a free, open-source platform for communities to build better institutions. People work from first principles to define a public problem, trace its causes and test a change together. The record keeps the evidence, the objections and the reasons for revising a decision.

[Run the demo](#quick-start) · [Find a first contribution](#get-involved) · [Browse the code](https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab) · [Pilot plan](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PILOT.md) · [AGPL-3.0-only](LICENSE)

**Contributors welcome.** The working prototype lives on [`work/passkey-lab`](https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab). The default branch, `main`, has older application code. The current demo runs on localhost with fictional data. Public enrollment is closed.

![HumanLand Explore showing a one-minute water access case with three ways to question a claim and compare the evidence](docs/images/explore.webp)

## What would you check before building another tap?

In fictional Alder Bay, the water board wants 90 of 100 homes within a ten-minute walk of free water. Its map says 81 qualify. Walking the routes reveals a locked park gate. Nine detours take too long.

**The target is still 90. The count falls to 72. The shortfall doubles.** The water board operates the taps, but the parks department controls the gate. What should they test together? Would the answer change for someone using a wheelchair?

You can [read all six editions here on GitHub](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/issues/catalogue.ts). One weekday of observation leaves plenty to challenge.

## Quick start

Use Git, Node.js 24 and npm as a regular user. The demo bundles PostgreSQL on supported platforms. You can explore without an account, API keys, a wallet or an AI model.

```sh
git clone --branch work/passkey-lab https://github.com/AgoraNetLegacy/HumanLand.git
cd HumanLand
npm ci
npm run demo
```

[Already cloned the default branch?](docs/CONTRIBUTING.md#already-cloned-main) You can try the demo in a separate folder and leave your current work intact.

Wait for **HumanLand is ready**, then open [Explore](http://localhost:3000/) signed out. Open **Can 81 homes really reach a tap?** and choose **Walk the routes**. Compare editions 5 and 6, find the audit's limits, then [try a guided workshop](http://localhost:3000/workshop) with fictional participants.

Stop with Ctrl+C. Keep `.data` intact. If startup fails, run `npm run doctor` with the demo stopped or see [setup and Docker instructions](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#start-the-local-demonstration).

## What you can build together

| In the demo | Try this |
| --- | --- |
| [World challenges](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#v3--world-challenges) | Explore Water, Housing and Governance. Compare sources and editions, then start a workshop from the version you read. |
| [Circles and Inbox](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Implementation-Plan-v2.md#v2-04--following-and-inbox) | Join a topic group, raise a question, follow a finding and see when it changes. |
| [Seven-phase workshops](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/discussion-steps.ts) | Define the problem, establish evidence, trace causes, challenge assumptions, propose changes, evaluate them and revisit the finding. |
| [Reasoning map](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REASONING-MAP.md) | Trace supporting and opposing arguments. Ten accounts repeating a report still give you one source. |
| [Institution projects](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#humanland-v2--institution-projects) | Turn a finding into a proposed rule change. Name who can act, set a target and review date, and record a missed target or correction. |

**How we want participation to work.** Give each member time to think before seeing other answers. Keep disagreements visible. Let people withhold consent from a publication preview. Give a well-supported objection a fair hearing even when it attracts very little attention. Polls measure preferences. Evidence can change the conclusion.

## Get involved

The next engineering challenge is **independent verification**. If the original host disappears, can a second community recover the approved history and tell whether a correction went missing?

| Your interests | A useful first contribution |
| --- | --- |
| TypeScript and data integrity | Follow the [edition checker](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/scripts/preview-issues.mjs). Sketch a [test](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/tests/issue-library.test.ts) where a saved directory is missing one approved edition. |
| Accessibility and design | Try the Water case by keyboard or on a phone. Tell us where it becomes difficult to distinguish the target, the observation and the correction. |
| Community organizing and research | Identify a missing perspective in one case. Propose an observation that would help distinguish two explanations. |
| Privacy and abuse prevention | Review the [participation rules](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/IDEAS-AND-INFLUENCE.md). How could several accounts amplify one idea, and what protection would preserve legitimate dissent? |

[Read the contributor guide](docs/CONTRIBUTING.md) · [Open an issue](https://github.com/AgoraNetLegacy/HumanLand/issues/new) · [Review the draft pull request](https://github.com/AgoraNetLegacy/HumanLand/pull/1)

Small fixes and clear reproductions are welcome. Target **`work/passkey-lab`** for patches. Keep personal information, private content, credentials and sensitive security findings out of public issues.

## Under the hood

[Next.js and React](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/app/page.tsx) · [TypeScript](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/phases.ts) · [Prisma and PostgreSQL](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/prisma/schema.prisma) · [Vitest and Playwright](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/package.json) · [Architecture diagram](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#architecture)

Our goal is a human-led space where participants can inspect the rules without submitting government ID. We limit turns per membership and group repeated claims. One person can still control several accounts. Here’s what you can verify today.

| Area | What works and where the evidence ends |
| --- | --- |
| [Participation without KYC](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PASSKEY-PRESENCE.md) | Passkeys confirm account control. Invitations, turn limits and fresh checks for major polls constrain participation. **Unique humanity remains unproven.** |
| [Sentinel](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL.md) | Aggregate service signals and synthetic trials help investigate traffic pressure. Optional local AI analysis is advisory. It cannot ban users or establish identity. |
| [Midnight](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/README.md) | A separate local devnet experiment checks repeat use of a credential within one scope. Public testnet deployment and integration with the app remain unverified. |
| [Post-quantum lab](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/POST-QUANTUM.md) | Isolated tests cover ML-KEM-768, ML-DSA-65, SLH-DSA, hybrid TLS and AES-256-GCM. Production transport, passkeys and storage need separate review. |

## Where we're going

1. **Now** · [Verify corrections and improve usability](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Implementation-Plan-v3.md). Test offline comparisons and make changes understandable with a keyboard and on small screens.
2. **Before a pilot** · [Rehearse recovery and review safeguards](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PILOT.md). Have an independent host restore the approved archive. Test privacy, accessible appeals and what happens during an outage.
3. **Proposed next experiment** · [Trace a correction to the decisions it affects](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Implementation-Plan-v4.md#a-first-experiment). In Alder Bay, revisit the plan that relied on 81 homes while retaining the original target of 90.

[Implementation status](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md) · [Technical reference and research commands](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md) · [Development branch checks](https://github.com/AgoraNetLegacy/HumanLand/actions/workflows/ci.yml?query=branch%3Awork%2Fpasskey-lab)
