# ![HumanLand — Seed of Life](docs/images/humanland-wordmark.svg)

**[Explore HumanLand](https://humanland.org/) · [Run the full platform locally](#quick-start) · [Contribute](CONTRIBUTING.md)**

How much notice should workers get before a shift changes? What would that mean for someone arranging childcare or getting to a medical appointment? HumanLand helps people investigate questions like these together, compare evidence and test possible solutions.

HumanLand is a free, open-source platform for human-led problem solving. People can question a claim, compare explanations and keep a record of what changed. Our goal is a **human-only space for participation and decisions**. AI can assist research. People retain authority. **HumanLand makes proposals visible for discussion. Affected communities decide whether and how to adopt them.**

[Why HumanLand](docs/HUMANLAND-WHY.md) · [Draft founding charter](docs/FOUNDING-CHARTER.md) · [Development plan](docs/PUBLIC-PROBLEM-SOLVING.md)

[Run locally](#quick-start) · [Human-only by design](#human-only-by-design) · [Roadmap](docs/HumanLand-Master-Roadmap.md) · [Current work and test evidence](docs/DELIVERY.md) · [Contribute](CONTRIBUTING.md) · [V3/V4 readiness audit](docs/V3-V4-READINESS.md) · [See what works](docs/REVIEW-STATUS.md) · [Pilot plan](docs/PILOT.md)

## Public preview

On 30 December 2026 we opened [HumanLand Explore](https://humanland.org/) to the public. Choose a question or take the quick tour. The 12 practice investigations use fictional examples. You can change assumptions and see how the results change. Refreshing clears your inputs. Registration, posting and voting are closed.

[![HumanLand welcome page with practice questions about work schedules, information sources and food prices](docs/images/welcome.png)](https://humanland.org/)

**Want to go deeper?** The [local demo](#quick-start) includes the full World Challenges directory, dated official statistics, workshops and proposal reviews. Use fictional identities and keep the demo on localhost.

[Preview build and deployment](docs/EXPLORE-PREVIEW.md) · [AGPL-3.0-only](LICENSE)

## Why HumanLand matters

Online discussion can be distorted by automated accounts, coordinated repetition and incentives that reward attention rather than understanding. Generative AI makes it easier to produce convincing content at scale. Meanwhile, communities face difficult problems that require careful reasoning, cooperation and the willingness to revise decisions.

HumanLand explores a different model: protect human participation, organize disagreement into constructive inquiry, investigate underlying causes and preserve an inspectable record of what people learned. A community should be able to change its mind and show its work.

## What sets HumanLand apart

| Design principle | How HumanLand approaches it |
| --- | --- |
| Human-only participation | Ongoing human-presence assurance, not just account registration; no autonomous bot or AI participant seats. |
| Privacy without mandatory KYC | No required government ID or wallet. Human participation is the goal; one person per account is not a prerequisite. |
| First-principles thinking | Define the problem, examine assumptions and root causes before proposing interventions. |
| Structured collective intelligence | Seven-phase workshops, scoped turns, evidence, objections and explicit publication consent rather than unrestricted posting. |
| Evidence over popularity | Repeated claims do not create independent evidence; polls express preferences rather than establish truth. |
| Institutional accountability | Testable proposals, forecasts, observed outcomes, responsible bodies and traceable corrections. |
| Human-controlled AI | Optional research and writing assistance; no AI vote, final appeal or autonomous sanction authority. |
| Open-source transparency | Inspectable rules, reproducible experiments and research into independent operation and verifiable records. |

## Human-only by design

Our goal is to establish that humans are participating, not to establish their legal identity or require every human to hold only one account. Authentication alone cannot prevent an account from being handed to automation.

**What exists today:**

- Passkeys, bounded invitations and scoped participation limits.
- [Human Participation Assurance V1](docs/PARTICIPATION-CHECKPOINTS.md) requires a verified passkey for the first account workshop contribution in a session, further checks across workshops and a fresh passkey confirmation for each workshop vote. Review the question and selected answer before approving. Approval casts that specific vote immediately.
- Poll management, phase approvals, publication, moderation rulings and selected project decisions require fresh passkey confirmation. [Enable Turnstile locally](docs/PARTICIPATION-CHECKPOINTS.md#local-cloudflare-turnstile-trial) to require both checks for these decisions and offer Turnstile for scheduled follow-ups.
- [Sentinel](docs/SENTINEL.md) aggregate traffic monitoring, deterministic controls and optional advisory AI.

[December participation trial](docs/ASSURANCE-TRIAL-2026-12-26.md) · [Independent review brief](docs/INDEPENDENT-ASSURANCE-REVIEW.md)

**What remains open.** Validate the live widget, review remaining actions, rehearse recovery and accessible alternatives with consenting testers, and independently evaluate automated participation and mistaken exclusions. The guided fictional workshop remains separate.

**What we do not claim:** Passkeys establish credential control, simple arithmetic puzzles are readily automated, and Turnstile is a bot-resistance mechanism rather than proof of physical humanity. Neither the current controls nor the proposed architecture establish a guarantee of zero bots. Unique-human issuance research remains paused.

See [participation checkpoints](docs/PARTICIPATION-CHECKPOINTS.md), [checkpoint implementation](lib/participation-checkpoints.ts) and [current readiness](docs/REVIEW-STATUS.md).

## Seven foundational Circles

[Explore by value](http://localhost:3000/circles) with the seven circles of the HumanLand logo. Unity sits in the centre, surrounded by Compassion, Justice, Freedom, Progress, Hope and Harmony. Try [Harmony in World challenges](http://localhost:3000/challenges#values=harmony) to see how shared spaces connect questions about work, energy and community life.

Choose more than one value to include matches for any of them. Topic search still works. Values describe the subject. Selecting one does not join a community, change your profile or cast a vote. [Guide and privacy details](docs/DEMO-GUIDE.md#seven-foundational-circles)

## Start with a question

Open [World challenges](http://localhost:3000/challenges#topics) in the local demo. Browse 18 categories and 142 questions. Use **With official statistics** to find nine issues with [dated public data](docs/CHALLENGE-EVIDENCE.md). Set Canada, British Columbia and New Westminster, then open **Rent on two incomes** to try different paid hours. Try **A doctor this week** or **Records before a vote** to investigate another local question. Each guide shows a gap in the evidence and one task a visitor can take on. Check the observation dates and open the original tables. No personal location or external service is needed to display the snapshot.

Explore [Mental Health & Wellbeing](http://localhost:3000/challenges#question-counselling-waits), [Addiction, Recovery & Society](http://localhost:3000/challenges#question-treatment-access) and [Institutional Conflicts of Interest](http://localhost:3000/challenges#question-regulator-independence). Each issue offers **Examine the system** to compare incentives, counterevidence and the financial effects of prevention.

Try the [B.C. gambling revenue investigation](http://localhost:3000/challenges/gambling). Trace the 2024/25 provincial distribution, change the assumptions and see how much funding would need replacing. Compare the accounts with public health evidence and an alternative explanation. The exercise keeps its inputs on the page. [Sources and method](docs/CHALLENGE-EVIDENCE.md#gambling-revenue-in-british-columbia)

Choose [Explore connections](http://localhost:3000/challenges/connections) to trace a possible cause or effect. Start with housing affordability and select household debt. Compare explanations, prepare a workshop or ask another member to [review the proposed link](docs/CHALLENGE-EVIDENCE.md#review-a-connection).

Open [Who decides?](http://localhost:3000/challenges/dependencies) to examine who can block a decision and what choices would remain. Try giving all three housing options the same decision maker, then [take a question to a workshop or evidence review](docs/CHALLENGE-EVIDENCE.md#examine-a-dependency).

Choose **Contribute evidence** under an issue to save a private source proposal. For an existing figure you can also challenge it or suggest a correction. Send it to another active demo account and follow the result in **Evidence review**. [How member review works](docs/CHALLENGE-EVIDENCE.md#member-review-in-the-local-demo).

Under **Practice investigations**, choose one of twelve fictional investigations, try a comparison and trace a proposed link to another subject. For example, explore how advance notice of shifts might affect access to healthcare. Inspect the trade-offs and [preview the workshop process](docs/SHARED-INVESTIGATIONS.md). A member can edit the starting questions before creating a private workshop.

### Living Social Contracts

[Compare two proposed promises](http://localhost:3000/contracts/example) about protecting services if gambling income falls. These are editorial examples. Open [Social contracts](http://localhost:3000/contracts) to read published proposals or start from a workshop finding. Each workshop member can publish an independent proposal even if others disagree. Compare proposals from the same finding and follow each one’s revisions. Requests for changes stay inside the workshop. Public editions carry no collective endorsement. [Walkthrough and privacy limits](docs/LIVING-SOCIAL-CONTRACTS.md)

### Housing example

Open [the fictional housing example](http://localhost:3000/investigations/metro-vancouver-rent/1) after starting the local demo. Choose **Housing** in World challenges and follow the separate rent calculator link. No account, AI service or personal figures are needed.

At the starting values, rent exceeds the selected benchmark by **$370 per month**. Change rent to **2080** to close the gap. Open **Show the calculation**, then decide what the comparison leaves out. These invented inputs make no claim about actual Metro Vancouver rents. Your edits stay on the page. Downloading a question includes the question and edition only.

[Editorial method](docs/SYSTEMS-RESEARCH.md) · [Sample and future source review](docs/WORLD-CHALLENGES.md) · [Regression checks](docs/GUEST-CHECKS.md)

## Try the case

**What happens when the evidence changes after a public decision?**

The fictional town of Alder Bay wants 90 of its 100 homes within a ten-minute walk of free water. The water board adds two taps. Its map says 81 homes now qualify. The parks department controls the paths.

**Before spending money on a third tap, what would you check?**

<details>
<summary>See what happened when the routes were checked on foot</summary>

A locked gate forced nine detours. Each took longer than ten minutes. The corrected count fell from **81 to 72**. The target stayed at 90, so the shortfall doubled from 9 to 18 homes.

Opening the gate alone still leaves nine homes short. The audit covered one weekday and never tested wheelchair access. Which change should the two departments test together, and whose experience would you ask about first?

[Inspect the six fictional editions](lib/issues/catalogue.ts) or compare the original result with the correction in the demo.

</details>

**Try it locally.** After [setup](#quick-start), [compare Water editions 5 and 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison). Find the missing route evidence and identify a question the correction still leaves open.

**Take a turn.** [Choose solo practice or a group workshop](docs/USABILITY-JOURNEY.md). For independent review, invite a second participant and wait for them to join before anyone submits. Sign in and open [My workshops](http://localhost:3000/account-workshops). Choose a workshop and follow **Your next step**. Select **Write now** on an open turn, then **Submit contribution**. If your session ends, sign in again from the same tab to keep your draft.

**What changed since I endorsed this?** Check **Inbox → Updates** after an author correction. [Compare the wording](docs/INTENT.md#reviewing-an-author-correction) and keep, switch or withdraw your private endorsement. In a passkey workshop, [open your private history](docs/PRIVATE-HISTORY.md) to compare the version you supported with later corrections. Review your shared turns and compare your original prediction with published results. Close the view to clear it.

**Who wrote this?** [Follow writing disclosures through revisions](docs/WRITING-ASSISTANCE.md), inspect retained AI suggestions and decide what belongs in the public finding. All authorship labels are self-reported.

**Build a research note.** Open [Water evidence](http://localhost:3000/challenges/HL-WATER-0001?edition=6#sources) in the local demo. Search the edition, compare two methods and download a draft that retains the correction and disagreement. [Optional Qwen comparisons and objections](docs/RESEARCH-NOTES.md#v4-08--compare-sources-and-test-an-objection) use only bundled fictional editions. AI is off by default. [Discuss this note](docs/RESEARCH-NOTES.md#discuss-a-note-in-a-private-workshop) brings the selection to an open workshop turn for review before you append it to your own draft.

**Evaluate local research suggestions.** [V3 with local Qwen](docs/RESEARCH-NOTES.md#version-3-local-evaluation) is the default when you request assistance. It covered 24 of 30 reference sets and suggested sources for all three questions with missing evidence. Check each source yourself. [V4](docs/RESEARCH-NOTES.md#version-4-evidence-review) remains an optional benchmark after producing usable selections on only four of the same 30 questions.

**What happens after a missed target?** [Review an institutional response](docs/INSTITUTIONAL-RESPONSES.md). Decide whether to retain, revise, repeat or stop, record who follows up and when, then choose whether to reopen discussion.

**What do you expect to happen?** [Make a private forecast](docs/PROJECT-FORECASTS.md) before the first project plan is published. Compare the prediction with the observed result and see why a project can meet its target even when a prediction misses.

**Follow a published correction.** Workshop members who follow a finding can [review the corrected finding and its affected project in the Inbox](docs/CORRECTION-REVIEWS.md) and save a separate private assessment for each.

**What changes when evidence is corrected?** [Try the workshop correction preview](docs/CORRECTION-IMPACT.md). A locked gate changes the number of homes with water access. See which calculations need review and why a conclusion might still stand.

**Are these independent sources?** Open **Examine this claim** and [trace a citation](docs/WORKSHOP-ORIGINS.md) to compare repeated URLs, inspect research notes and test a possible shared origin.

**What does a question mean?** Label a workshop turn as a question or firsthand account. [Read the revision history](docs/INTENT.md) or [try supporting a single fictional count](http://localhost:3000/labs/reasoning#endorsement). Support in the exercise stays on that page. In account workshops, [private endorsements](docs/INTENT.md#private-workshop-endorsements) survive reloads and stay with the exact version you reviewed. You can withdraw them.

**New in V4 · Examine this claim.** [Try the three-step Water investigation](http://localhost:3000/challenges/HL-WATER-0001/examine) in the local demo. Two articles share a map. Question the link, inspect a walking audit and decide which plan needs review. No sign-in or vote. Choices clear on reload.

**Does a correction change the plan?** In the [water exercise](http://localhost:3000/labs/reasoning#correction-trail), select **Follow the correction**. Decide which conclusion still holds when a locked gate changes the route count. [How workshops trace corrections](docs/CORRECTION-IMPACT.md#workshop-review).

**Do twelve references mean twelve confirmations?** [Try the finding exercise](http://localhost:3000/labs/reasoning#finding-check). In workshops, compare repeated wording, reused sources and omitted challenges as you draft or review a finding.

**Can repetition hide dissent?** Open the [reasoning lab](http://localhost:3000/labs/reasoning), select **Check repetition** and find the challenging citation among 26 matching statements. Then select **Trace amplification** and **Try one shared survey** to see how three links could point back to one observation. See the [Integrity V1 audit and limits](docs/INTEGRITY-V1.md).

**Try it in a workshop.** In the [reasoning lab](http://localhost:3000/labs/reasoning), choose **Challenges** and the third statement. Open **Examine this claim** and select **Read challenging citation**. Can you find the one reader who disputes how 25 others use the same report? You can also [build three offline examples](docs/REASONING-MAP.md#try-it-offline) with `npm run claims:offline -- HumanLand-Examine.html` after installing dependencies.

**Try a different problem.** In [The Last Bus](http://localhost:3000/projects/last-bus), design a night service for hospital workers. Two routes can reach the same number of homes and serve different neighbourhoods. Compare them, test a longer handover and download a fictional trial proposal. [How the model works](docs/DEMO-GUIDE.md#the-last-bus).

**Can a town meet its target while two offices still disagree?** In [Seven Days](http://localhost:3000/projects/seven-days), compare three rules for reporting overdue repairs. [Build both exercises as one offline file or contribute a simulation](docs/SIMULATIONS.md).

**Bring a comparison to a private workshop.** Choose **Discuss this comparison** in either simulation, or use **Test an idea** during your turn. Preview the result, add your reasoning and submit when ready. After the normal reveal, other participants can rerun the same plans and change an assumption in their response. [Walk through a comparison](docs/DEMO-GUIDE.md#discuss-a-simulation).

## Quick start

Use Git, Node.js 24 and npm as a regular user. The demo includes PostgreSQL on supported platforms. No separate database, wallet, AI model, service keys or account required.

```sh
git clone --branch main https://github.com/AgoraNetLegacy/HumanLand.git
cd HumanLand
npm ci
npm run demo
```

Wait for **HumanLand is ready**, then open [Explore](http://localhost:3000/) signed out. Take the quick tour or [compare Water editions 5 and 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison).

Want to participate? [Try the guided workshop](http://localhost:3000/workshop) with fictional roles. Work through seven phases, from defining a problem to publishing a finding with consent. Keep the demo on localhost.

**Already running it?** Save any unsent text. Stop the original terminal with Ctrl+C. In your `main` checkout run `git pull --ff-only && npm ci && npm run demo`. Keep `.data` intact.

**Startup trouble?** Run `npm run doctor` with the demo stopped. It checks Node, dependencies, database binaries and ports 3000 and 55432. See [setup help and Docker](docs/DEMO-GUIDE.md#start-the-local-demonstration).

## Can you spot a missing correction?

Open [World challenges](http://localhost:3000/challenges), choose **Download snapshot (JSON)** and keep the file. After a local correction, compare a new copy with the saved one in [Verify a record](http://localhost:3000/verify#library). Try reversing the files to see a rollback. [The offline walkthrough](docs/DEMO-GUIDE.md#check-a-saved-issue-edition-locally) also works with Node and the server stopped. A match shows continuity with your copy. Freshness and independent approval remain open.

**Take the library offline.** Choose **Save offline reader (HTML)** to read evidence, objections and earlier editions without a connection. Developers can [rebuild the library from a surviving copy](docs/DEMO-GUIDE.md#recover-the-public-library-offline) with Node 24, a separately kept reference and no running app.

## Future roadmap

The [HumanLand Master Roadmap](docs/HumanLand-Master-Roadmap.md) consolidates 64 validation, development, research and deferred items, including the proposed V5 Founding Contributors Program across the original and V2–V4 plans. It preserves paused ideas without treating them as approved implementation or deployment commitments. See the [review checkpoint](docs/REVIEW-STATUS.md) for current readiness.

## First visit and help

In the local demo, open [Help centre](http://localhost:3000/help) to try a private, six-step tour or search 14 short answers linked to the corpus. Only the step and guide index are saved for resuming in this tab. Practice does not post anything. [Progress](http://localhost:3000/progress) counts the latest published findings and project editions, including findings under review. Suggested investigations are separate from those counts.

Search works without AI. To optionally suggest an article with an existing local Qwen llama.cpp server, start the demo with `HUMANLAND_HELP_QWEN=1 HUMANLAND_LLAMA_PORT=8085 npm run demo`. Adjust the port to match your local server. Click **Suggest with local Qwen** after searching. The browser sends only the displayed vocabulary matches. The server supplies public article IDs and titles to loopback and accepts only a matching ID. It never displays model prose, grants permissions or performs workshop actions. If unavailable, keep using ordinary search. Leave this disabled on shared hosts.

## HumanLand Knowledge Corpus

The [knowledge registry](docs/corpus/REGISTRY.md) explains 26 platform mechanisms, their boundaries and technical references. Use the [founder learning guide](docs/corpus/FOUNDER-GUIDE.md) or [machine-readable registry](docs/corpus/REGISTRY.json) for onboarding and knowledge retrieval. This is a documentation baseline, not a new security audit or production certification.

The [current review checkpoint](docs/REVIEW-STATUS.md) records local fixes for all three V3/V4 audit findings. Guided fictional walkthroughs are appropriate; hosted testing and real enrollment remain on hold. Unique-human issuance research is paused. Midnight public testnet deployment and app integration remain unverified.

## Review and contribute

[Check signed releases](docs/SIGNED-RELEASES.md) with a separately obtained public key. The local rehearsal detects rollback against a retained chain and applies signed holds during recovery.

[Build and audit a separate mirror](docs/SIGNED-RELEASES.md#maintain-one-mirror-per-operator) or run `npm run test:checkpoints` for the offline recovery drill.

Build a [standalone recovery reader](docs/OFFLINE-RESTORE.md) with `npm run issues:reader -- NEW_FOLDER`. It includes baseline checksums and omits the catalogue text. Give the operator a separately authenticated checksum for SHA256SUMS.

Our next test is for an independent operator to repeat the recovery drill, detect a missing correction and keep a withheld case out of the result. In parallel, we're testing whether readers can explain what changed using a keyboard or a phone.

- **Developers** can trace [the verification path](lib/issues/directory.ts) and propose a failing case with fictional data.
- **Designers and community reviewers** can [walk through Water](CONTRIBUTING.md#review-without-writing-code) and tell us where the explanation breaks down.
- **Potential pilot hosts** can challenge the [recovery, privacy and accessibility criteria](docs/PILOT.md).

[Contributor guide](CONTRIBUTING.md) · [V3 roadmap](docs/HumanLand-Implementation-Plan-v3.md) · [V4 experiment and roadmap](docs/HumanLand-Implementation-Plan-v4.md) · [Draft review](https://github.com/AgoraNetLegacy/HumanLand/pull/1)

## What the software can demonstrate

| Area | What you can inspect today | What remains open |
| --- | --- | --- |
| [Deliberation](docs/IDEAS-AND-INFLUENCE.md) | Private initial turns, grouped claims, linked evidence, objections and consent for an exact publication preview | More accounts repeating a claim add no independent evidence. Polls express preferences. |
| [Participation without KYC](docs/PASSKEY-PRESENCE.md) | Passkeys, bounded invitations, turn limits and fresh checks for every workshop vote | Passkeys demonstrate account control. Unique humanity remains unproven. |
| [Fictional credential trial](docs/CEREMONY-TRIAL.md) | Signed attendance, expiring credentials and a [keyboard appeal walkthrough](docs/CEREMONY-TRIAL.md#try-an-appeal) | The [receipt trial](docs/CEREMONY-TRIAL.md#how-an-observer-checks-a-receipt) detects omitted acknowledged reports. An undelivered objection can still allow a duplicate. No live issuer. |
| [Sentinel](docs/SENTINEL.md) | Aggregate service signals, deterministic controls and optional local model trials | Traffic patterns cannot establish identity. The model has no authority to sanction people. |
| [Midnight](midnight-demo/README.md) | Local devnet experiments limit repeat credential use and [compare signed archive releases with a checkpoint](docs/MIDNIGHT-ARCHIVE.md) | Public testnet deployment and integration with the app remain unverified. |
| [Post-quantum research](docs/POST-QUANTUM.md) | Separate tests for ML-KEM-768, ML-DSA-65, SLH-DSA, hybrid TLS and AES-256-GCM | These experiments do not establish production transport or database protection. |

## Tests

After `npm ci`, stop the demo and run these from the repository root. The isolated suite creates a temporary PostgreSQL database.

```sh
npm run db:generate
npm run typecheck
npm run test:isolated
node scripts/test-upgrade.mjs
npm run build
node scripts/test-production-guard.mjs
```

The upgrade test uses a separate temporary database to check that legacy workshop data survives migration and re-seeding. The production test starts the built app on loopback and checks that fictional identities and workshops stay disabled. Hosted enrollment remains on hold under the [pilot criteria](docs/PILOT.md).

[Demo and technical reference](docs/DEMO-GUIDE.md) · [Architecture](docs/DEMO-GUIDE.md#architecture) · [Research commands](docs/DEMO-GUIDE.md#quick-start) · [Known limits](docs/DEMO-GUIDE.md#current-boundaries)
