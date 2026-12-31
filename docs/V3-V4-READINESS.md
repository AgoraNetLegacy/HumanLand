# HumanLand V3 and V4 readiness audit

25 December 2026 · [Application reviewed at 8b82511](https://github.com/AgoraNetLegacy/HumanLand/commit/8b82511b7dc359c3885c6ab44a03a9d512ae4700) · work/passkey-lab

**Proceed with a guided local walkthrough using fictional data. Hold hosted testing and real enrollment.** The best next build is to carry a newly published library correction through research and workshop review. A reader can do this with the shipped Water example and get a different result with an equally intact new edition.

The [earlier audit](V3-V4-AUDIT.md) recommended tracing exact revisions. That reader now exists. This review follows the evidence across screens and checks what happens when the published library grows beyond the examples.

## What a participant can do

| Journey | Evidence at this revision | Where help is still needed |
| --- | --- | --- |
| Arrive without an account | Explore → Water → compare the map with the walk → draft a question. The [Chrome exercise](../scripts/test-passkey-browser.mjs) checks mobile and keyboard paths. | Ask a fresh reader why 81 became 72, why the target stayed 90 and what remains unknown. Opening all nine routes still leaves nine homes short. |
| Bring evidence into a discussion | Search, compare, keep or reject, confirm, then open a private turn. The [handoff exercise](../scripts/check-research-browser.mjs) preserves the participant's reasoning, restores missing dissent and detects an invented citation. | A signed-out reader must keep the selection open while activating a fictional membership in another tab. Newly added editions encounter finding 1 below. |
| Take a turn and challenge a claim | Browser coverage includes private turns, responses, objections, phase review, all seven phases and publication consent. [Claim examination](../scripts/check-examination-browser.mjs) shows how a single URL can support opposing readings. | Explain which actions are temporary. A source dispute in the reader and an assessment saved to the Inbox have different lifetimes. |
| Publish and correct | Three demo accounts publish a new Governance edition in Chrome. Separately, a workshop correction reaches a following member who saves a private assessment and reloads it. | These are different publication processes. Correcting a library count does not itself create a workshop finding correction. See finding 2. |
| Test a proposal and return | The project exercise covers a locked forecast, an approved result, a separately approved institutional response, confirmed reopening and an earlier miss in private history. | A fictional role cannot establish real authority. Closing history clears the view while the records remain. |
| Recover a public record | Signed snapshots and local restoration exercise issue histories. The CI database restore checks a separate backup path. | An independent operator still needs to restore permitted history with a separate reference and current holds. [Offline restoration](OFFLINE-RESTORE.md) excludes signed project and finding editions. |

## Findings in priority order

### 1. A valid new edition looks like a changed citation

**Resolve before asking readers to judge evidence reliability across new editions.** The [issue page](../app/challenges/%5Bid%5D/page.tsx) and [workshop loader](../app/account-workshops/page.tsx) use the published library. The [note matcher](../lib/issues/workshop-origins.ts) knows only the shipped catalogue and fingerprints. The [editor](../app/components/assistance.tsx) groups unknown editions with changed or invented citations. This is a warning. It does not block submission or prove fabrication.

I used the publication constructor to add a fictional seventh Water edition in memory and kept only its new source. The untouched 761-character note reconstructed and fit an empty draft. The matcher returned false. All 142 nonempty manual source sets in the 12 shipped editions matched.

**Acceptance test.** Extend the existing Governance edition 4 publication exercise. Build a manual note from its new source, append it and reopen it as an authorized reader. Verify the exact published record and digest. Distinguish an unavailable edition from changed text. Change one source number and require a warning. Check that an unpublished or withheld edition discloses no protected content. Keep drafts in the browser and retain the existing Qwen input boundary.

### 2. Correction review stops at different boundaries

[Measurement review](../lib/issues/correction-impact.ts) consults the next bundled edition for an explicit dependency. The Water 81 → 72 change flags one example contribution. The same check for 72 sees no successor even when the diagnostic builds a later edition with 71. The interface qualifies its answer as bundled. This is a coverage limit. A research citation alone does not declare reliance on a number.

[Inbox review](../lib/correction-requests.ts) starts from a published workshop finding. It checks current membership, follows, blocks and the latest directly linked approved project. Older requests can retire. Saving an assessment does not publish a revision. The [project test](../tests/correction-requests.test.ts) covers a direct dependency separately from the browser's finding review.

**Acceptance test.** Resolve the permitted successor for a declared dependency on 72. Show 71 alongside the original citation. Leave the 90 target and background references alone. Provide a clear unavailable state. Verify that a reviewed finding correction reaches an eligible project follower once, survives a retry, and disappears after lost access. Keep each publication subject to fresh consent.

### 3. A note can outgrow the destination before the reader leaves the library

[Research links](../lib/issues/research.ts) can be created before the workshop applies its 4,000-character limit. The longest shipped manual selection used 2,338 characters. A synthetic long correction using permitted field lengths produced 5,070 with all seven sources and 3,558 with only the latest. The workshop correctly refused the oversized append. Existing text also consumes space.

**Acceptance test.** Measure the actual workshop text before offering the link. Show the remaining allowance, preserve download and let the reader revise selections. Recheck against the actual draft on arrival. Test exactly 4,000 and 4,001 including separators. Never trim dissent or overwrite participant text.

## Milestone disposition

Read these against the [V3](HumanLand-Implementation-Plan-v3.md) and [V4](HumanLand-Implementation-Plan-v4.md) acceptance criteria. Local implementation and independent validation are separate decisions.

| Phase | Demonstrated scope | Evidence still needed |
| --- | --- | --- |
| V3-01 | Three cases, 12 bundled editions | Independent mobile, keyboard and assistive reading |
| V3-02 | Stable IDs, dated correction, distinct review and publication | New edition through the complete workshop path |
| V3-03 | Saved directory and signed history checks | Separately witnessed freshness |
| V3-04 | Isolated Midnight archive comparison | Independent witness and operational tradeoffs. No public transaction required for this review |
| V3-05 | Local mirror rehearsal | Independently maintained copies and withdrawal distribution |
| V3-06 | Offline permitted issue recovery | Second operator, project references and measured recovery |
| V3-07 | Explore, guest question and member preferences | Unassisted discovery and return |
| V3-08 | Manual research and constrained optional model selections | Live model comparison and new edition handling |
| V4-01 | Intent labels and separate endorsement rehearsal | Reader comprehension. Persistent endorsements remain outside the rehearsal |
| V4-02 | Claim reader, revisions, dissent and comparison | Assistive navigation back to the same claim |
| V4-03 | Source paths and reversible local disputes | Durable permission-aware disputes if needed. Repeated URLs cannot establish independence |
| V4-04 | Bundled impact preview and saved finding reviews | Findings 1 and 2, historical access policy |
| V4-05 | Private locked forecasts and recorded misses | Reader distinguishes prediction, target and deadline |
| V4-06 | Private single-workshop history | Privacy comprehension. Keep public linking deferred |
| V4-07 | Revision disclosures and bundled note checks | Finding 1. Disclosure remains self-reported |
| V4-08 | Manual search and comparison, simulated Qwen selections and fixed objections | Live local quality against a manual baseline |
| V4-09 | Fictional credential experiments | Paused by founder. Unique-person verification is outside the current build goal |
| V4-10 | Reviewed response and separate reopening | Independent follow-through and actual authority |

## Review protocol and release decision

1. **Simplify the first walkthrough.** Start with one Water question. Keep AI off, defer account setup until a private turn is needed and introduce the archive only when checking a citation. Keep simulations, credentials and Sentinel out of the first task.
2. **Observe without coaching.** Use the [reader exercise](HumanLand-Implementation-Plan-v4.md#review-with-a-fresh-reader) on a narrow screen and with keyboard and assistive technology. Record task, first confusing step, expected result and whether help was needed. Omit names and draft content. Pause expansion if readers mistake inquiry for support, repeated reporting for independent evidence or an alert for a verdict.
3. **Rehearse recovery separately.** Have a second operator use an independently retained reference, one missing copy and current holds. Record elapsed time, missing references and what was withheld. Do not treat a database restore as public archive independence.
4. **Keep the six [pilot reviews](PILOT.md#decision-before-anyone-is-invited) open.** Independent hosting, security, privacy, admission and accessibility, moderation, and publication each require dated evidence and review on a separate pilot build. Passkeys demonstrate account control. Preserve nonbinding polls and no extra influence for membership counts. No real enrollment, public deployment or invitation follows from this audit.

## Reproduce and interpret the evidence

[Existing CI for the application revision](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51875511683) passed five jobs, including 401 tests across 54 files, the production build and browser workflows. I inspected those results and reviewed the code paths. I reran the 14 Water and research tests and ran the new read-only diagnostic under Node 24.

```sh
node --test scripts/test-water-note.mjs scripts/test-research.mjs
node scripts/audit-edition-handoff.mjs
```

The [diagnostic](../scripts/audit-edition-handoff.mjs) uses the application functions in memory. It creates no database rows and does not publish an edition. The 142 cases enumerate manual source subsets only. The long fixture uses repeated fictional sentences to exercise length limits. The diagnostic reports observations and can exit successfully while gaps remain. No new live Qwen, fresh-reader, independent recovery, production security or public-network trial occurred.
