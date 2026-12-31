# HumanLand · Demo and technical reference

[Start here](../README.md#quick-start) · [Contribute](../CONTRIBUTING.md) · [Pilot criteria](PILOT.md) · [Review status](REVIEW-STATUS.md)

Run commands from the repository root on `work/passkey-lab`. Use fictional data on localhost only.

| I want to… | Where to start |
| --- | --- |
| Investigate an issue | [Explore](#v3-07--explore-and-participate) · [Review a correction](#v3-02--review-a-correction) · [Verify a file](#check-a-saved-issue-edition-locally) |
| Try a workshop | [Discuss a simulation](#discuss-a-simulation) · [Walkthrough](#local-demo-walkthrough) · [Follow up](#correct-a-finding-or-report-progress) · [Verify a record](#check-a-public-record) |
| Understand the software | [Architecture](#architecture) · [Experiments](#quick-start) · [Boundaries](#current-boundaries) |
| Examine the research | [Admission](#proof-of-humanity-and-anti-sybil-strategy) · [Sentinel](#sentinel-in-house-security-intelligence) · [Post-quantum lab](#post-quantum-security-and-cryptographic-agility) · [Midnight](#midnight-private-participation-research) |
| Fix a local setup | [Startup](#start-the-local-demonstration) · [Sidebar errors](#if-sidebar-pages-need-a-local-update) · [Docker](#alternative-run-the-fictional-demo-with-docker) · [Tests](#tests) |

## V3-07 · Explore and participate

Stop an older local demo with Control + C. In HumanLand on `work/passkey-lab`, run `git pull --ff-only && npm ci && npm run demo`. Keep your existing `.data` folder. The launcher updates the database and generated client.

Open [Explore](http://localhost:3000/). Try **Housing** and **Challenge an assumption**, then open the card to see the claim and competing causes. Switch to **What we’ve learned** for the edition comparison, **Needs your perspective** for the next question or **Help build a solution** for the proposed experiment. Try **Energy** to see a circle for a topic without an issue yet.

- Guests can search source notes and choose topics, fictional regions and newest-first order. **Reset view** clears the current view. The [complete library](http://localhost:3000/challenges) always starts unfiltered.
- Active demo members can **Save preferences** for future visits. **Clear saved filters** removes the saved topic, region and order choices. Profile fields, sharing choices, subscriptions and private circle saves stay separate. No geographic lookup or browser location permission is used.
- **Bookmark** saves one specific edition for later. Return to Explore to resume or compare a newer edition. Moving or removing the bookmark is explicit. An assigned correction appears under **My correction reviews** without showing the draft.
- The region labels describe fictional settings for this exercise. They make no claim about conditions near the reader. The operator can read settings in the local database.

See the [V3 review notes](REVIEW-STATUS.md#v3-07--discovery-and-participation) for the selection rules, tests and limits.

## V3 · World challenges

Open [World challenges](http://localhost:3000/challenges) from Explore in the local demo. Try searching for **locked gate**. The [Water comparison](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison) shows why the count dropped from 81 to 72 homes while the target stayed at 90. Inspect the source, read the dissent, then try the refill exercise. Housing and Governance have their own evidence and next questions. All three cases are fictional.

Guests can browse without signing in. An active demo member can choose **Prepare a workshop** to adapt a specific edition’s question. Creating the private workshop still requires filling out the prompts and submitting the form. No private material flows back into the case.

### V3-02 · Review a correction

Stop the previous demo with Control + C. On `work/passkey-lab`, run `git pull --ff-only && npm ci && npm run demo` from the HumanLand folder. Keep your existing `.data`. The launcher regenerates the client, migrates the local database and checks the Water page.

1. Sign in with an active demo membership. Open [Water review](http://localhost:3000/challenges/HL-WATER-0001/review) or choose **Propose or review a correction** on any case.
2. Try a fictional recount. For example, suppose one route was counted twice. Change the count to 71, explain that 29 homes are outside the measured area, describe the evidence and its limits, and select **Preview correction**. Inspect the JSON. A solo preview needs no other accounts. Closing it discards unsent text.
3. To test the private workflow, enter two different active fictional handles. Confirm the preview and select **Send for review**. Open the same review page as each assigned account. Refresh between decisions. The app sends no messages.
4. The reviewer checks evidence and can approve or request changes. The publisher can pause publication or confirm the exact approved edition. Any revision needs fresh approval. Holds survive revisions.
5. After **Publish local edition**, compare the result to its predecessor. Explore, search, the issue page, the workshop starter and the edition download use the released record. Only the local demo changes.

All three roles can be exercised by one tester with separate demo accounts. This tests account permissions and the review process. It proves neither independent judgment nor unique humanity. Keep private content out of the form. Plain-text checks cannot identify every disclosure. See the [policy and limitations](REVIEW-STATUS.md#v3-02--local-correction-review).

### Check a saved issue edition locally

A town issues a correction and a month later the original count reappears. A reader who saved the corrected copy can detect the missing edition even if the shortened history still agrees with its own checksum.

1. Open [World challenges](http://localhost:3000/challenges) and choose **Download snapshot (JSON)**. The file contains all three fictional issues, their twelve bundled editions and any published local corrections. Search filters do not affect it. Keep the file separately. The short filename suffix helps distinguish copies.
2. To exercise a change, follow [the correction walkthrough](#v3-02--review-a-correction). Download the library again after publication. You can also download the individual edition under **Local archive** on its issue page.
3. Open [Verify a record → Check World challenges](http://localhost:3000/verify#library). Choose the new snapshot first and the earlier saved snapshot second. After the page loads you can disconnect. **Check library file** compares them in the browser. Reverse the order to see the missing-edition warning. A separate form still checks workshop findings.
4. To check one locally published edition, choose its file first and a snapshot **that already contains it** second. An earlier snapshot cannot confirm a later correction. Bundled editions can be checked against the checkout alone.

#### With the original host offline

From a trusted checkout of this version on Node 24, point the following commands at your downloads. These examples assume you renamed the files. Keep the original compact JSON bytes. Each file has a 4 MiB limit. No running server, installed npm dependencies or database is needed.

```sh
npm run issues:check -- current.json
npm run issues:check -- current.json earlier.json
npm run issues:check -- HL-WATER-0001-v7.json current.json
```

The CLI returns zero for a consistent file or compatible comparison, one for a failed check and two for usage errors. Read the result before relying on a match.

| Result | What it means |
| --- | --- |
| Internally consistent | The directory and issue chains match this checkout's bundled baseline and local correction rules. Without an independent reference, local corrections could have been removed or replaced. |
| Matches the saved snapshot | All registered histories match that copy. Selecting the same file twice only tests the comparison. |
| Earlier history preserved | Each saved history is a prefix of the new one. Review the listed additions separately. |
| Newer release known | The candidate omits one or more editions in the saved copy. Preserve both and check which was downloaded first. |
| Conflicting or incomparable copies | A shared edition differs, or different issues advanced in different copies. Do not overwrite either or automatically pick the longer one. |
| Unreadable or incomplete | Retry with intact original downloads. A malformed reference never falls back to a weaker check. |

**How it works.** The [export](../app/challenges/archive/route.ts) uses a single read of published issue rows and projects each edition onto its existing public field list. The `humanland-directory-v1` file contains sorted histories and a directory for the fixed fictional registry. Its SHA-256 checksum covers the canonical directory, including the count, IDs, publication status, version numbers and latest edition digests. Each edition commits to its predecessor. The [reader](../lib/issues/directory.ts) rebuilds every record from the bundled baseline or allowed correction fields before comparing histories. A document with a replaced target, missing dissent, extra field or conflicting predecessor fails even if its checksum was recalculated.

**Limits.** These are unsigned, on-demand snapshots. They have no global publication sequence, independent witness, proof of freshness or Midnight transaction. They cannot establish truth, approval, human identity or discover a case omitted before registration. Keep personal data out of public text. Full snapshots carry no withdrawal notices. The browser and CLI trust the reader software you use.

The original development tool remains available for the twelve bundled examples.

```sh
npm run issues:preview -- HL-WATER-0001 6
npm run issues:preview -- HL-WATER-0001 6 --check < ~/Downloads/HL-WATER-0001-v6.json
```

### Recover the public library offline

**Just want to read?** On [World challenges](http://localhost:3000/challenges), choose **Save offline reader (HTML)**. Open the saved file in a browser. It contains all three fictional cases, their earlier editions, source notes, limits and dissent. It makes no network requests and needs no script, account or app. The HTML is a reading aid. To verify or rebuild it, keep the JSON snapshot as well.

**Rehearse losing the original host.** Use the development branch and Node 24. These commands need no npm dependencies, database, credentials or running server. Work in a private scratch directory for the data. Keep it outside Git. Use only the fictional download, never a database dump. From the project root, substitute the path to your saved JSON and use new output folder names.

```sh
trial=$(mktemp -d)
npm run issues:preserve -- /path/to/snapshot.json "$trial/archive"
mv "$trial/archive/reference.json" "$trial/saved.json"
npm run issues:recover -- "$trial/saved.json" "$trial/reader" "$trial/archive/mirror-b"
npm run issues:check -- "$trial/reader/library.json" /path/to/snapshot.json
```

The first command checks the complete snapshot, writes two separate sets of issue histories and reads both back. Keep the reference under separate custody. For a clean test, take **only** the saved reference and mirror B to another trusted checkout at the same revision. Run the recovery command there. The last comparison is optional and uses the original only after recovery. Open `reader/index.html` to inspect the result. In Water, compare edition 5 with the correction in edition 6. The target remains 90 even though the count fell from 81 to 72.

**Test a failure.** Supply one or two mirror directories. In disposable copies, remove a different case from each. Recovery can choose an intact history for each case across the two mirrors. It checks every edition back to the bundled release. A missing, invalid, older, conflicting or newer history cannot replace the exact saved version. If any permitted history lacks a match, the tool stops before creating the output. If writing fails, discard that incomplete output and retry in a new folder. Record the reported bytes per copy, elapsed time and any mismatches. Input files must be ordinary compact JSON files up to 4 MiB each.

**Rehearse withholding.** Add the following flag to either command for each issue that must stay out. The example applies a new hold during recovery.

```sh
npm run issues:recover -- "$trial/saved.json" "$trial/limited" "$trial/archive/mirror-a" "$trial/archive/mirror-b" --withhold=HL-WATER-0001
```

A hold covers the whole case because later editions repeat earlier text. Preservation checks the input but omits that history from both new mirrors. Recovery skips held files. The new reference retains only the affected ID and withheld status for that case. Carry this new reference forward. A limited reader omits the complete `library.json` so it cannot be mistaken for the full registry.

**Trust limits.** These are local folders. A host failure can destroy both. The reference is unsigned and must come from a trusted source separate from the mirrors. Someone replacing both it and the copies could rewrite local corrections. Seek current withdrawal instructions separately before any recovery. This exercise cannot recall old downloads, update the running app, establish freshness or prove independent approval. It restores only public issue records. Private drafts, votes, account access, project data and reviewer identities are outside this format.

## HumanLand v2 · Volunteer introductions

Stop your old local demo with Control + C. From HumanLand on `work/passkey-lab`, run `git pull --ff-only && npm ci && npm run demo`. The launcher regenerates Prisma, applies the migration and removes expired collaboration records. Keep your `.data` folder.

- **Try it immediately.** Open [Projects](http://localhost:3000/projects) and choose **Try a volunteer introduction**. Practice accepting, declining quietly or reporting a fictional request. This exercise stores nothing.
- **With two fictional workshop accounts**, open the same approved project from **From your workshops**. Each participant chooses **Volunteer to help**, then **Allow introductions**. Check **Inbox** for requests or replies. Notices omit handles and message previews.
- **The first request has no text.** Either person can end a conversation. A recipient can decline quietly or report and block before joining. Each conversation allows ten alternating notes of up to 280 characters and expires seven days after the request. Publishing a new version resets introductions.
- **Reporting stays local.** The operator can inspect the fictional queue with `npm run projects:reports` while the demo is running. See [review and deletion rules](HumanLand-Implementation-Plan-v2.md#v2-07--optional-collaboration) before testing.

Use fictional text only. A database operator can read stored content. Passkeys establish account control. Several accounts may share a single operator.

## Discuss a simulation

Use the running local app and an active fictional membership. The single-file offline exercises work independently and cannot submit to a workshop.

1. Open [Seven Days](http://localhost:3000/projects/seven-days). Choose the meeting, set it as the comparison, then choose the clerk fallback. Look for two provisional dates.
2. Choose **Discuss this comparison**. Select an existing workshop with an available turn, or adapt the edition 3 question and fill in the three prompts to create one. If you want another member to take part, invite them before contributing.
3. In **Test an idea**, review the comparison. Change the delay or leave it alone. Choose **Preview for my draft** and read the exact text. Escape closes the experiment without changing your draft.
4. Choose **Append to draft**. The controls keep your own text, source, label and reply target. Add your interpretation above or below the complete block. For example, should a provisional date count if nobody has agreed to act? Choose a label and submit separately.
5. Once responses open, another participant can choose **Rerun Seven Days**, change the delay and preview the new result. Choose the original contribution under **Respond to** before submitting. Compare the two assumptions before proposing a finding.

You can also open either exercise directly during an unused workshop turn. A completed turn allows inspection of a visible comparison without a second submission. Keep the generated block unchanged if you want the rerun control. Editing a figure leaves ordinary author text. A replay reproduces the model’s calculation and cannot verify anyone’s interpretation or an actual repair.

## Seven Days

Open [Seven Days](http://localhost:3000/projects/seven-days) from Projects or Governance edition 3. You can also [build an offline copy](SIMULATIONS.md#try-it-without-a-server). No sign-in is required.

1. Start with eight complete updates. Select **Hold a joint meeting** and choose **Compare against this plan**.
2. Give the clerk a fallback. Both plans reach ten. Look at the footbridge and crossing to see which review dates are provisional.
3. Set the delay to three days. Expand **Check the filing days** to see why the clerk can help the footbridge but cannot fill in missing details for the crossing.
4. Download the trial proposal. Ask what residents could do if the offices never agree. Reset to try another rule.

## The Last Bus

Open [The Last Bus](http://localhost:3000/projects/last-bus) through Projects, the Housing card on Explore, or the [Housing trial](http://localhost:3000/challenges/HL-HOUSING-0001?edition=3). This fictional exercise works without an account.

**Try a comparison.**

1. Leave the bus at 00:05 with no handover. Select **Bypass Mill Row**. Which six homes lost their stop even though the plan meets the target?
2. Choose **Compare against this plan**. Try **Open the footbridge** and set departure to 00:15. Both plans reach 34 homes. The second regains Mill Row and loses Heights.
3. Allow ten minutes for handover. This changes both plans. The worker reaches the stop at 00:15, catches the later bus and misses the earlier one. Increase handover to fifteen minutes. What does the hospital control? What would require cooperation from the transit agency or town?
4. Download the Markdown proposal to keep a copy of both schedules, the selected assumptions and their effects. Reset restores the original comparison and settings. Reloading clears the choices. No draft, vote, account link or project is created.

**Model.** Housing edition 3 supplies the 12 and 24 reachable listings, the 40 homes, the 30-home target and the half-hour window. The groupings below, route times and policy options are invented for this exercise. Each listing belongs to one group. The worker starts at midnight and finishes handover before leaving. A five-minute walk gets them to the only bus. Boarding at departure counts. The deadline stays at 00:30 inclusive, even if handover runs late.

| Area | Listings | All stops | Bypass Mill Row | Open the footbridge |
| --- | ---: | --- | --- | --- |
| Station Lane | 12 | Walk 12 min | Walk 12 min | Walk 12 min |
| Mill Row | 6 | 10 min | Stop skipped | 10 min |
| Orchard | 6 | 15 min | 15 min | 15 min |
| Northbank | 10 | 27 min | 17 min | 15 min |
| Heights | 6 | 34 min | 24 min | 34 min |

Station Lane time starts when handover ends. Other times start at bus departure and include the final walk. Each choice models one service design. The exercise ignores real addresses, capacity, lease availability and operating costs. Weekend travel, accessibility and effects on existing service need separate review. The [model](../lib/last-bus.ts) and [tests](../tests/last-bus.test.ts) contain all 48 scenarios.

## HumanLand v2 · Institution projects

Stop the previous demo with Control + C. From HumanLand on `work/passkey-lab`, run `git pull --ff-only && npm ci && npm run demo`. Wait for “Projects check passed” and “HumanLand is ready”. The launcher regenerates Prisma and applies the migration. Keep your existing `.data` folder.

1. Open **[Projects](http://localhost:3000/projects)** in the sidebar. Try the water access slider with the arrow keys. A locked gate changed the fictional result from 81 homes to 72. The target stays at 90.
2. In **My workshops**, open an account-backed workshop with a published finding. Choose **Open institution project**. The facilitator proposes a rule change, evidence, safeguards, an experiment, a numeric target and a review date. Use fictional text suitable for public reading.
3. Each participant, including the facilitator, reviews the exact wording. After everyone approves, the facilitator can publish locally. Volunteers can offer help and withdraw. Their handles stay inside the workshop.
4. Report an observation against the approved target or explain a correction. Each edition needs fresh approval. From the public finding, follow the project link to compare all published versions, including missed targets. The finding JSON and its checksum remain separate.

See the [project rules and limitations](HumanLand-Implementation-Plan-v2.md#v2-06--institution-projects). The demo performs no external action.

## HumanLand v2 · Find a useful contribution

Stop the previous demo with Control + C. From HumanLand on `work/passkey-lab`, run `git pull --ff-only && npm ci && npm run demo`. Wait for “Contribution discovery check passed” and “HumanLand is ready”. Keep your existing `.data` folder.

1. Open [Explore](http://localhost:3000/) and choose **Needs evidence**, **Question an assumption** or **Ready for a test**. Each path has two fictional exercises. You can try all six without an account.
2. In the [water exercise](http://localhost:3000/contribute?view=evidence), open **Compare the two arguments**. Does a ten-minute walk on a map still count if the bridge is closed? Compare the arguments side by side or switch to **List view**. To bring a question to the group, open Water commons.
3. With active demo membership, the same paths show relevant shared contributions from your workshops, newest first. Open an original to respond under the existing turn rules. Inside a workshop choose **Explore reasoning map** to compare originals in the same round.
4. In [Sources & objections](http://localhost:3000/contribute?view=feedback), acknowledge another participant’s source or clarifying objection. Select it again to undo. The author sees a simple indication that the item helped. Small groups may infer who responded. The local operator can inspect storage.

Acknowledgements never determine speaking turns, placement, votes or findings. The [V2-05 design and test notes](HumanLand-Implementation-Plan-v2.md#v2-05--find-a-useful-contribution) describe access checks, repeat handling and remaining limitations.

## HumanLand v2 · Private Inbox and Following

1. Sign in with an active fictional membership. Open [Inbox → Subscriptions](http://localhost:3000/inbox?view=manage) and follow Water or another topic with a circle you haven’t joined.
2. Open [Following](http://localhost:3000/inbox?view=following). Existing circles appear here. Only newly created circles generate a topic notice. Join a circle and choose **Follow on Explore** to see other members’ shared questions.
3. On [Explore](http://localhost:3000/#discussions), choose **Save for later** on a published finding to add it to your [Reading list](http://localhost:3000/inbox?view=saved). Choose **Follow finding** separately for corrections and follow-ups. A new demo may have no published findings yet.
4. Return to [Updates](http://localhost:3000/inbox) or refresh to see upcoming turns, invitations and changes. Clearing a reminder leaves the underlying action available in **My workshops**.

Subscriptions and reading state are private to the signed-in membership in the app. The local database operator can still read them. There is no email, push delivery or background activity tracking. [Design, privacy limits and checks](HumanLand-Implementation-Plan-v2.md#v2-04--following-and-inbox).

## HumanLand v2 · Circle stewardship and workshop invitations

- Open [Circles](http://localhost:3000/circles), join a fictional example and select **Follow on Explore**. Other members’ current questions appear on [Explore](http://localhost:3000/) in reverse chronological order. Use **Mute circle** or **Unfollow** to stop. A private save is separate.
- Start a member circle to try **Steward tools**, versioned purposes and rules, volunteer moderators and archiving. Look under another member’s question for **Report or block**. An appeal needs a different eligible account.
- In [My workshops](http://localhost:3000/account-workshops), invite another fictional handle before the first contribution. The recipient must accept in their own session. A separate browser profile makes testing two accounts easier. Inviting shares the workshop title and facilitator handle. Use fictional titles. Wait for acceptances before contributing.

[Scope, privacy and review instructions](HumanLand-Implementation-Plan-v2.md#v2-03--circle-stewardship-and-workshop-invitations). No real enrollment, outside notifications or network transactions are involved.

## HumanLand v2 · Welcome and private home

Open [guided account setup](http://localhost:3000/passkeys?start=1) in the local demo. Use a fictional handle and a passkey. You can skip every profile field. Existing members can sign in and open [My profile](http://localhost:3000/profile) directly.

Choose an avatar, write a short introduction and pick topics. Preview exactly which fields will appear beside your circle questions. All three are private by default. The local operator can read the database. [Explore](http://localhost:3000/) now shows your next turn, private saves and circle suggestions. Membership still contains the invitation, recovery and witness controls. Account access does not establish human uniqueness.

### Seven foundational Circles

On Explore, World challenges and Circles, choose a name in the Seed of Life with a pointer, or use Tab and Enter or Space. Try [Harmony](http://localhost:3000/circles#values=harmony). As a guest you will see Water commons and Community power. Add Compassion to include Care close to home. Each community appears once. Select a name again to remove it, or choose **Clear values** to keep your other filters.

Follow **Explore challenges** to carry the selection across. On World challenges, the same selection filters all 142 prompts, twelve practice investigations and three bundled cases. Text searches and the statistics switch apply within their own sections. Open a question to read its editorial rationale, follow a value back to Circles, examine evidence or prepare a private workshop. Full downloads always contain the entire published archive. The value labels are current editorial guidance and do not amend historical editions or imply consensus.

Explore applies the values to practice questions, suggested communities and cases. A selected topic also narrows cases and suggestions. Your activity, bookmarks, chronological updates, practice tour and private work remain accessible. Values are not saved with Explore preferences. Explicit links use a URL fragment, which can appear in browser history or be shared when copying the link. Selections do not update profiles or subscriptions.

### Health, recovery and accountability

Try [the original crisis question](http://localhost:3000/challenges#question-addiction-and-mental-health). Follow the links to examine continuity of care or treatment access. Direct question links open the full list and focus the requested prompt. Your chosen place stays in this tab. Use published totals or fictional examples only. No personal history, intake or service matching is needed.

Choose [Gambling revenue in B.C.](http://localhost:3000/challenges/gambling) in Guided investigations. The example always uses provincial figures for the year ended March 2025. It stays separate from the place selector. At a 10% decline with half the loss replaced, the gap rounds to CAD 69.74 million. Replacing the whole loss brings the gap to zero. Reset to the starting assumptions, then inspect a competing explanation. No slider setting is stored or imported to a workshop.

Follow **Examine the system** and choose **What if prevention works?**. Take that specific question to a workshop or submit a source for private review using the existing membership flow. Verify the geography and period before interpreting a comparison. See [the source register](CHALLENGE-EVIDENCE.md#gambling-revenue-in-british-columbia).

### Circles

[Read the v2 plan and AgoraNet code review](HumanLand-Implementation-Plan-v2.md). Try [Circles](http://localhost:3000/circles) in the local demo. Explore six example communities under the seven values, start a circle, save privately, share one question and use it to frame a separate private workshop. Anyone with active demo membership can join. Use fictional content only.

## Quick start

Follow the [installation steps](../README.md#quick-start). The post-quantum lab additionally requires Node 24.8+ and an `openssl` command. The optional experiments have their own prerequisites.

| Reproduce a technical experiment | Command |
|---|---|
| Application | `npm run demo` |
| Sentinel, no database or model required | `npm run sentinel:lab -- simulate` |
| Sentinel live local counter observation (second terminal with demo running) | `npm run sentinel:lab -- scan` |
| Isolated Sentinel adversarial trial (fresh temporary PostgreSQL) | `npm run sentinel:trial` |
| Deterministic advisory benchmark (optional local model comparison) | `npm run sentinel:benchmark` |
| Outcome triage and synthetic sensitivity study | `npm run sentinel:patterns` and `npm run sentinel:sweep` |
| Compare a loaded Qwen 35B locally (Ollama, LM Studio or llama.cpp) | `npm run sentinel:qwen` |
| Shared demand and timed operator practice | `npm run sentinel:pressure` |
| Blinded 400-case evaluation and capacity checks | `npm run sentinel:blind` |
| Offline Sentinel forecast, HTML and JSON reports | `npm run sentinel:study` |
| Include a three-prompt comparison with local llama.cpp on port 8085 | `HUMANLAND_LLAMA_PORT=8085 npm run sentinel:study -- --qwen` |
| Short report for llama.cpp on loopback port 8080 | `npm run sentinel:llama` |
| Native cryptographic capabilities and real loopback hybrid TLS | `npm run pq:lab` |
| Post-quantum and symmetric primitive regression suite | `npm run test:pq` |
| Midnight fictional model/consistency suite | `npm ci --prefix midnight-demo && npm test --prefix midnight-demo` |
| Full app tests (isolated fictional test database required) | See [Tests](#tests) below |

## What makes HumanLand different

**A claim earns its place through reasoning and evidence.** Repeating it from more accounts adds no evidentiary weight. HumanLand can support useful discussion while unique-human admission remains an open research problem.

In either workshop, open responses to reveal the **By idea** view. Replies appear with their original idea. Matching wording and contribution types share a card within a phase cycle and reply target. Open **Inspect individual contributions and actions** to see the authors, sources and available actions, or choose **In order** for the full record. Source links and the ways authors interpret them stay visible even when they disagree.

**Explore reasoning map** compares shared statements, direct replies, sources and challenges in either workshop. Open **Demo & research → Explore the reasoning map** for a fictional clean-water exercise with 100 participants and 500 contributions. Try challenging a link or finding the single disputing citation among repeated claims. Run `npm run facilitator:lab` for the measurements. The optional local Qwen comparison uses only scripted pairs. [How the map works, its errors and the local test](REASONING-MAP.md).

Account workshop reviewers get a private reminder when several linked contributions cite the same URL or when an explicitly labeled counterargument or disputing citation has no matching reference. Reviewers decide which claims the evidence supports. Neither repetitions nor poll totals can advance the discussion. See [discussion and decision rules](IDEAS-AND-INFLUENCE.md).

- **First-principles discussion, not a comment feed.** Seven explicit phases: Define the problem → Establish evidence → Trace causes → Challenge assumptions → Propose changes → Evaluate → Publish & revisit. A phase has a defined target, evidence, objections, preserved dissent and a review gate.
- **Scarce and equal participation rights.** Each membership receives one primary turn and a separately scoped response turn per phase cycle; a pass consumes the same allowance. Database uniqueness, transaction locks and idempotent requests enforce that rule. Agreement, popularity and AI scores do not grant additional voting weight. Deliberation proceeds at the pace of structured rounds rather than unlimited comments.
- **No KYC by design.** A pseudonym and a passkey suffice for demo account access. HumanLand asks for no legal name, government ID, mandatory phone or email, facial-recognition database or wallet. Passkeys establish account control. Human uniqueness remains unproven. We are researching independent, privacy-minimized human admission.
- **Defense in depth, not faith in CAPTCHAs.** Scoped participation freshness, stable randomly selected checkpoints, checks for consequential votes, transaction-level turn limits, finite fictional admission and independent traffic budgets.
- **Internal security intelligence.** The Sentinel observes aggregate traffic pressure without reading private conversations. An optional local model can assess short windows of outcomes. Deterministic authorization controls access and vote rights.
- **Verifiable privacy and crypto agility.** A separate Midnight ZK experiment demonstrates private scoped entitlement for a fictional cohort. A separate post-quantum lab tests standardized algorithms and hybrid TLS before introduction to the real application. Neither proves human uniqueness by itself.

## Architecture

```mermaid
flowchart TD
    Browser["Local browser · pseudonymous passkey"] --> App["Next.js / TypeScript · authorization and structured discussion"]
    App --> Checks["Scoped checkpoint policy · optional Turnstile"]
    Checks --> App
    App --> DB["PostgreSQL / Prisma · membership, rounds, turns, polls, reviews"]
    DB --> Sentinel["Sentinel · aggregate budget monitoring · read-only"]
    Sentinel -. advisory only .-> LocalAI["Optional local AI / Ollama, LM Studio or llama.cpp"]
    App --> Record["Consented public record · SHA-256 / offline verifier"]
    subgraph Labs["Independent experiments — not connected to live authorization"]
      Midnight["Midnight Compact · fictional cohort · scoped nullifier"]
      PQ["Native PQ crypto · hybrid TLS · signature and AEAD tests"]
    end
    Record -. future reviewed receipt binding .-> PQ
    App -. future reviewed membership binding .-> Midnight
```

The main application runs locally in Next.js 15, React 19 and TypeScript on PostgreSQL with Prisma. SimpleWebAuthn handles passkey registration and authentication in the isolated account lab. The original Alice/Ben/Casey selector is intentionally a separate fictional fixture, not an authentication mechanism.

## Proof of humanity and anti-Sybil strategy

HumanLand distinguishes **account control, bounded admission, one-use authorization, fresh participation and unique-human verification**. These assertions must not share a single verified-human badge.

| Layer | Demonstrated implementation | What is not established |
|---|---|---|
| Passkeys + recovery | Local WebAuthn account access and replaceable credential; same membership persists through recovery | Unique human, physical presence or production recovery |
| Sealed admission | Finite, single-use numbered invitation slots; account creation and slot consumption happen atomically in bounded mode | Honest issuers, non-transferability or one person per slot |
| Scoped turn/vote | Database-level uniqueness, frozen poll electorate and replay-safe transactions | One account = one person or secret ballots |
| Mandatory workshop checks | First contribution per session, periodic follow-ups across workshops and extra checks for high request rates | Frequency and accessibility need field evaluation |
| Workshop votes | Every voter confirms with a passkey for each poll | A confirmation does not demonstrate independent judgement |
| [Witnessed admission](WITNESSED-ADMISSION.md) | Two assigned accounts must each report the sealed attendance count before any codes can be released | Independent operators, honest counts or distinct human participants |
| [Fresh passkey confirmation](PASSKEY-PRESENCE.md) | Session-bound WebAuthn checks for selected turns and all workshop polls. Approval is consumed with the action. | A software credential can also pass. Physical presence and individual uniqueness remain unverified. |
| Optional Cloudflare Turnstile | Server-side validation adapter with binding to hostname, action, nonce and timestamp; timeout, no silent puzzle fallback | Live provider not tested with real keys; traffic challenges cannot establish unique human identity |
| Unique-human admission | [No-KYC admission research](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/ADMISSION-RESEARCH.md): independent witnessed sessions, evaluated issuers and private scope credentials | No real independent personhood issuer or verified unique-human cohort yet |

**Can one operator get two turns?** Yes. In the [no-KYC comparison](ADMISSION-TRIAL.md), two valid codes and two accounts produced two turns for one fictional operator even when the witness reports and invitation counts matched. A missing witness blocked the entire batch. Try [Demo & research → Compare admission methods](http://localhost:3000/labs/admission) or run `npm run db:generate` followed by `npm --silent run admission:trial`. The trial reproduces 13 paired scenarios and six peer-review cases in temporary PostgreSQL. Controller assignments exist only in the fictional trial. Human uniqueness remains unproven.

The longer-term research track is **scoped human-participation credentials**: independently governed admission, periodic proof of fresh participation, and private one-use authorization for specific rounds or consequential decisions. Synchronized human-attention windows and existing non-KYC personhood mechanisms (including BrightID and Idena) are candidates for independent accessibility and adversarial evaluation, not selected production dependencies.

See [Participation checkpoint design](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PARTICIPATION-CHECKPOINTS.md), [Passkey Lab](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PASSKEY-LAB.md), and [Admission research](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/ADMISSION-RESEARCH.md).

## Sentinel: in-house security intelligence

Sentinel reads fixed-window budgets and five minutes of aggregate outcomes. The app batches counts outside participation transactions. It emits aggregate pressure findings for admission, ordinary workshop activity, review/appeals, checkpoints and shared ingress. It flags near/exhausted limits and broad account activity under global pressure; these are heuristics, not proofs of attack or human identity.

- Server-side rate budgets and origin checks operate even if Sentinel and AI are offline. Ordinary, review and checkpoint traffic have independent budgets, and counters use UTC. Shared ingress, host exhaustion and large multi-account activity remain risks. Per 60-second window, the shared ingress cap is 900; global admission/workshop/review caps are 300 each and checkpoint cap is 120. Per-account caps are 60 for those ordinary scopes and 12 for checkpoints; per-workshop caps are 120 for workshop/review and 60 for checkpoints. These are experimental limits, not capacity benchmarks.
- Sentinel does not inspect discussion text, individual votes, credentials, devices or raw account/workshop identifiers. It has no write authority and no public endpoint. Optional Ollama, LM Studio or llama.cpp analysis sends only allowlisted aggregate data to a loopback runtime with cloud features disabled by the operator. Model calls are explicit, schema-constrained and advisory, with no automatic bans or vote changes.
- **Adversarial testing lab:** the fixed, isolated application-function trial refused all 1,000 uninvited registration starts (300 invitation denials, 700 rate denials), created zero accounts/challenges, limited 40 fixture accounts to 300/320 admission-budget checks, and limited a legitimate workshop surge to 120/150 budget checks. Two concurrent identical valid major-vote requests recorded one vote; a mocked provider outage consumed none. Shared ingress admitted 900/925 budget calls. These are not HTTP load tests, and the identical legitimate/distributed aggregate cannot support bot attribution.
- **Model comparison:** 13 synthetic advisory cases, including 10 actual-model-call cases when a local model is configured. The deterministic baseline passes 13/13; mocked model responses test the harness. Real inference for this separate priority-ordering benchmark remains untested. The benchmark scores disposition, severity ordering, validation and cold-call latency, not bot detection precision. Candidate models are listed in the testing guide. The separate outcome benchmark supports local inference with an already running Qwen 35B model.
- **Outcome triage and safeguards.** The 19 deterministic outcome scenarios passed. Across 900 synthetic inputs, the rules recognized all 100 simulated provider incidents. Identical scripted and ordinary completions received the same assessment. Repeated invalid invitations and broken invitation links also looked alike. These signals help an operator diagnose service problems. No automatic account penalties follow. Three failed local puzzle answers pause just that challenge for ten seconds, with a server retry header and a status message.
- **Local Qwen.** Run `npm run sentinel:qwen` to compare a loaded Qwen 35B through Ollama, LM Studio or llama.cpp with the rules on fictional inputs. For a short llama.cpp report run `npm run sentinel:llama` with `llama-server` running. Use `npm run sentinel:lab -- scan --qwen` for a single opt-in local assessment with the demo running. One host-reported run returned 19 valid answers, matched 12 of 19 decisions and missed both outages. Qwen remains advisory. [Reproduction, thresholds, privacy limits and results](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-PATTERNS.md).

### Sentinel training and evaluation

The [training plan, methods and results](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-TRAINING.md) cover 100,000 fictional minute observations across 100 scenarios and 10,000 simulated profiles. The offline study trains a small logistic regression model to forecast two minutes of sustained service trouble. Qwen is evaluated separately for instruction following. Its weights stay unchanged.

On 15,228 usable test windows the trained forecast caught 1,973 of 2,477 disruptions. Compared with assuming the latest condition would continue, it raised 251 fewer false alarms and missed 102 more disruptions. It missed 189 of 207 positives in slow-connection scenarios. **Keep the predictor offline.** The scanner provides fixed operator guidance for availability, access and deadline issues. No forecast or language model can limit a member or identify a unique human.

**Participant recovery.** When the local server returns a short retry time for a rate-limited contribution or poll vote, the form shows when to try again. The page retains the draft or selected option while open. The participant submits manually. Server permissions, deadlines and fresh-check requirements still apply.

Run `npm run sentinel:study` and open the printed file address. The optional `--qwen` mode compares three prompts on 42 cases using the local llama.cpp adapter. The first host-reported comparison returned 126 valid answers. The original instructions matched 19 of 42 decisions, explicit rules matched 21, and rules with examples matched 30. Examples missed two of seven outages. Explicit rules missed one outage and eight of nine required reviews. The written rules remain authoritative. These scores measure policy agreement on fictional traffic.

The [case-by-case replay](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-TRAINING.md#what-the-mistakes-reveal) found that worked examples recognized just 3 of 10 ambiguous cases. Four of the 14 unanimous answers were wrong. Run `npm run sentinel:replay` offline to reproduce the comparison. In a separate [15-case comparison](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-TRAINING.md#test-interpretation-after-the-arithmetic-is-done), Qwen matched 14 decisions with computed evidence and 8 with raw windows. Median response time fell from 804 to 392 ms. Both prompts missed a warning at exactly eight retries. These are fictional service classifications.

The opt-in local `scan --qwen` now uses computed evidence. It reports the model answer alongside the rule decision and highlights disagreement. The rules still select operator guidance. To repeat the paired comparison use `HUMANLAND_LLAMA_PORT=8085 npm run sentinel:llama -- --brief`.

The [400-case blinded evaluation](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-TRAINING.md#blinded-comparison-on-400-scenarios) has 320 distinct inputs and 80 intentionally indistinguishable pairs. Rules matched 400/400 written expectations. In the [reported local Qwen run](SENTINEL-TRAINING.md#host-result-and-decision), the model matched 383/400 overall and 303/320 distinct inputs. Sixteen of its 17 errors occurred at exactly eight retries or eight expirations. Qwen remains advisory. These scores measure agreement with service policy and cannot establish human uniqueness.

All 20 simulated overloads still showed healthy completions, even when other participants were turned away. The independent budget indicator flagged all 20 and none of the 20 exact-cap controls. The guide shows confirmed refusals before a healthy surge message. To include local Qwen in the comparison, run `HUMANLAND_LLAMA_PORT=8085 npm run sentinel:blind -- --qwen`.

Use `npm run sentinel:review -- ABC123` with the six-character suffix from a saved study directory to compare all wrong answers offline without repeating inference. For a blinded run, use `npm run sentinel:review -- --blind ABC123` to see the evidence behind each disagreement.

**Can we warn before someone loses access?** In [240 fictional episodes](SENTINEL-PRESSURE.md), a broad activity warning caught 96 of 120 later refusals and gave 120 false warnings. Requiring sustained repeat requests caught 48 and gave 48 false warnings. The narrower signal missed too many incidents to replace existing warnings. The watch command shows it as extra context. No account receives a score or a new restriction.

**Try a timed exercise.** Run `npm run sentinel:pressure` for guide-only practice or `HUMANLAND_LLAMA_PORT=8085 npm run sentinel:pressure -- --qwen` for a paired comparison. Open the printed local file and make 16 decisions. Eight of the paired tasks get a local suggestion. This measures the operator’s first check, missed refusals and decision time. Real Qwen assistance and recovery time remain unmeasured until tested.

[Sentinel testing lab, measured outcomes and model selection](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL-TESTING.md) · [Sentinel technical design and usage](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL.md) · [Source: aggregate scanner](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/sentinel.mjs) · [Safety tests](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/tests/sentinel.test.ts)

## Post-quantum security and cryptographic agility

HumanLand is preparing for long-term confidentiality and record integrity threats without inventing cryptographic primitives. The separate `pq-demo/` lab uses Node's native standardized crypto and TLS and is exercised in a dedicated Node 24 GitHub CI job. The existing web application does not depend on this lab.

| Technology | Purpose | Reproducible evidence / boundary |
|---|---|---|
| **ML-KEM-768** — NIST FIPS 203 | Quantum-resistant key establishment | Native encapsulation/decapsulation; matching 32-byte shared secret, modified or wrong-key case does not match. Not a bespoke encryption protocol. |
| **ML-DSA-65** — NIST FIPS 204 | Quantum-resistant digital signing | 3,309-byte signatures in the detached fictional record experiment. Classical Ed25519 **and** ML-DSA signatures on the same canonical statement must both verify with independently supplied keys. Rejects alteration, recomputed legacy digest, stripping, downgrade and wrong keys. |
| **SLH-DSA-SHA2-192s** — NIST FIPS 205 | Hash-based alternative signature family | Standalone native test verifies a 16,224-byte signature and rejects altered messages/signatures and wrong keys. Candidate for reviewed algorithm diversification, not selected for live records. |
| **Hybrid TLS 1.3 / X25519MLKEM768** | Protect transport key agreement | Real authenticated loopback connection negotiates the exact group; a classical-only X25519 client cannot connect. The ephemeral lab cert is classical ECDSA P-256. No deployed PQ transport or PQ certificate chain is claimed. |
| **AES-256-GCM** | Authenticated symmetric encryption | In-memory synthetic payload round trip and rejection of altered key, IV, ciphertext, tag and associated metadata. Uses fresh one-use key, 96-bit IV and 128-bit tag. No database or backup encryption, KMS, or production nonce lifecycle is implemented. |
| **Post-quantum passkeys** | Future credential migration | Research and interoperability gate; existing classical WebAuthn is unchanged. |
| **Midnight cryptographic assumptions** | Private membership and scoped-use proofs | Inventory and review required; use of ZK does not imply quantum resistance. |

**Production migration**: inventory cryptographic dependencies and key lifetimes; stage hybrid TLS on all sensitive hops (browser, CDN/edge, origin, internal links); test actual negotiated groups and fallback; implement independently reviewed storage encryption/key custody, recovery and rotation; adopt interoperable PQ signing and credential standards when ready. If Cloudflare terminates TLS, it can access plaintext at that boundary; its post-quantum settings do not automatically protect every other hop. Sentinel may report crypto-health and downgrade evidence, but cannot select primitives or rotate/revoke keys.

[Full crypto inventory, threat model and migration gates](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/POST-QUANTUM.md) · [PQ lab source](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/pq-demo/run.mjs) · [Regression tests](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/pq-demo/tests/lab.test.mjs)

Standards and primary references: [NIST FIPS 203–205](https://csrc.nist.gov/News/2024/postquantum-cryptography-fips-approved), [NIST IR 8547 PQ transition roadmap](https://csrc.nist.gov/pubs/ir/8547/final), [NIST crypto agility](https://csrc.nist.gov/news/2025/considerations-for-achieving-crypto-agility), [Node crypto](https://nodejs.org/api/crypto.html), [Cloudflare PQ origin TLS](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-to-origin/).

## Midnight private participation research

Midnight is a deliberate part of our privacy and independent-verification research, **not a prerequisite for the local demo and not the source of proof of humanity**.

The Compact contract uses a Merkle tree of fictional membership commitments, a private witness and auth path, domain-separated membership and round-scoped turn hashes, and an on-chain spent-marker set. It checks admission and rejects a repeated marker for the same credential/scope without publishing the secret. Local devnet evidence shows two isolated scoped contracts and three accepted fictional uses; repeat and outsider attempts were rejected. The same credential can use a different canonical scope. A separate offline consistency verifier checks the recorded fictional evidence.

Public Preview testnet wallet synchronization remains unresolved; no public testnet deployment or app-to-ledger binding is confirmed. Before actual admission, review issuer trust, credential binding, recovery, revocation, cross-scope linkability and Midnight's cryptographic assumptions with independent reviewers. Do not put personal information, private discussion content or secrets on-chain.

[Contract and reproduction guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/README.md) · [Compact contract](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/contracts/fictional-turn.compact) · [Recorded scope evidence](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/evidence/devnet-scoped-2026-12-21.json) · [Isolated devnet workflow](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50932614708)

## Evidence, review and open work

**23 December 2026 review.** The isolated suite passed 210 application tests. The [Midnight CI run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51428681851) passed all 32 checks including the rebuilt SDK artifacts, and both npm audits reported zero findings. Checks now run the 50,000-contribution query-plan exercise and audit both lockfiles. See [workshop privacy, upgrades, benchmarks and remaining limits](WORKSHOP-HARDENING.md). These results cover fictional exercises. They cannot establish unique humanity or certify a deployment.

- [Sentinel v2 code checks and Chrome review](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51126291335)
- [Full Sentinel baseline CI](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51112877451) — app, Chrome workflow, fictional sealed cohort, container and restore.
- [Native post-quantum baseline CI](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51118609219) — full app, container, Chrome/restore and dedicated Node 24 PQ baseline passed.
- [Milestone review and local walkthrough](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md)
- [Comprehensive implementation plan](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Implementation-Plan-v1.1.md)
- [Decisions](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DECISIONS.md) and [provenance](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PROVENANCE.md)

**Priorities:** independent validation of Sentinel thresholds, accessibility and local-model performance; validated accessible checks and issuer research; staged hybrid transport and real storage key management; independently governed credential/release verification; Midnight public-testnet proof and application receipt integration; independent privacy, inclusion and security reviews before any pilot.

---

The entry point at [http://localhost:3000](http://localhost:3000) is the Explore directory. It shows the seeded guided workshop and searchable, separately consented public findings. Unpublished account-backed workshops are not listed. Use **My workshops** for authenticated fictional memberships, **Membership** for the passkey and invitation flow, **Verify a record** for the rules and public-record integrity checker, and **Demo & research** for the original three-person selector and Humanity Lab. The original guided workshop is available at [/workshop](http://localhost:3000/workshop); old links to `/?w=...` still redirect there. No data migration or reset is needed.

For a milestone-by-milestone status and review walkthrough, see [Review checkpoint](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md).

## Local demo walkthrough

### Passkey Lab: local account-access experiment

Open http://localhost:3000/passkeys while running the local demo. Create a fictional handle and a passkey, then sign in and out. A signed-in fictional lab account can also create, redeem, or revoke a single-use demo invitation, use one fictional speaking turn per demo membership, and revoke its own demo membership without deleting that record. A fictional account can create a one-use recovery code and replace its passkey while retaining its demo membership record. The experiment is restricted to an explicitly configured `http://localhost` origin and is disabled in production. It authenticates members only in the separate local account-backed workshop; it does not prove humanity or uniqueness, provide production-ready credential recovery, or protect against mass account creation. By default any signed-in lab account can issue fictional invitations; the optional bounded mode below disables that control. Neither mode is real human admission. Do not use it for real users.

#### Bounded fictional admission (optional)

Use a **fresh local fictional database** with no previous passkey-lab invitations or memberships. After migrations, run:

```sh
npm run cohort:lab -- create 3
npm run cohort:lab -- status
npm run cohort:lab -- cancel 2
npm run cohort:lab -- close
```

The first command permanently seals this demo database to three numbered, single-use slots and displays their codes once. Give codes only to imaginary test accounts. The optional cancel and close commands invalidate unused slots; they cannot be replaced. At Passkey Lab, supply a code when registering a passkey; successful registration consumes the slot and creates its demo membership in one transaction. Accounts created before sealing can still sign in and redeem unused slots. Self-issued invitations and unauthorised new registrations are refused by the server, including direct API calls. The organizer still chooses who receives each code, codes can be transferred, and one person could consume multiple slots. This limits the number of memberships, not the number of people; no real proof of humanity is claimed. See [Passkey Lab](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PASSKEY-LAB.md).

#### Two-witness rehearsal

Use `npm run db:generate` followed by `npm run test:isolated` to review the controls without changing your normal demo database. The test creates a temporary local PostgreSQL instance, applies all migrations, runs the application suite and removes the instance. It needs no group, model, external identity service or live passkeys.

For a hands-on rehearsal, [follow the witnessed admission guide](WITNESSED-ADMISSION.md) in a **separate fresh demo**. Two fictional accounts enter their counts before the organizer can release any slots. This mode is optional and leaves existing workshops and ordinary cohorts alone.

### Account-backed workshop experiment

From Passkey Lab, create a fictional passkey and redeem a demo invitation. Open **account-backed workshop experiment** to create a local workshop. The workshop list shows the signed-in participant's turn status and in-app reminders for available turns, reviews, overdue rounds, polls and publication decisions. Refresh to check for changes; no background or push delivery is configured. A facilitator can invite another active fictional lab handle before the first contribution. Only the recipient can accept. Participants sign in with their own demo passkeys, can classify a contribution as evidence, an assumption, hypothesis, counterargument or another author-selected type and describe an attached source’s relationship; labels are not fact-checks. A facilitator can link available contributions from the current round cycle to a proposed finding; reviewers can jump back to those contributions. The links are private, revision history preserves earlier links, and restricted or out-of-cycle references cannot be approved. Links are not evidence validation. The local writing coach suggests source gaps, testable assumptions, counterarguments and exact matches among visible contributions without a model or automatic moderation. Phase-specific review criteria guide facilitators and reviewers. Initial contributions remain private until the facilitator opens responses, then each participant gets a separate response turn. Revocation blocks further access. The group can move through seven phases, raise and address objections, revisit earlier findings, and prepare a public record that requires every participant’s consent. Optional fictional polls fix the electorate and hide interim totals; the operator can see individual votes, so they are not secret ballots. A fictional reporting and appeal workflow requires independent participants and can restrict a contribution in the lab; it is not a real-world safety service. Neither self-issued nor bounded fixture invitations establish human verification, a real pilot, or production admission. No KYC is collected.

**Find a decision that needs your attention.** On **My workshops**, follow a link under **Your next actions** to jump to a poll, report or appeal. A participant whose contribution is restricted can appeal, as can the reporter when a contribution stays visible. This does not use a speaking turn. The author, reporter and first reviewer cannot decide the appeal. In a workshop with only three people, the appeal can therefore stay pending. Reminders update on reload or **Refresh my reminders**.

### Human Participation Assurance V1

**Contribute.** In **My workshops**, choose **Write now**, enter your idea and select **Submit contribution**. Your first contribution in a session requires a passkey. Choose **Back to draft** to keep editing or **Confirm and submit with passkey** to continue. When no check is due, submitting records your contribution immediately. Look for **Fictional contribution recorded**.

**Vote.** Select an answer and choose **Review vote**. Read the question and your choice. Choose **Change answer** to go back without voting. **Approving the passkey prompt casts that exact vote immediately.** Select **Confirm and cast with passkey** only when you are ready. Every account workshop vote needs fresh approval, even after a contribution check.

Further contribution checks follow you across workshops. If a scheduled check offers Cloudflare Turnstile, you can choose a passkey instead. See [participation rules and test limits](PARTICIPATION-CHECKPOINTS.md).

**If you need more time during a speaking round**, select **Need more time to participate?** before the deadline. Any active member with an unused turn can [add 24 hours for the whole group](PASSKEY-PRESENCE.md#extra-time-for-a-speaking-round) once per round. This works without completing a check or sending your draft. An extended round stays open until its new deadline or until all active members have contributed or passed.

**If a voting check is unavailable**, open **Having trouble completing the check?** in an open major poll to request extra time. A recorded request prevents early closure. The facilitator can grant one additional day to everyone before results become visible. An extension keeps existing votes, the original list of eligible members and the check requirement. [See the timing and privacy limits](PASSKEY-PRESENCE.md#extra-time-for-a-major-poll).

### Internal security Sentinel (local experiment)

Run `npm run sentinel:lab -- scan` in a second terminal with the fictional demo running, `watch` for periodic read-only scans, or `simulate` for synthetic patterns without the database. The monitor aggregates current request-budget pressure without reading discussions or exporting account/workshop identifiers. Optional local-model prioritization is advisory only; no cloud model is required. The Sentinel does not identify unique humans, ban accounts or provide live DDoS defense. See [Sentinel design and usage](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL.md).

### Post-quantum readiness lab

Run `npm run pq:lab` and `npm run test:pq` using Node 24.8+ and an available OpenSSL command. The isolated fictional lab exercises native ML-KEM-768, paired Ed25519/ML-DSA-65 record signatures, a real loopback TLS 1.3 X25519MLKEM768 handshake that refuses a classical-only client, standalone SLH-DSA-SHA2-192s signatures and an in-memory AES-256-GCM authentication exercise. It does not change the existing app transport, passkeys, voting or Midnight, nor certify the platform as quantum-resistant. See [Post-quantum readiness and migration](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/POST-QUANTUM.md) for the cryptographic inventory and production gates.

### Independent record verification

Open [the local Verify page](http://localhost:3000/verify) with a downloaded public record JSON file. The checker runs in your browser without uploading the file. Enter an independently saved checksum, if available, to detect replacement of both the record and the included checksum. Alternatively run `node scripts/verify-record.mjs <record.json> [--expected independently-saved-checksum]` without the app. Neither method verifies authorship, factual accuracy, human identity or actual consent. Published findings also have a separate read-only page that exposes only public record fields. Unpublished account-backed workshops are not displayed through the selector route.

### Humanity Lab: fictional admission simulation

See [the no-KYC admission research and evaluation protocol](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/ADMISSION-RESEARCH.md) for the differences between bounded admission, account control, credential uniqueness and real human verification.

From **Demo & research**, open **Humanity Lab**. Choose Alice, start a fictional application, then switch to Ben and Casey to record independent demo approvals. An objection puts an application on hold. The fictional applicant can appeal, and a participant who was not involved in the original reviews can decide the appeal. If no independent participant is available, the appeal stays pending. A participant cannot review their own application or review twice. This prototype accepts only the three fictional demo members and is disabled in production. It is a workflow experiment: it does not verify a person, issue a credential, grant workshop access, implement real-world appeals, protect privacy against users of the local machine, or connect to Midnight. Do not enter real personal information.

### Midnight experiment

Open the **Midnight** evidence page from Demo & research or at http://localhost:3000/midnight to inspect the selected recorded outcomes and scope mapping, run the internal consistency check automatically, and download the same fictional JSON. A separate fictional-cohort Compact contract has local circuit tests and has been exercised on an isolated local Midnight devnet with a proof server, including versioned fictional scope mapping, ledger scope comparison and an offline evidence checker. It has not been deployed to a public testnet and does not verify that participants are human. See [midnight-demo/README.md](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/README.md) for the results, limitations, and steps to repeat the tests.

## Requirements

Use Node.js 24 and npm. The project engine range is `>=22.12.0 <25`. A PostgreSQL server is required. For local development, the included `embedded-postgres` package supplies a PostgreSQL server without Docker on supported platforms. It must run as a non-root user. Alternatively, use a PostgreSQL instance of your choice.

## Start the local demonstration

From the repository root in a terminal, install dependencies once and start the demo:

```sh
npm ci
npm run demo
```

The launcher starts an embedded PostgreSQL database, applies migrations, seeds fictional data, and waits for the local web app. On macOS it opens the default browser at http://localhost:3000 automatically. Otherwise, open that address yourself. Leave the terminal open; Ctrl+C stops both servers and keeps the fictional database. Subsequent launches need only `npm run demo`. The launcher binds to loopback and uses its own local database settings rather than an external `DATABASE_URL`. It does not modify your `.env` file.

### Diagnose a startup problem

Run `npm run doctor` from the repository root. This works even before the first install. It checks the local Node version, locked direct dependencies, bundled database executables and availability of the two loopback ports. Each test listener closes immediately. No database connection is made. A pass means the launcher can try to start, with client and database checks still to come.

| Message | What to do |
| --- | --- |
| Locked direct dependencies | Stop the demo. Run `npm ci` from the checkout containing the current lockfile. |
| Embedded PostgreSQL | Use a regular OS user. Include optional packages with `npm ci --include=optional`. If this platform has no bundle, see [Docker](#alternative-run-the-fictional-demo-with-docker). |
| Web port 3000 or database port 55432 already in use | This is expected while the demo runs. Look for a second terminal. On macOS, `lsof -nP -iTCP:3000 -sTCP:LISTEN` or `lsof -nP -iTCP:55432 -sTCP:LISTEN` identifies the listener. Use Ctrl+C only in the terminal you recognize as your demo. Leave unrelated services alone. |
| All checks pass but an old page still appears | Wait for the launcher's page checks and reload the tab at localhost:3000. See the sidebar steps below if the page still asks for an update. |

### If sidebar pages need a local update

Inbox, Projects, Membership and World challenges can show setup errors even for guests. The running server may still have an old Prisma client after a pull. Refreshing the browser or signing in cannot apply a migration. The launcher warns in Terminal when the schema, migration directory or lockfile changes. It leaves open sessions alone.

1. Save any unsent text, then press Control + C in the Terminal running the demo. Keep the existing `.data` folder.
2. From your HumanLand checkout run `npm ci && npm run demo`. This reinstalls locked dependencies, regenerates Prisma and applies pending local migrations.
3. Wait for **HumanLand is ready**. Retry the original page. A guest can browse [World challenges](http://localhost:3000/challenges) and should see a membership prompt in [Inbox](http://localhost:3000/inbox).

The launcher checks the generated client and opens the signed-out pages, including the challenge directory and Water case. If startup stops, keep the first error and check the checkout and port. For a read-only check of the installed client, run `node scripts/check-demo-client.mjs`. This cannot check the running process or database. If the edition history check fails, preserve the archive for inspection. Reinstalling dependencies cannot repair a damaged edition.

### Alternative: manual local setup

From the repository root in a terminal, run:

```sh
npm ci
test -e .env || cp .env.example .env
npm run db:local
```

Leave that terminal open. In a second terminal in the same environment, run:

```sh
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. Select **Try the guided workshop** (or visit http://localhost:3000/workshop). Select Ben to share an initial contribution. Select Alice to open responses and propose a phase finding. Switch to Casey to raise an objection. Alice can address it. Every finding has a 24-hour challenge period, with an explicitly labeled local-demo control to end it early. Once the period ends and objections are addressed, Ben or Casey can approve the phase. Repeat through seven phases. Alice can then prepare a public preview, and Alice, Ben and Casey must each consent to that exact version before Alice publishes it. The editor keeps unsent drafts in that browser's local storage. Alice can also edit the framing or create a separate workshop. New workshops initially include only their creator. Before the first contribution, the creator can add the other fictional demo participants using the Workshop participants panel. Use My workshops to return to a workshop where the selected participant is a member.

To stop, press Ctrl+C in each terminal. The embedded database stores fictional development data in `.data/postgres`. Keep that directory intact when updating the checkout.

If using your own PostgreSQL server, set `DATABASE_URL` in `.env` and omit `npm run db:local`. The default credentials and port in `.env.example` are exclusively for a local demonstration.

### Alternative: run the fictional demo with Docker

With Docker and Docker Compose installed, start from the repository root:

```sh
docker compose -f compose.demo.yml up --build
```

Open http://localhost:3000. The database and development app run in separate containers; the app port is bound to localhost. This is still the fictional development demo, including the localhost-only account-access experiment, not a production deployment. Never expose it to an untrusted network or enter real personal information. To stop it, press Ctrl+C and run `docker compose -f compose.demo.yml down`. Fictional data remains in a Docker volume. To erase the demo database as well, use `docker compose -f compose.demo.yml down -v`; that permanently removes its data.

## Backup and restore rehearsal

The CI workflow runs a bounded fictional cohort through a separate database, then restores a PostgreSQL custom-format dump into an empty test database and checks all application table contents and admission invariants. This exercises backup/restore on synthetic data only. It does not test encrypted off-site storage, retention, operator access, incident response, or recovery on an independently controlled host.

## Tests

Stop the demo before building. After `npm ci`, use the isolated test runner with the included PostgreSQL binaries.

```sh
npm run db:generate
npm run typecheck
npm run test:isolated
npm run build
```

The isolated runner starts a temporary PostgreSQL cluster, migrates a disposable database and cleans up after the suite. Direct `npm test` and `npm run check` require a dedicated disposable test database and clear its contents. Never point them at a demo, a shared database or real data. The tests check concurrent turns, transaction rollback, authorization, retries, source validation, all seven phases, timed review, reopening, version-specific consent, publication, public-record verification, scoped checkpoint replay/expiry, provider response binding, UTC traffic budgets and the Sentinel aggregate/model boundary. The PQ tests are separate so a runtime without native PQ support cannot silently count classical app tests as PQ tests.

## Correct a finding or report progress

In **My workshops**, finish the seven phase reviews, prepare the public preview, collect consent from each fictional participant and publish. The new finding shows a follow-up date 30 days after publication. Once due, a link appears for members under **Your next actions** on the next load or refresh. There is no scheduled message.

The facilitator can then use **Update the public finding**. Choose **Follow-up** to report what happened and begin another 30-day period, or **Correction** to fix an error while keeping the existing deadline. Explain the change in the public note, check the full text including dissent and prepare a new preview. Keep names, ballots and confidential material out of these public fields. Participants must approve the entire new version again. A replaced preview loses its approvals. A stale editor must refresh.

Reopening a phase puts the earlier findings under review and cancels the pending preview. Complete the affected phase reviews before preparing a revision. Published versions remain readable. The anonymous page and JSON include neither the private reopening reason nor pending previews.

New account workshop exports use `humanland-public-record-v3`. The browser and offline verifier still accept v2 files, including the guided demo. Older findings and existing previews retain their original fields. Their first tracked update starts a review period if none existed. After pulling these changes, restart the local demonstration with `npm run demo` to apply the migration and regenerate the database client.

## Check a public record

After publishing a finding, use **Download public record (JSON)**. The export contains public fields only and includes a SHA-256 checksum. From the project directory, check a downloaded file:

```sh
node scripts/verify-record.mjs /path/to/humanland-public-record.json
```

That command checks whether the file agrees with its included checksum. Anyone able to replace the file can also replace the checksum. To compare against a checksum independently saved by another participant, pass it separately:

```sh
node scripts/verify-record.mjs /path/to/humanland-public-record.json --expected 64-character-lowercase-checksum
```

Keep the checksum somewhere separate from the downloaded file. A successful comparison establishes that the contents match that reference. It does not establish who created the record or whether its claims are true. Reopening a phase marks a previous finding as under review, which changes the current export and its checksum. A newly downloaded export should be compared against a newly witnessed reference.

## Current boundaries

- Public visitors see the workshop question and framing. Only demo members see working contributions.
- Contributions in the initial round appear only to their author until the facilitator opens responses.
- Before the primary round is revealed, an author can revise their contribution and earlier wording is retained. After reveal, the author can append a correction without changing the displayed contribution. Revisions and corrections do not consume a second turn. Each contribution has a combined limit of 20 revisions and corrections.
- A member receives one contribution per round. In the account-backed lab they may pass instead; a pass and a contribution consume the same allowance. A unique database constraint and locked rows enforce the allowance.
- In the account-backed lab, the facilitator can extend an expired round by seven days with a recorded reason. Existing turns remain spent, and participants can see extensions while that round is open. The deadline is shown in the browser’s local time zone, with UTC available in its tooltip. This local recovery control is not a final governance policy.
- The facilitator opens responses and proposes a finding. A different participant approves after a 24-hour challenge period and after open objections are addressed. The facilitator can end the period early in the local demo, and the record marks that it was shortened. Revising the proposed finding starts a new period.
- The facilitator can revise a pending finding, with earlier wording preserved. A facilitator can reopen an approved phase with a reason. Later findings become superseded, the group starts a new round and published findings are marked under review.
- After seven reviews, the facilitator can prepare a separate public preview. In this demonstration all workshop members must explicitly consent to the exact version before it can be published. Preparing a revision resets those decisions. Visitors can download a JSON record including previous public versions. Private contributions are not copied automatically. This is a demonstration consent rule, not a verified real-world identity system.
- New contribution drafts use round-specific tab storage with a 24-hour recovery limit. Choose **Keep this draft in memory only** on shared devices. Failed submissions preserve the draft. Older persistent copies require explicit deletion. [Draft recovery and cleanup](WORKSHOP-HARDENING.md).
- JSON write requests have a 128 KiB body limit. The local passkey and account-workshop write routes also enforce separate admission, ordinary workshop, checkpoint and objection/moderation fixed-window request budgets, including per-account limits and per-workshop limits for active workshop participants. Arbitrary workshop identifiers do not allocate budget rows. The independent review budget keeps ordinary workshop traffic from directly exhausting its allowance. A shared ingress budget counts malformed requests before parsing, and exhaustion of the ingress limit or the host itself can still affect all writes. These limits can be exhausted by an attacker, can be sidestepped with multiple accounts, and are not DDoS protection, bot detection, or proof of humanity.
- There is no real-user ballot, verified human identity, private credential, blockchain connection, notification delivery or automatic moderation. The account-backed lab has an optional fictional poll; it is not a secret ballot.
- A facilitator can add fictional demo participants before the first contribution. This is not an invitation, authentication, or human-admission system.
- The guided selector has no authentication; the separate account-backed lab has localhost-only passkey authentication, not production-ready identity or authorization infrastructure. Never expose the development server to untrusted networks.

## Project records

See [docs/DECISIONS.md](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DECISIONS.md) and [docs/PROVENANCE.md](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PROVENANCE.md). The project is licensed under AGPL-3.0-only. See [LICENSE](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/LICENSE).

### Community value stewardship

The seven foundational Circles are permanent navigation choices. Use **Start a circle** to create a separate community. Check the values that fit its purpose. If none are checked, the topic supplies suggested values. Other has no automatic suggestions. A community with no tags remains discoverable when the value filter is clear. Existing topic follows, joins, blocks, role rules, private saves and workshop links keep their meaning.

Only a joined steward can change a community’s values in **Steward tools**. Publishing a revision requires the current version. Previous explicit choices are retained with the old purpose and rules. A change never grants workshop access. Community tags are visible to active demo members. Do not enter real personal details.

**Upgrade.** Stop the previous local demo and use the normal `npm run demo` launcher from the updated checkout. It regenerates Prisma and deploys the additive migration. Preserve the local data directory. The two new array fields default to an empty list. No reseed or change to passkey or Turnstile settings is needed. If reverting, keep the added columns and stored tags. Before resuming edits on a reverted version, prevent charter revisions until the value-aware client is restored so tag history remains complete.

## Living Social Contracts

Open [Social contracts](http://localhost:3000/contracts) and compare the two illustrative B.C. proposals. Look for the new responsibility in the second version and the objection that remains.

From a published workshop finding, open **Propose or review a social contract**. Write your own proposal and submit it privately. Have a second member request a change. Keep the request open, review the public text, confirm that it excludes private material and publish. The second member can publish an alternative without your approval. As a signed-out reader, open the finding and compare both histories. [Full walkthrough and limits](LIVING-SOCIAL-CONTRACTS.md)
