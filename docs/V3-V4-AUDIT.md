# HumanLand · V3 and V4 implementation audit

25 December 2026 · [Audited revision](https://github.com/AgoraNetLegacy/HumanLand/commit/55fd1ab2c29586910513bb1cd4438faeb2cc9b75) · work/passkey-lab

## Decision for the founder

**Build a read-only way to check the exact claim and edition a workshop participant meant.** Start with the existing contribution labels and claim reader. Keep participation open to questions without implying support. Then use the same references to show which evidence changed. Delay automatic reminders until access checks and the correction rules are tested.

**Why this matters.** A reader can select the map that counted 81 homes, carry it into a workshop, and include the walking audit that found only 72. The draft is editable. The author may keep a source link while changing the claim. A later reader can open the edition but cannot establish from the link alone whether the writer relied on 81, challenged it, or just supplied background. The target of 90 stayed the same. A correction to the count should flag the estimate based on 81 and leave the target alone.

**Scope.** Local fictional demonstration. The audit compares the eight [V3 milestones](HumanLand-Implementation-Plan-v3.md#what-to-build-next) and ten [V4 milestones](HumanLand-Implementation-Plan-v4.md#work-in-priority-order) with implementation paths, schema, tests and recorded exercises. It is not a production readiness certification, independent deployment, human usability study or exhaustive review of every line.

Unique-human issuance work is paused by the founder. A turn is bounded by a membership, round and turn type. Participation totals cannot establish the number of distinct people, independent evidence or agreement. No new identity requirement, public enrollment, AI authority or public chain operation follows from this audit.

## V3 · Can someone find, use and recover the evidence?

| ID | Evidence in the repository | What remains before closing the milestone |
| --- | --- | --- |
| V3-01 · Living library | [Three cases and 12 bundled editions](../lib/issues/catalogue.ts), historical comparisons, methods, objections and the [Water exercise](../app/components/water-note.tsx). | **Reader check.** Verify a newcomer can explain the correction, remaining gap and one untested assumption on a phone and by keyboard. |
| V3-02 · Stable editions | [Review tests](../tests/issue-review.test.ts) cover rename, changed approval, conflicting successors, blocked roles and historical exports. | **Local acceptance covered.** Author-selected accounts do not demonstrate reviewer independence. Publisher succession, appeals and post-release removal remain pilot concerns. |
| V3-03 · History | [Directory tests](../tests/issue-directory.test.ts), [browser comparison](../scripts/check-library-browser.mjs) and [signed checks](../scripts/test-checkpoints.mjs) cover missing or altered material, forks and rollback. | **Local acceptance covered with a trusted reference.** A stale reference can accept either signed successor. Test independent distribution of recent references and key changes. |
| V3-04 · Midnight evaluation | [Two isolated runs](MIDNIGHT-ARCHIVE.md) compare a known contract head with saved copies, with timing, declared fees, failure cases and operational limits. | **Local decision reached.** Retain signed archives as primary. Both processes used one host and indexer. Independent verification and concurrent publication remain untested. Public deployment is outside this decision. |
| V3-05 · Preservation | [Mirror drill](SIGNED-RELEASES.md) covers repair, a lost peer, incompatible histories and manual withholding. | **Independent operation open.** Have a second custodian maintain a separate copy, check an authenticated hold, measure retrieval and document how stale copies are handled. |
| V3-06 · Restoration | [Offline reader](../lib/issues/offline-reader.ts) restores permitted issue history, source limits and dissent, with an explicit withheld state. | **Partial.** The Water project reference is a navigation hint. The signed issue record contains no pinned project edition. Test a permitted immutable project reference, missing target and withdrawal on an independent clean machine. |
| V3-07 · Discovery | [Explore tests](../tests/explore.test.ts), [stewardship tests](../tests/stewardship.test.ts) and [Chrome](../scripts/test-passkey-browser.mjs) exercise opt-in filters, bookmarks, blocked or muted material and a guest draft. | **Reader check.** Observe a newcomer find a case and a returning member distinguish a saved edition from the newest correction, clear preferences and resume. |
| V3-08 · Research | [Research notes](RESEARCH-NOTES.md) allow manual review and optional Qwen source selection. The [workshop attachment](../app/account-workshops/research.tsx) requires confirmation and preserves the current draft. | **Partial.** The HTTP service was simulated. Compare real local model selections with manual work on the same editions. Measure missed corrections, dissent, unsupported selections and review time. No free-form AI claims or auto-publication. |

## V4 · Can someone trace a decision after the evidence changes?

The rows follow the agreed priority order. A teaching example is evidence of a design, not a completed multi-user feature.

| ID | What works | Remaining acceptance test |
| --- | --- | --- |
| V4-01 · Intent | [Claim types and source roles](../lib/claim-types.ts) classify contributions. Reading a claim grants no support. Acknowledgements have separate tests. | **Partial.** Distinguish a question from an assertion or explicit endorsement. Support must bind to one revision, be withdrawable, and never transfer after editing. |
| V4-02 · Examine | [Claim reader](../lib/claim-examination.ts) filters by visibility and round, keeps contrary citations accessible and preserves replies. [Keyboard checks](../scripts/check-examination-browser.mjs) cover navigation. | **Reader check.** A fresh reader must find the contrary citation, return to the original and explain why repeated URLs do not establish independent sources. Include assistive technology. |
| V4-03 · Origins | [Source graph](../lib/issues/source-provenance.ts) follows explicit paths. [Tests](../tests/source-provenance.test.ts) include 20 retellings, disputed links, AI suggestions, cycles and unknown independence. | **Partial.** Workshop examination groups URLs. Apply the graph to permitted workshop evidence and test that hidden records leak no counts. Define dispute authority, appeals and expiry before storing disputes. |
| V4-04 · Correction impact | [Water comparison](../lib/issues/claim-review.ts) checks an immediate predecessor, field and value. Existing project publication pauses when its finding changes. | **Partial.** Editable citations are not dependency records. Test exact affected revisions, duplicate delivery, revocation, withdrawal and cycles before using Inbox. Preserve other authors' conclusions. |
| V4-05 · Forecasts | [Simulations](SIMULATIONS.md) compare hypothetical outcomes. Project records separate targets and results. | **Open.** A voluntary forecast needs units, confidence, rationale, a deadline and a resolution rule. Preserve the original, misses, inconclusive results and disputes. |
| V4-10 · Institutional response | [Project editions](../prisma/schema.prisma) already store institution, authority, safeguards, metric, target, review date and outcome. [Workshop tests](../tests/account-workshop-lab.test.ts) cover failed results and reviewed corrections. | **Partial.** Record a reasoned decision to retain, repeat, revise or stop, with an accountable follow-up owner and an explicit path to reopen. A reported result cannot verify institutional authority. |
| V4-07 · Authorship | [Note rendering](../lib/issues/research.ts) distinguishes imported suggestions, reviewer choices, uncertainty and disagreement. Manual review is available. | **Partial.** After editing, attribution is self-reported text. Test disclosure across edits, reveal, corrections and approved export. Import labels do not prove human authorship. |
| V4-06 · History | Contribution revisions and separate project editions exist. | **Deferred.** No combined reputation profile. Require a private opt-in prototype, revocation, appeal and cross-Circle privacy checks before considering a linked history. |
| V4-08 · Research assistance | [Local adapter](../scripts/research-local.mjs) selects sources and a question from one pinned edition. It reuses the loopback transport and stays separate from Sentinel decisions. | **Partial.** Live model quality, counterargument coverage and permitted archive search remain untested. Test with manual controls before expanding inputs. |
| V4-09 · Credentials | [Fictional trials](CEREMONY-TRIAL.md) model signed attendance, expiry, recovery, revocation, collusion and missing reports. | **Paused.** Do not make uniqueness a dependency of the discussion roadmap. No live credential issuer or proof of unique humanity. |

## Complexity and duplication

| Finding | Decision |
| --- | --- |
| A flat article counter remained in a test while the Water screen traversed a graph. | Removed the counter. The screen and the dispute regression now call the same Water graph function. The separate general graph suite retains the 20-publication case. |
| The signed recovery command was available locally but missing from the general checks workflow. | Added the existing command to the Node 24 job. Keep it separate from network-dependent Midnight work. |
| V3-08, V4-07 and V4-08 overlap. | Keep one source selector, one edition check and one draft renderer. Add disclosure tests around existing workshop revisions. Do not build another assistant or pass workshop drafts to Sentinel. |
| Water has a first question, investigation and research note. | Keep the short entry point, evidence investigation and editable contribution as separate tasks. Test which step actually confuses readers before removing a path. |
| Workshop acknowledgements, source roles, endorsements and votes have different meanings. | Reuse the existing contribution and revision identifiers. Never derive endorsement, ranking or speaking rights from a click, link or repeated wording. |
| Project editions, the issue archive and the proposed institutional response share evidence. | Extend the project record with a review decision. Use a versioned public reference in restoration. Do not copy private workshop tables or invent another project tracker. |

## Recommended build sequence

1. **V4-01 and V4-02 · Make intent visible.** In the existing claim reader, show what the author says they are doing, which revision is shown, and whether a citation supports, challenges or contextualizes it. Keep unknown intent explicit. Opening, asking, citing and acknowledging must add zero endorsements. Test both initial and response turns. Start read-only and preserve existing approvals.
2. **V4-03 · Trace an actual workshop source.** Reuse the graph behind Water with two permitted claims citing one observation through different publications. Include a contrary interpretation and a hidden source. Test that removing access hides the link, origin and count. A reviewer must be able to leave the relationship unresolved.
3. **V4-04 · Show correction impact before sending alerts.** Preview which claims depend on the corrected field. Deduplicate by correction and dependent revision, recheck access on read and on open, and let a person record why a conclusion stands. Only then connect the existing Inbox.
4. **V4-05 and V4-10 · Close the project loop.** Preserve forecasts separately from targets, record actual outcomes and require a reason, owner and next review date for each response. Reuse finding consent and reopening.

**Parallel evidence work.** Use the [pilot checklist](PILOT.md) for a fresh-reader walkthrough and independently operated restore. Run the [manual versus Qwen comparison](RESEARCH-NOTES.md#verification-and-remaining-work) when a local model is available. These checks can proceed alongside the read-only work. None was simulated as a human result here.

## Verification record

The [baseline GitHub run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51847307292) passed five jobs. Its Vitest output reported 360 tests in 47 files, including six source graph tests, ten issue review tests and six issue recovery tests. Separate browser and Node commands are outside that count. The audit reran the Water note (3), research (8) and checkpoint (6 including the parent suite) checks locally. These runs overlap existing coverage and should not be added to the Vitest total.

The [post-audit implementation run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51851342099) at [a6ea3cf](https://github.com/AgoraNetLegacy/HumanLand/commit/a6ea3cfe3405f2c9027bc64651a3495e2faa8ce7) passed all five jobs. It includes 360 Vitest tests across 47 files, the signed offline recovery drill, a production build and both Chrome workflows. The revised Water test checks the same graph and displayed dispute reason as the reader. No application database migration or change to admission, votes, consent or publication was made.
