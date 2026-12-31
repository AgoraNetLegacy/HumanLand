# HumanLand — review checkpoint

## 30 December 2026 · Public Explore release

[PR #46](https://github.com/AgoraNetLegacy/HumanLand/pull/46) merged into `main` at [0f5d600](https://github.com/AgoraNetLegacy/HumanLand/commit/0f5d6009601d4fe3d7ce95c6414e4fe8cf98b5e3). The [public reader](https://humanland.org/) offers a tour and 12 fictional investigations. See [deployment and rollback](EXPLORE-PREVIEW.md) for the release boundary.

The local workshop tests below do not establish readiness for public accounts or voting. Production authentication, independent security review and human participation testing remain open. Earlier branch names identify historical checkpoints.

## 30 December 2026 · Account workshops and proposals

[PR #42](https://github.com/AgoraNetLegacy/HumanLand/pull/42) merged into `work/passkey-lab` at [562c04e](https://github.com/AgoraNetLegacy/HumanLand/commit/562c04efd999aa0839f4daa076818637474f6703). The [development run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52809201182) and [integration run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52809215048) passed all five jobs each. The candidate passed 511 tests in 77 files, three Water checks and 26 research checks.

The [standard browser walkthrough](../scripts/test-contracts-assurance.mjs) verified cancellation, simulated dismissal, a single approved public edition, all 16 reviewed fields and private feedback. The signed-in author retained the account header on proposal history. The [poll walkthrough](../scripts/test-assurance-browser.mjs) checked immediate vote submission at passkey approval. Both used virtual authenticators.

See [current work](DELIVERY.md) for outstanding device, accessibility, recovery and independent review checks. The earlier sections below describe their respective revisions. The demo remains local.

[26 December participation trial](ASSURANCE-TRIAL-2026-12-26.md) · [Independent review scope](INDEPENDENT-ASSURANCE-REVIEW.md)

HumanLand is a public AGPL-3.0 repository. The [active branch](https://github.com/AgoraNetLegacy/HumanLand/tree/main) contains the static reader and the local application. See the [implementation baseline](HumanLand-Implementation-Plan-v1.1.md) and [contributor guide](../CONTRIBUTING.md). Public code review is welcome. Real enrollment, hosted workshops and public Midnight deployment remain outside this demo.

**Current readiness audit.** The [V3/V4 readiness review](V3-V4-READINESS.md) covers all 18 milestones. Proceed with guided fictional walkthroughs. Keep hosted testing on hold. The [workshop note check](WRITING-ASSISTANCE.md#newly-published-editions) now covers locally published editions. The [measurement preview](CORRECTION-IMPACT.md#after-a-new-library-correction) follows direct corrections in the loaded public history. The [workshop space check](RESEARCH-NOTES.md#workshop-space) measures the note before offering a link and checks the combined draft again at append. All three audit findings have local fixes. Pilot reviews remain open. The [earlier implementation audit](V3-V4-AUDIT.md) records the starting point. Unique-human research remains paused.

**Parallel checks.** Follow the [pilot plan](PILOT.md) for V3-05 and V3-06 recovery and parallel V3-07 usability checks. The signed-out Explore page now includes a keyboard-operated Water case. The demo launcher runs the same setup checks as `npm run doctor` before opening the local database. The [V4 reader test](HumanLand-Implementation-Plan-v4.md#review-with-a-fresh-reader) and [workshop claim reader](REASONING-MAP.md) are ready to try. See [V4 progress](#v4-progress) for the full list of open work.

## Guest investigation · 27 December 2026

The [first five delivery phases](PUBLIC-PROBLEM-SOLVING.md) have a local example. Explore offers [a choice of questions](SHARED-INVESTIGATIONS.md). Housing links to the fictional rent comparison. World challenges keeps the example outside the pinned catalogue and archive. The [source record](WORLD-CHALLENGES.md) identifies the assumptions and review limits. The calculator operates in the browser without Qwen, external datasets or a new database table. No calculator entries are imported into workshops. Closing the page discards the local question unless the reader explicitly downloads it.

[Regression checks and reader protocol](GUEST-CHECKS.md) · [Calculator browser checks](../scripts/check-rent-browser.mjs). Real source approval, independent reproduction, assistive technology review, the five-reader test and a pilot decision are still open. Keep the existing participation and production boundaries.

## MR-005 · Resume platform development with local Qwen V3 · 27 December 2026

Keep manual review as the starting point and [V3](RESEARCH-NOTES.md#version-3-local-evaluation) as the optional research assistant. V3 suggested sources for three unanswered questions. Readers retain control of citations and conclusions. The [V4 comparison](RESEARCH-NOTES.md#version-4-evidence-review) remains available through `--v4`. Research tuning and cloud comparisons are paused. This choice affects research assistance only. Platform V4 features and participation checks remain in place.

## MR-005 · Two-pass local research review · 26 December 2026

[Recorded V3 results](../scripts/research-baseline-v3.json) show stable rankings with lower coverage than V2 and three unsupported recommendations on three controls. [V4](RESEARCH-NOTES.md#version-4-evidence-review) adds source-field checks, a second assessment and a 103-question evaluation. Simulated tests exercise both agreement and refusal to recommend. The browser walkthrough covers source excerpts, rejection and independent selection. The later live results are recorded above. Independent reader review remains open.

## V3-08 · Local source ranking · 26 December 2026

The [second live run](RESEARCH-NOTES.md#second-live-baseline) included extra citations in 28 of 30 selections and missed the Water trial criterion three times. The [version 3 evaluation](RESEARCH-NOTES.md#version-3-local-evaluation) compares individual assessments with keyword matching, checks shuffled request order and tests whether Qwen abstains on missing evidence. Simulated runs verify the workflow. Live performance and independent reader outcomes remain open.

## V3-08 · First live baseline and expanded review · 26 December 2026

The [first live local run](RESEARCH-NOTES.md#first-live-baseline) covered five of six editorial reference sets. The [expanded comparison](RESEARCH-NOTES.md#expanded-comparison) keeps the six original tasks separate and adds 24 contested questions. Local tests used simulated responses for version 2. The browser exercise verifies that readers can reject all suggestions and keep an independently selected source. Live retesting, independent reader comparison and the effect on dissent remain open under MR-005.

## V3-08 · Initial comparison setup · 26 December 2026

[MR-005](RESEARCH-NOTES.md#mr-005-source-selection-comparison) now has separate manual and local Qwen commands. Six fixed tasks cover historical and corrected Water evidence, Housing schedules and Governance objections. Scripted reader inputs and a simulated local HTTP service exercised both commands. The service deliberately omitted the Water access reference and the report flagged it. No live Qwen server was available in the development workspace. Independent reader results, model quality, latency and effects on dissent remain open.

## V3-08 · Local research notes · 25 December 2026

[Review an attributed draft](RESEARCH-NOTES.md) in the evidence section of a published fictional edition. The manual path needs no model. Optional local Qwen selections are limited to the bundled editions, with explicit decisions for every suggested source and review question. No generated prose, private material or public posting enters this path. The model adapter has been exercised with a simulated loopback service. Live Qwen quality, reader comprehension and the effect of suggested selections on minority evidence remain unmeasured.

**Workshop handoff.** [Discuss a reviewed note](RESEARCH-NOTES.md#discuss-a-note-in-a-private-workshop) reconstructs a source selection from published material for a private turn. It requires a fresh confirmation and an explicit append. The result is editable, and the ordinary contribution action remains separate. A visible citation points to the source edition without verifying that a participant retained its original wording.

## V3-07 · First guest contribution · 25 December 2026

Unique-human issuance research is paused. Continue the discussion and evidence work with the existing account and turn limits. A turn belongs to a membership in a round. Several memberships may belong to the same person. Do not interpret membership totals as distinct people or poll results as evidence that a claim is true. Pilot approval and live enrollment remain separate decisions.

On signed-out Explore, open the Water case and draft a question for the board. The exercise keeps the audited count separate from the hypothetical result of restoring routes. Visitors can preview and download a plain-text note with the edition references, dissent and audit limits. No question goes to a workshop automatically. Clear the exercise to discard the current draft. Downloaded files remain on the device.

**Reader check.** Ask a first-time reader why 81 became 72 and why reopening the gate still leaves a gap. Can they propose a check the weekday audit missed and locate the objection in their download? Record where they got stuck without collecting their draft. Automated checks cannot establish comprehension.

## V3-04 · Local archive experiment · 25 December 2026

[Evaluation and limits](MIDNIGHT-ARCHIVE.md). The [first isolated run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51818193875) recorded two successive manifest digests and rejected stale calls before balancing. The second reader caught a conflicting signed release that an older saved reference alone permitted. A current saved reference also detected the conflict. Keep the signed archive and offline recovery primary. Separate custody, independent network verification, key succession and public deployment remain unproven.

## V3-03, V3-05 and V3-06 · 25 December 2026

[Signed release rehearsal](SIGNED-RELEASES.md) adds explicit, ordered directory checkpoints for the fictional registry. Node 24 passed the local extension, rollback, conflict, signature, missing copy and withholding checks. [GitHub checks](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51807870135) passed the Chrome walkthrough at e02070a. Existing unsigned snapshots still work. Release creation is a manual operator step.

**Mirror maintenance drill.** [Build and audit](SIGNED-RELEASES.md#maintain-one-mirror-per-operator) now check a dedicated operator folder and reconstruct its recovery index. A Node 24 run with one extra fictional correction recovered all 13 editions from a surviving 30,582-byte copy. The local audit took 26 ms and recovery took 37 ms, excluding process startup. After the Water hold, six editions remained in 12,293 bytes. The test also repaired complementary gaps, identified an outdated copy and rejected undeclared files. These figures describe a single run on one machine.

**V3-06 standalone reader.** Build the [operator package](OFFLINE-RESTORE.md) with `npm run issues:reader -- NEW_FOLDER`. The operator needs Node 24 and separate verification material. The reader validates baseline editions against bundled pins and rebuilds correction fields from checked predecessors. It carries no case catalogue. Signed recovery writes an unsigned restoration.json checklist alongside the HTML. The Water exercise route is a navigation aid. The archive contains no immutable V2 project snapshots.

Before claiming independent recovery, repeat with a second operator, separately authenticated key and recent checkpoint, current withdrawal instructions and separate storage. Test project references, key rotation, distribution delays and reader comprehension. Keep independent recovery open even after the isolated V3-04 comparison.

## Workshop experiments and review · 24 December 2026

**Decision.** Continue local development with fictional data. Keep the pilot on hold under the [pilot criteria](PILOT.md). This review covers the V3 work after `e734026`, the V4 teaching case, both exercises and the workshop integration. Projects and volunteer introductions remain part of the regression suite.

[Discuss a simulation](DEMO-GUIDE.md#discuss-a-simulation) from Projects or a private workshop. Review an exact result, append it to an existing draft and submit through the ordinary turn. The [replay checks](../tests/trial-replay.test.ts) cover 576 transit and 36 reporting comparisons. Only an unchanged, visible result block can offer a rerun. No new database tables, workshop submission paths or public archive fields were added.

| Area reviewed | What the checks cover | Remaining question |
| --- | --- | --- |
| Setup and discovery | Dependency checks, demo startup, guest navigation, filters, chronological ordering and private bookmarks | Check a real upgrade from an older local installation. Save unsent text and preserve `.data`. |
| World challenges | Three fictional histories, correction approval, preservation of prior editions and dissent, exact downloads and offline recovery after losing a copy | Independent reference custody, withdrawal instructions and operator recovery remain open. |
| Water investigation | Shared source, a correction from 81 to 72, unchanged target of 90 and a request for review | Can an unfamiliar reader distinguish an objection from a verdict? |
| Workshop experiments | Scoped drafts, memory-only editing, duplicate and size limits, reply targets, reveal, manual retries and author edits | Test real devices, screen readers and whether readers understand provisional dates. |
| Account changes | An older tab could act under a different signed-in member. Submission, passing, revision and voting now check the displayed handle against the session. Existing transaction checks still determine authority. | Close other tabs on shared devices. A stale page may still display its earlier content. |
| Access and publication | Membership and one-turn controls, invitation consent, restricted contributions, separate poll checks, public finding projection | Passkeys demonstrate account control. Unique humanity, independent review and real-world moderation remain unproven. |

The [browser walkthrough](../scripts/test-passkey-browser.mjs) includes separate tabs for account changes, a competing ballot and a private contribution. The [simulation checks](../scripts/check-workshop-trials.mjs) verify no writes during preview. The [isolated read test](../scripts/check-workshop-reads.mjs) checks index selection with 50,000 contributions. These tests exercise a local prototype and do not establish public capacity, real identity, accessibility conformance or live Midnight deployment.

**Next review.** Have a fresh reader compare the two 10/10 reporting plans, identify the two provisional dates and challenge one assumption in a response. Then check that they can explain why a model result and a vote cannot establish a fact. Record confusion before adding another model.

## Shared simulations and Seven Days · 24 December 2026

[Seven Days](DEMO-GUIDE.md#seven-days) and The Last Bus use the same [simulation framework](SIMULATIONS.md) and work together in a downloadable offline file. Compare plans under the same delay and inspect each group before exporting. Governance tests cover 36 comparisons, including two plans with ten updates but different levels of agreement. The [offline browser check](../scripts/check-offline-simulations.mjs) runs both exercises with networking disabled.

These are developer-authored examples with fixed assumptions. They do not predict real outcomes or write to the archive. Usability on physical phones and how readers interpret provisional dates still need review.

## Housing · The Last Bus · 24 December 2026

[Try the timetable](DEMO-GUIDE.md#the-last-bus) from Explore, Projects or Housing edition 3. This local extension of V2-06 and V3-07 uses fixed fictional choices. A visitor can compare routes at the same handover delay, find which areas gained or lost service and export a Markdown proposal. No credentials, addresses, private workshops or archive writes are involved. The exercise does not predict real travel times or authorize a service change.

[Scenario tests](../tests/last-bus.test.ts) check all 48 combinations against all 12 reference plans, including a case with equal totals and different households served. The [keyboard walkthrough](../scripts/check-bus-browser.mjs) checks the comparison, Markdown download, reset and reload. Human comprehension and accessibility review remain open.

## V4 · Evidence and accountability · 24 December 2026

**Local Water experiment · parts of V4-01 to V4-04.** [Examine this claim](http://localhost:3000/challenges/HL-WATER-0001/examine) uses editions 4, 5 and 6. Two fictional retellings point to one count, with a reversible source dispute. Follow a locked gate correction to the estimate that uses the old count. The target cites a different edition. An example water board review preserves the original record and objection. No app data is written. The exercise loads only the public teaching fixture.

**Checks.** [Unit tests](../tests/claim-review.test.ts) cover edition pins, 20 retellings, unknown origins, direct predecessor and field matching, missing measurements and the two different shortfalls. The [browser walkthrough](../scripts/check-inquiry-browser.mjs) covers keyboard focus, dispute reversal, review, historical context, reset, reload and wrong-case routing. Local Chromium passed at 320, 390 and 1,240 pixels. Human comprehension and assistive technology review remain open. No endorsements, review assignments, persistent source links or notifications were added.

### V4 progress

These are HumanLand’s [design priorities and acceptance tests](HumanLand-Implementation-Plan-v4.md#work-in-priority-order), including ideas inspired by [Charles Hoskinson’s talk](HumanLand-Implementation-Plan-v4.md#limits-and-decisions). Keep each ID visible when reviewing unfinished work. A fictional example demonstrates a workflow only.

| ID | Available for local review | Still open |
| --- | --- | --- |
| V4-01 · Intent | [Question and firsthand labels](INTENT.md), turn, visible wording history, corrections and citation roles. Separate local practice binds support and withdrawal to an exact Water count. | Fresh-reader comprehension and accessibility. The [private workshop pilot](INTENT.md#private-workshop-endorsements) saves support for an exact version. Public endorsements remain deferred. |
| V4-02 · Examine a claim | Map, List and Compare show visible revisions, opposing citations, replies and prompts. | Test whether fresh readers can find dissent and explain uncertainty, including with assistive technology. |
| V4-03 · Source origins | [Workshop source paths](WORKSHOP-ORIGINS.md) compare visible URLs and retained fictional records, with reversible local proposals and disputes. [Tests](../tests/workshop-origins.test.ts) cover retellings, cycles, edited notes and lost access. | Reader testing, persistent permission-checked disputes and optional AI discovery. Independence remains unknown. |
| V4-04 · Corrections | [Workshop preview](CORRECTION-IMPACT.md) checks explicit dependencies against the next published correction in the loaded history. [Inbox reviews](CORRECTION-REVIEWS.md) persist private assessments of published corrections and directly linked project editions for eligible followers. | Historical review access and broader reader testing. Private project reviews now link to the participant’s own forecast for the affected source. |
| V4-05 · Forecasts | [Private project forecasts](PROJECT-FORECASTS.md) lock the comparison, prediction, rationale and confidence against the initial plan. Participants can see missed and inconclusive outcomes, revisions and their own dispute. | Check that fresh readers understand confidence, the publication cutoff and the difference between a prediction and a target. |
| V4-10 · Institutional response | [Reviewed responses](INSTITUTIONAL-RESPONSES.md) attach a decision, explanation, follow-up role, review date and explicit reopening choice to a published result. Reopening requires separate facilitator confirmation. | Fresh-reader testing. The demo cannot verify institutional authority or real-world follow-through. |
| V4-07 · Authorship | [Optional writing disclosures](WRITING-ASSISTANCE.md) follow individual revisions and corrections. The editor flags changed research notes, can restore omitted dissent and supports an explicit disclosure in the approved public conclusion. | Fresh-reader comprehension and comparison with live local suggestions. Authorship remains self-reported. |
| V4-06 · Contribution history | [Private, opt-in history](PRIVATE-HISTORY.md) for a single workshop shows shared turns, active endorsements, subsequent corrections, appeals and original forecast outcomes with correction reasons. Closing clears the view. | Fresh-reader privacy review. Cross-workshop profiles and public linking remain deferred. No score or extra influence. |
| V4-08 · Research assistance | [Edition search and comparison](RESEARCH-NOTES.md) work manually. Optional Qwen tasks select references and a fixed question with a possible objection. Simulated responses cover task constraints. | Compare live Qwen selections against manual reviews for relevance, missed objections and correction handling. |
| V4-09 · Community credentials | [Synthetic credentials](CEREMONY-TRIAL.md) exercise expiry, recovery, revocation, exclusion and collusion. | Paused by the founder. No live issuer or verified uniqueness. |

**Workshop checks.** [Visibility and grouping tests](../tests/claim-examination.test.ts) and the [keyboard walkthrough](../scripts/check-examination-browser.mjs) cover conflicting citations, restricted material, focus restoration and offline examples. The reader makes no assignments, records no endorsement and sends no notifications. Keep persistence on hold pending reader review.

## V3 · Living library and Living Ledger · 24 December 2026

**V3-01 local reading flow.** The [V3 roadmap](HumanLand-Implementation-Plan-v3.md) builds on the [V2-07 baseline](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51529744251). Explore and World challenges include Water, Housing and Governance. Guests can search source notes, examine methods and limits, compare dated editions and follow a disagreement. An active demo member can prepare a private workshop from one edition. No member contributions, votes, drafts or participation counts populate the examples.

**V3-03 local snapshot and comparison.** [Download the full fictional library and compare copies](DEMO-GUIDE.md#check-a-saved-issue-edition-locally) in the browser or with Node while the application is offline. The directory lists every registered public issue in stable order. The reader checks bundled pins, the full predecessor chain and permitted correction fields. An older reference allows an extension. A newer reference exposes a rollback. No reference can establish that the copy is current without independent recent evidence. See [directory tests](../tests/issue-directory.test.ts), [publication privacy tests](../tests/issue-review.test.ts) and the [offline browser check](../scripts/check-library-browser.mjs).

**V3-05 and V3-06 local recovery.** [Save a standalone reading copy or rehearse recovery](DEMO-GUIDE.md#recover-the-public-library-offline). The CLI can reconstruct a full snapshot from complete matching case histories across two local folders. A withheld case leaves an ID and status in the new reference and no full snapshot. The [recovery tests](../tests/issue-recovery.test.ts) cover lost copies, a later fictional correction, conflicting versions, incomplete histories and repeated withholding. The application has no automatic withdrawal feed.

**Local drill · 24 December 2026.** In a clean copy of the source without installed dependencies, app credentials or database, the Node 24 reader used a saved reference and only mirror B. Each mirror held 27,346 bytes of case histories. The restored twelve editions matched the original JSON byte for byte. The 37,519-byte reading copy matched the application download. With Water held, the reader kept six editions across Housing and Governance and emitted no full snapshot. Chromium with JavaScript and networking disabled opened the result and evidence by keyboard at 320, 390 and 1,240 pixels. This was one controlled environment. Independent custody and reader comprehension still need testing.

**Still open.** Unsigned downloads alone provide no release order. The optional signed chain orders explicit releases under one key. Independent witnessing remains open. Independent storage, authenticated withdrawal notices, restoration by another operator and trusted release keys need separate work. No Midnight transaction is involved.

**Review evidence.** `tests/issue-library.test.ts` covers the correction, title change, private field exclusion, checksums, malformed selectors, demo gate and local file comparison. `scripts/test-passkey-browser.mjs` includes a mobile keyboard walkthrough and a member prefill check. Human comprehension and assistive-technology validation remain open. Existing workshop finding verification stays separate. Passkeys demonstrate account control. Human uniqueness remains unproven. Retain the [existing gates](#hard-gates-before-real-use).

### V3-07 · Discovery and participation

Explore offers topic choices, optional fictional region, search, a chronological view and four ways into the current edition. The default is the library’s fixed order. Selected topics match any chosen topic, then search and region narrow the cases. Newest first uses the edition date with a stable issue ID tie-break. Labels explain each match. No popularity or location signal affects ordering.

**Participation.** A member can deliberately pin one published edition. A later correction offers a comparison without changing that bookmark. Workshop turns and invitations remain on the private home. A review shortcut points to the current issue’s review page for assigned accounts. It omits text, identities, approval state and review identifiers. Publication, supersession, blocking or revocation removes the shortcut on reload. The review page still checks its own permissions.

**Circles.** Topics apply to circles as well as cases. The region filter applies only to cases. Guests get fictional examples. Member suggestions use eligible joined or saved circles plus examples. Dates come only from the viewer’s recent followed questions after moderation and block checks. Then come other joined or saved circles, profile interest matches and remaining examples. Muted circles are excluded. The directory remains available for other member-created groups. No activity is fabricated.

**Private controls.** Search and activity choices remain temporary. Saving filters requires an active local session and an explicit action. Changes are bound to the account and current revision to prevent a stale tab from restoring cleared choices. Filter clearing retains the bookmark, which has its own removal action. Neither action edits the profile, sharing policy or follows. No coordinates, IP-based region, search log or passive reading history are required. The local database operator can see saved settings.

**Checks and limits.** The Explore, Circles and issue-review tests exercise matching, permission changes, conflicting writes, bookmark validation and private projections. Chrome exercises guest filtering and keyboard controls, mobile persistence, guest separation and the assigned review link. Human usability testing and real regional coverage remain open. No real enrollment or external publication is authorized.

### V3-02 · Local correction review

**Policy `fictional-three-accounts-v1`.** A proposer selects two other active demo accounts as evidence reviewer and publisher. A participant may control several accounts. This is a local exercise in permissions. The proposer may withdraw a pending item or revise its content. The reviewer can withhold or rescind approval. A publisher can pause and resume. Revisions reset approval without removing holds. Participants must refresh after decisions. The server rejects stale revisions, expired sessions, revoked memberships and blocked teams. A proposal has one pending slot per issue and author.

**Public boundary.** The preview is generated without persistence. After explicit submission, the private table retains the preview, roles and decisions. Publication stores the approved canonical JSON as one ready-to-download record in the same transaction as the private decision. An issue lock, predecessor check, revision token and unique sequence prevent two competing successors. A retry with the same publication request returns the same version. The download includes the policy, source, target and preserved dissent. It excludes role assignments, decisions and private record identifiers. The public row remains if accounts are removed. Issuing a correction does not authorize importing a private workshop or replacing its publication consent.

**Tests.** `tests/issue-review.test.ts` covers the three roles, edit and revert, independent holds, conflicting successors, retry, malformed data, revocation, blocking and historical downloads. The passkey browser walkthrough adds a Governance correction from three fictional accounts, checks the public page before release, then compares the approved download.

**Open before real use.** Reviewers are author-selected. No independent authority, invitation opt-in, appeals, publisher succession, signed release receipt, retention schedule or post-release withdrawal is implemented for issue corrections. Private submissions remain in the local database until withdrawn or removed with their account. Free text screening is partial. A local operator can inspect the database or replace both a file and its checksum. The directory and recovery tools also verify local corrections against their predecessors. Independent operation and broader governance remain open.

## V2-07 · Optional collaboration · 23 December 2026

[Volunteer introductions](HumanLand-Implementation-Plan-v2.md#v2-07--optional-collaboration) are available for fictional local evaluation. Both members opt in separately on an approved project version. A request carries no free text. A recipient can decline quietly, block or report before accepting. Only the two participants can use the conversation UI. The local operator has database access.

The [isolated collaboration suite](../tests/project-collaboration.test.ts) checks scope, concurrent writes, cooldowns, stale grants, quiet decline, expiry, report minimization, note deletion, inbox disclosure and account revocation. The [Chrome walkthrough](../scripts/test-passkey-browser.mjs) covers the mobile guest exercise, a pair of passkey accounts, acceptance, retry, inbox and anonymous HTML privacy, and ending access. The [local report tool](../scripts/project-reports.mjs) has no web endpoint.

The maximum exchange is ten alternating notes within seven days of the original request. No real admission, external reporting, independent moderation or uniqueness verification is implied. See the plan for deletion timing and unresolved pilot requirements.

## V2-06 · Institution projects · 23 December 2026

[Projects](HumanLand-Implementation-Plan-v2.md#v2-06--institution-projects) connects a published finding to a proposed institutional change, an experiment, observations and explained corrections. The local public history preserves missed targets and links to the original finding and disagreement. Workshop review and opt-in volunteer handles stay private. The guest exercise uses fictional water access data.

The [database tests](../tests/account-workshop-lab.test.ts) cover plan validation, account switching, membership checks, simultaneous writes, fresh consent, source changes, private previews, volunteering, failed outcomes and correction history. The [browser walkthrough](../scripts/test-passkey-browser.mjs) covers the mobile exercise, keyboard control, retry after a simulated refusal, three passkey accounts reviewing a project, the anonymous history and unchanged finding export. The [launcher](../scripts/start-demo.mjs) checks client generation and the Projects route.

These are local records and self-reported observations. Passkeys demonstrate account control. Membership uniqueness, real-world outcomes and institutional authority remain unverified.

## V2-05 · Discovery and comparison · 23 December 2026

[Find a useful contribution](HumanLand-Implementation-Plan-v2.md#v2-05--find-a-useful-contribution) adds six fictional exercises, private workshop discovery, reversible source and objection acknowledgements, and individual comparisons and list view in the reasoning map. Explore links directly to each path. A label suggests a way to contribute and confers no authority.

The [classification checks](../tests/contribution-paths.test.ts) cover source gaps, label handling and Sentinel’s separate acknowledgement counters. The [workshop suite](../tests/account-workshop-lab.test.ts) covers disclosure, correction scope, revocation, repeated writes and ballot isolation. The [Chrome walkthrough](../scripts/test-passkey-browser.mjs) exercises phone layout, keyboard controls, minority evidence, failure and retry, reload and undo. The local demo launcher checks for the generated acknowledgement model and opens the discovery route before readiness.

Passkeys demonstrate account control. Multiple accounts can still have the same operator. No real membership, public release or public chain deployment has been added.

## V2-04 · Private Inbox and Following · 23 December 2026

[Inbox and Following](HumanLand-Implementation-Plan-v2.md#v2-04--following-and-inbox) add private saves, explicit subscriptions, chronological discovery, bundled invitations, turn reminders and versioned finding alerts. Updates are local and refresh on navigation. Active membership is required. No change to proof of account control or human admission.

The [database checks](../tests/stewardship.test.ts) cover account changes, revocation, cleared reminders, inaccessible questions, opt-in discovery and independent correction notices. The [mobile walkthrough](../scripts/test-stewardship-browser.mjs) checks a topic alert, the unread filter and removal of a hidden question. The [passkey walkthrough](../scripts/test-passkey-browser.mjs) follows an approved record through a correction and clears its notice. The demo launcher checks the generated Inbox models and opens the signed-out page before announcing readiness.

## V2-03 · Stewardship and consent · 23 December 2026

[Stewardship and invitations](HumanLand-Implementation-Plan-v2.md#v2-03--circle-stewardship-and-workshop-invitations) are available for fictional review. The old direct-add API is rejected. Account controls, invitation races, archival, independent review, blocked interactions and feed visibility have [database coverage](../tests/stewardship.test.ts). The [mobile walkthrough](../scripts/test-stewardship-browser.mjs) exercises volunteer appointment and keyboard appeal.

A separate passkey account can review an appeal. The system cannot establish that separate people control the accounts. Reviewer availability, abuse resistance and accessibility still need independent evaluation.

## V2-02 · Welcome, profile and private home · 23 December 2026

[Guided setup and profile controls](HumanLand-Implementation-Plan-v2.md#v2-02--welcome-profile-and-private-home--local-implementation) are available locally. A member can skip every field, selectively show details with board questions, clear those fields and return to their saved circles and next turn. Profile information is stored on the membership. A passkey proves control of an account. Membership and profile personalization confer no verified-human status, voting weight or extra turns.

The demo checks both the generated admission fields and the running signed-out Membership page. If the client lacks witness support, setup pauses with restart instructions. An unreadable cohort cannot be treated as permission to self-enroll. The browser walkthrough exercises both Membership links before guided setup.

Independent usability and accessibility studies, moderation of profile content, operational privacy and real no-KYC admission remain open.

## V2-01 · Circles · 23 December 2026

The [v2 plan](HumanLand-Implementation-Plan-v2.md) extends the workshop with a local topic directory, private saves, circle formation, a member question board and editable workshop prompts. Circle membership never grants workshop access. The [database tests](../tests/circles.test.ts) cover anonymous projections, session changes, concurrent writes, revocation and template access. Question moderation and Circle following are covered above. Institution projects remain open.

## Workshop hardening · 23 December 2026

[Review and reproduction instructions](WORKSHOP-HARDENING.md) cover database indexes, withdrawal of unnecessary vote data from the reading path, scoped drafts, map rendering and dependency checks. The automated checks verify the generated Compact artifacts and audit both dependency trees. The earlier results below are historical checkpoints. No real enrollment or public network demonstration is claimed.

## HL-05 reasoning map · 23 December 2026

The [reasoning map and facilitator lab](REASONING-MAP.md) add reversible, local comparison suggestions to both workshop views. All 500 fictional originals remain reachable. Ten of ten curated disputes and nine of ten paraphrases were linked. The template audit exposed 56 links among 4,320 cross-topic district pairs. Check the actual wording before interpreting a link.

The optional Qwen adapter is tested with simulated responses. Live Qwen results, independent evaluation, embeddings and persistent collaborative link review remain open. No private workshop inference, new identity check or publication path was added.

## Discussion and influence · 23 December 2026

The [idea view](IDEAS-AND-INFLUENCE.md) groups exact repeats within the same context, keeps original actions reachable and threads replies in the guided and account workshops. Account review now surfaces potentially missed dissent and repeated source URLs. Grouping runs on what the viewer may already read. No identity score, AI adjudication or public export change is involved.

The isolated suite covers 1,000 repeated entries, differing units, conflicting source roles, corrections, restricted and private material, reopening and reply targets. The admission comparison still applies. Multiple accounts can consume attention and affect membership-based decisions. Keep the existing turn limits, separate review roles and bounded polls while evaluating stronger safeguards for consequential decisions.

## HL-12 admission comparison · 23 December 2026

The [reproducible admission trial](ADMISSION-TRIAL.md) compares 13 cases under ordinary and witnessed seals, plus six separate peer-review cases. All 26 invitation runs reconciled. One controller with two accounts and two valid codes could still take two turns. Missing or inconsistent reports blocked the whole witnessed batch. An objection by the second peer left no uninvolved appeal reviewer in a three-account group.

The demo now exposes the recorded results at `/labs/admission`. The runner uses synthetic sessions and no live identity provider. Keep cohorts separate and claims limited to account control and bounded membership. Independent review, inclusion measurements, recovery and cross-cohort duplicate evaluation remain open.

## HL-06 finding updates · 23 December 2026

Account workshops now support corrections, follow-ups and revisions after reopening. The workshop lock protects the expected version and pending preview. Preparing a change starts a new unanimous consent round. Publishing takes the approved text and note from that preview. A correction preserves an existing review date even when overdue. Other tracked publications set a 30-day date. Active members see due reminders on refresh until follow-up or reopening.

The anonymous reader and JSON export share an explicit public field list. The v3 verifier checks the full newest-first history, version links, note shape, reopening status and review dates. Earlier v2 entries can remain at the end of the history. Existing exports remain verifiable. A checksum alone cannot authenticate the operator, prove consent or establish unique participants. Readers still need an independently retained reference. A human reviewer must check the proposed text for sensitive information.

The isolated tests cover conflicting editors, refusal and renewed consent, private preview exclusion, overdue corrections, follow-up and reopening. The Chrome scenario checks a pending correction from a separate signed-out context, then compares the two-version export after three fictional accounts consent. This exercise uses no real enrollment, notifications or transactions.

## HL-08 access windows · 23 December 2026

The account workshop now allows one shared 24-hour extension per speaking round before expiry. A member with an unused turn can activate it without a checkpoint. The server protects extended initial and response rounds from early transitions while active members have unused turns. The major poll now also refuses early closure once a voter requests time. Neither feature verifies a person.

The isolated suite passed 183 tests. Session expiry now uses the same UTC deadline for reads, workshop actions and recovery code issuance. The tests check live and expired sessions under Vancouver, UTC and Tokyo database time zones. New cases cover concurrent grants, a reveal racing an extension, active and revoked membership, expired rounds, private contributions, response review and phase reopening. Actual accessibility with assistive technology, host-wide failure and recovery after final closure remain open.

## Workshop and admission update

The host reported completing a passkey-confirmed vote on a Mac. The poll form now keeps invalid input, highlights the field to fix and offers one confirmation policy at a time. A missing checkpoint policy stops the action and offers restart guidance.

The [two-witness rehearsal](WITNESSED-ADMISSION.md) covers the pre-issuance portion of HL-07 and HL-12. Two assigned accounts report fictional attendance separately. A disagreement blocks release. The local isolated suite passed 175 tests, including simultaneous release attempts, role separation and withholding the target count. One operator can control both accounts. Human uniqueness, independent supervision, accessible dispute resolution, a post-release voting freeze and a real pilot remain open.

For HL-08, reminders now link to the oldest eligible report, appeal and appeal review in each workshop. The directory omits contribution content, rule and reporter. The same conflict checks drive reminders, controls and server decisions. Both moderation outcomes were tested after the affected member spent their speaking turn. Accounts can still belong to the same person and a small group can run out of independent reviewers.

Eligible voters can now flag a check problem without supplying a ballot choice or using a speaking turn. A facilitator can grant the same 24-hour extension to all eligible voters once, before the poll closes. Tests cover the deadline, hidden results, concurrent extensions, retained votes and continued check enforcement. This is manual relief. A system-wide outage, lack of facilitator response or a poll that has already closed still requires a separate process.

## Sentinel study update

The [offline study](SENTINEL-TRAINING.md) and operator guide passed the local build, type check and 136 application tests. The isolated trial, 32 Midnight checks and seven cryptography tests passed. The initial Qwen run matched 12 of 19 expectations and missed two outages. The subsequent host comparison returned 126 valid answers. Worked examples matched 30 of 42 policy decisions but missed two outages. Independent real-world evaluation remains open. Forecasts stay offline.

## Earlier review of the 22 December 2026 development build

The current recommendation is a local review with fictional participants.
[Code revision fcb5b8e](https://github.com/AgoraNetLegacy/HumanLand/commit/fcb5b8e5b6a8ee65da070c3aedc98818aaa21d42)
includes the outcome recorder, scoped backoff and local Qwen adapter.
[GitHub checks](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51126291335)
cover container startup, an isolated PostgreSQL trial, the crypto lab,
application tests, Chrome workflows and the restore drill.

| Area | What the review established | Remaining decision or gap |
|---|---|---|
| Structured discussion | Tests cover one-use turns, private primary submissions, responses, evidence links, objections, publication consent and reopening. Invalid or missing workshop IDs now give a 400 or 404. | Test real facilitation, accessibility, unresolved dissent and deadlines during outages. |
| Membership | A sealed cohort denied 1,000 attempts without invitations. A local HTTP exercise rejected a foreign origin, counted only the 12 in-origin registration refusals and returned 404 for a missing workshop. | The default unsealed lab allows self-issued demo invitations. A passkey and a slot do not demonstrate a unique person. |
| Voting | Two identical concurrent valid requests recorded one vote. Thirty fictional participants completed an ordinary poll. A simulated provider outage spent zero votes. | The operator can read individual votes. Major-poll checks establish freshness only. Live Turnstile and outage remedies remain unverified. |
| Safety and availability | The outcome rules matched 19 fixtures. Adjacent-minute bursts no longer satisfy persistence. Three incorrect puzzle answers pause one action, with no extension from blocked retries. | Shared limits refused 30 of 150 legitimate workshop-budget calls. Review capacity and admission fairness before any live pilot. |
| AI | Loopback mock servers exercised both model adapters through the CLI. Each constant-answer model failed the comparison, missing five review cases and two outage cases. | Run the loaded Qwen locally. Evaluate on independent cases before attributing any value beyond the rule baseline. |
| Privacy | Only aggregate outcome counters reach the observer. Generic HTTP error handling no longer prints arbitrary exceptions. | Small groups can still reveal activity. Browser drafts persist locally, operators have database access and expired counters may remain in backups. |
| Cryptography and Midnight | Seven cryptography tests and 32 Midnight model and consistency tests passed locally. | Production encryption, independent key custody, public testnet confirmation and app-to-ledger binding remain open. |

Local checks passed for the type checker, optimized build, 121 application
tests, the isolated trial and both deterministic benchmarks. See the
[operational triage study](SENTINEL-PATTERNS.md) for the thresholds,
900-input sweep, Qwen commands and privacy limits. This is an engineering
review of the local implementation. It does not certify a deployment or
establish human uniqueness.

## Local review

Start with the [README](../README.md). Use Firefox, Chrome or another compatible browser; for the passkey lab use a supported authenticator or password manager and the exact localhost origin. No wallet, email, telephone number or ID document is needed.

1. **Explore the product preview:** open the homepage, search the directory and read the participation rules under Verify. Only the seeded guide and published records are listed; private account workshops live in My workshops. Then open the guided workshop and run the fictional selector demo and inspect the seven phases. Contribute, attempt a duplicate turn, open responses, challenge and review one finding. This selector is not a sign-in system.
2. **Try distinct accounts:** open Passkey Lab, create fictional handles with passkeys and obtain single-use invitations. In optional sealed mode, create a finite batch once with the local operator CLI and register using those codes. Confirm the server declines an expired, spent or cancelled code, as well as an uninvited registration. One fictional membership gets one turn per round. Deliberately keep all data fictional.
3. **Try a decision:** from My workshops in the account-backed workshop, create a poll, exercise the review and appeal rules, and progress through all seven phases. Publish only after all fictional workshop participants consent to the preview. Read the public record from a separate browser.
4. **Inspect a public finding:** download JSON; keep the checksum separately; use the Verify page or offline Node command. Change a finding and confirm verification fails. Replacing the file and its embedded checksum is detectable only against the independently retained reference.
5. **Review the separate blockchain evidence:** open Demo & research → recorded Midnight exercise at `/midnight` for the selected recorded results, canonical scopes and downloadable original JSON. Then see [Midnight](../midnight-demo/README.md) and [local devnet evidence](../midnight-demo/evidence/devnet-2026-12-21.json). The contract tests and isolated local devnet prove a fictional scoped-use example; the ledger is not connected to posts, and real admission was not demonstrated.

## Implementation-plan traceability

| Milestone | Review state | Remaining evidence or work |
|---|---|---|
| HL-01 | Local repository, migrations, pinned dependencies, automated tests and Docker demo | Independent checkout and repeat on another host |
| HL-02 | Unified Explore, My workshops, Membership and Verify navigation; searchable published directory; one pseudonymous account/member in the account-backed lab; server membership checks; older selector retained only in Demo & research | Production authentication, privacy policy, security review |
| HL-03 | Workshop framing, required answers, revision history, a shared seven-phase guide and phase objectives | Real users' accessibility and comprehension |
| HL-04 | Database-enforced turn use, request retries, pass, reveal/response and local drafts | Production scheduling and ledger integration |
| HL-05 | Seven phases, author-selected claim types and source relationships, private round-scoped evidence references with revision history, local writing prompts and human review criteria, objections, preserved dissent, review and reopening | Richer source provenance and independent review of actual evidence |
| HL-06 | Consented publication, append-only corrections, 30-day follow-up reminders, reviewed revisions and v2/v3 offline and browser checks | Authenticated independent reference distribution, independent testing of actual follow-up |
| HL-07 | Local passkeys, recovery, bounded code issuance, optional two-account count agreement and atomic account admission, membership revocation | Real no-KYC issuer, independent admission/recovery and revocation policy |
| HL-08 | Separate admission, ordinary workshop and review fixed-window budgets, capped per account and workshop; reports and appeals with direct reminders, shared speaking extensions, expired round recovery and protected major-poll time requests | Production deployment resilience, load testing, background notification delivery, outage policy |
| HL-09 | Optional one-choice poll, frozen electorate, hidden interim totals; local scoped checks, one shared extension for open major polls and opt-in random turns | Independent validation; operator can read votes; external Turnstile adapter not tested live; no human uniqueness proof |
| HL-10 | Verify page, code repository, local container startup, automated restore drill | Independent host and release/source offer; secure backups, operational review |
| HL-11 | Fictional end-to-end test scenario | Actual hosted workshop, consented debrief and follow-up require independent volunteers and approval |
| HL-12 | [Admission-method research](ADMISSION-RESEARCH.md) and [isolated comparison](ADMISSION-TRIAL.md) of ordinary, witnessed and peer rules | Real comparative validation; no provider selected, no verified-human label |
| HL-13 | Compact compile/runtime checks and isolated Midnight devnet exercise | Public testnet wallet sync failure; no public deployment |
| HL-14 | Fictional receipt and versioned scope-map consistency checks; public-record verifier | Real app-to-ledger receipt binding, recovery after confirmation, independent reproduction and privacy review |
| HL-15 | Local walkthrough and draft [review invitation](#draft-review-invitation) | Public code review is open. A Midnight integration showcase still depends on HL-13 and HL-14 and separate owner approval. |

## Reproducible evidence

- [Application/isolated container and bounded cohort Chrome tests, run 50929615628](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50929615628).
- [Public reader, bounded cohort/browser verification and synthetic restore CI, run 50930440188](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50930440188).
- [Full seven-phase Chrome workflow, claim types, distinct-account unanimous consent, public export, sealed admission and restore, run 50932614687](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50932614687). 88 app tests and 32 Midnight model/consistency tests, app build and Docker startup passed at code revision `bc395ca18c0b4f3006205c1ee2335d49167dcd1f`.
- [Atomic bounded registration, browser verification and restore, run 50931422679](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50931422679).
- [Isolated Midnight devnet, run 50914607022](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50914607022). Two contracts, three accepted fictional uses, duplicate and outsider rejected. No public network transactions. A later [scope-map devnet run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50932020196) did not deploy because wallet coin selection rejected the first transaction as insufficiently funded; the updated harness deliberately waited before its next local deployment attempt. [Run 50932614708](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50932614708) then confirmed two scoped contracts and three valid uses; the repeat and outsider were rejected before confirmation. [Selected scope evidence](../midnight-demo/evidence/devnet-scoped-2026-12-21.json) passes its offline consistency checker. The local network was erased.
- [Public Preview attempt 50917824935](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50917824935), [attempt 50920103487](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50920103487), [attempt 50922458096](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50922458096). The latter passed read-only checks but wallet initialization did not synchronize. No Preview deployment was confirmed.

Reviewers should run the latest branch's checks themselves. A CI pass is not an independent security audit or proof that a host is running the reviewed source.

## Hard gates before real use

- **Human admission:** bounded fictional codes and WebAuthn do not distinguish unique humans. Evaluate independently witnessed methods and realistic attempts at duplicate enrollment; resolve accessible recovery, revocation, appeals, credential transfers and cross-cohort overlap.
- **Public testnet:** restore reliable wallet/indexer/node connectivity on Preview or obtain a dedicated funded *testnet-only* environment on Preprod. Do not use real-value assets. Confirm actual transactions, record canonical scopes and independently verify receipts.
- **Operational security:** review deployment, threat model, access controls, backups, capacity, abuse review, privacy and accessibility independently before enabling production. The current lab deliberately refuses production use.
- **Distribution and source access:** the repository is public. Still needed are independent reproduction of a release and a way to check which revision a deployed service runs.

## Draft review invitation

This older draft concerns a future Midnight technical review. For current developer feedback, use the [local review questions](../README.md#review-and-contribute).

> HumanLand is an open-source-in-development civic deliberation experiment: people work through a shared problem in phases, with equal opportunities to contribute, preserved dissent and consented public findings. Our goal is no-KYC human admission, not a second identity. A separate Compact experiment has shown one-use turns for a fictional cohort on an isolated Midnight devnet. The next technical challenge is reliable public-testnet execution and binding a proof to the correct discussion round. We're seeking independent feedback on the admission trust boundary, the scoped entitlement design, privacy risks and reproducibility. We would welcome technical review from Midnight builders, including Charles Hoskinson, once the public-testnet evidence and review package are ready.
