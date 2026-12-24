# HumanLand V4 · Evidence, corrections and institutional accountability

24 December 2026 · Proposed work for `work/passkey-lab` · Fictional examples only

**The question for V4** is what happens to a decision when the evidence behind it changes. A reader should be able to trace a claim to its source, find the strongest objection and see which decisions someone revisited. A contributor should be able to ask about a claim without endorsing it.

**Current priority.** Continue [V3](HumanLand-Implementation-Plan-v3.md#what-to-build-next). The next engineering milestone is V3-03, offline verification of local editions and the complete directory. Continue keyboard and narrow-screen review. Keep preservation and independent restoration ahead of any Midnight decision. V4 adds no dependency to those milestones. The [review register](REVIEW-STATUS.md) records what works today.

## A first experiment

Open the fictional [Water comparison](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison) in the [local demo](../README.md#quick-start). Edition 5 reports 81 of 100 homes within a ten-minute walk. A locked gate rules out nine routes in edition 6. The revised count is 72. The target stays at 90. The walking audit covered one weekday and says nothing about water quality.

The comparison exists today. The following exercise is proposed. Start with a read-only, keyboard-accessible prototype using fictional records in a separate fixture. Leave the twelve bundled editions and their checksums untouched.

1. A reader asks **Can all 81 routes actually be walked?** Mark it **Investigating**. The question carries no endorsement.
2. Two articles cite the same map. Show the shared origin, the map's limits and the later walking audit. Allow a reviewer to challenge the source link.
3. A fictional plan used 81 to estimate how many homes still needed service. Another plan only cited the target of 90. Show **Review needed** on the first calculation. Leave the target alone.
4. The reviewer updates the shortfall from 9 to 18 homes, explains why the target stands and preserves any disagreement. A reader opening the old citation can still see exactly what it said.
5. Ask a fresh reader to explain what changed, which decision needs attention and what remains unknown. Record misinterpretations before adding persistence or notifications.

**Stop condition.** If readers mistake an inquiry for an endorsement, a repeated source for independent evidence or a review flag for a verdict, revise the prototype before expanding it.

## Work in priority order

Milestone numbers are stable references. Only the first experiment is proposed for initial design. Promote further work when a test shows what a reader or participant still needs.

| ID | Proposed change | Test that would justify keeping it |
| --- | --- | --- |
| V4-01 | Separate asking, reporting firsthand experience, citing evidence, challenging, vouching and revising. Bind any explicit endorsement to one exact claim revision. | An inquiry adds no endorsement. Editing a claim carries no backing forward. Withdrawing support leaves a legible correction without exposing the author publicly. |
| V4-02 | Add **Examine this claim** to the reasoning map. Show origin, incentives, evidence for and against, assumptions, uncertainty, what could change the conclusion and earlier revisions. | A keyboard user can reach the original context and minority objection, then return to the same claim. Unknown answers remain visible. |
| V4-03 | Trace sources to the underlying observation or dataset. Let people dispute a proposed relationship and record reasons. | Twenty retellings of one report still lead to one known origin. Distinct URLs alone cannot establish independence. Conflicting readings survive. |
| V4-04 | Trace corrections to affected findings, forecasts and projects. Offer follow-up through the existing Inbox. | The Water exercise passes, duplicate events create no duplicate requests and private links remain undiscoverable. |
| V4-05 | Offer optional forecasts before an experiment. Record a prediction, units, confidence, rationale, deadline and resolution rule separately from the target. | Preserve a missed prediction after revision. Show inconclusive outcomes and disputes. No bets, tokens, prizes or voting advantages. |
| V4-10 | Connect a project result to the responsible institution, authority to act, decision, safeguards and next review date. | A failed test can reopen a workshop. A decision to revise, repeat, stop or retain the rule has a reason and a follow-up owner. |
| V4-07 | Distinguish participant statements from disclosed AI assistance and attributed suggestions. Reuse the V3-08 research evaluation. | A human can reject a fabricated citation, recover omitted dissent and complete the entire workflow with AI off. |
| V4-06 | Explore an optional history of public contributions, corrections and resolved predictions. Start with a private view. | Consent and appeal controls work. No cross-Circle activity leaks, global score, follower ranking or extra speaking rights. Defer if linking activity risks identification. |
| V4-08 | Test an optional local assistant for source comparison, counterarguments and archive search. Keep it separate from Sentinel. | Each suggestion cites the relevant permitted edition, labels uncertainty and can be dismissed. No private drafts, votes, inbox data or autonomous actions. |
| V4-09 | Research optional, narrowly scoped community credentials using fictional issuers. Compare an offline approach with a private proof only where justified. | Document issuer trust, expiry, revocation, recovery, exclusion, appeals and linkability. No KYC, biometric collection, second identity or required wallet. |

## How a correction should travel

- **Link the smallest relevant statement.** Record the exact source edition and claim, the dependent revision, the relationship and a short reason. Distinguish a calculation that relies on a number from background context. Preserve the cited version. Offer a separate link to the latest edition.
- **Notify for review.** A published correction can flag direct dependencies. A reviewer can revise, explain why a conclusion stands, or leave a dispute open. Only a reviewed change to the dependent record can trigger the next step. Never rewrite another author's work, cast a vote or grant consent automatically.
- **Keep private work private.** Resolve visibility before displaying a link, count or notification and check again on open. Respect membership loss, blocks, mutes and withdrawals. Public records must never reveal that a private workshop used them. Keep internal links, handles, endorsements, drafts, votes and hashes of private values out of public receipts.
- **Make retries safe.** Identify a request by correction and affected revision. Test replay, two paths to the same record, circular references, simultaneous edits, inaccessible sources and withdrawal during review. Recheck the exact preview and obtain fresh consent under the existing publication rules.

## Limits and decisions

Build on [existing claim and source labels](../lib/claim-types.ts), [reasoning tools](REASONING-MAP.md), [treatment of repeated claims](IDEAS-AND-INFLUENCE.md) and [project measurements](../lib/project-fields.ts). Keep the seven workshop phases. Place optional examination tools alongside them so a newcomer can still ask a simple question.

Passkeys establish account control. A credential can attest only to what an issuer checked. Neither establishes unique humanity, independent judgment or human authorship. A receipt can demonstrate agreement with a saved record. People still need to examine the evidence. No AI agent gets a member seat, endorsement, vote, publication authority or final appeal decision.

Before building a persistent version, decide who can resolve a contested source relationship, how an affected person can appeal and what should expire. Keep these questions open for [contributor review](../README.md#review-and-contribute). Add new proposals with a concrete failure case, a test and a reason to prioritize them. If a proposal displaces scheduled work, name the displaced milestone and explain the tradeoff.

**Inspiration.** Charles Hoskinson's [Bots Bots Bots, AI Slop, and the Death of the Internet](https://www.youtube.com/watch?v=89_sG1ZQW2E) inspired the distinction between inquiry and endorsement, privacy-preserving participation and tools for examining evidence. HumanLand adapts those ideas to free civic deliberation. The design does not rely on the video's estimates of bot activity or predictions about future technology.
