# HumanLand Knowledge Corpus v1.1

30 December 2026 · [Development baseline](https://github.com/AgoraNetLegacy/HumanLand/commit/562c04efd999aa0839f4daa076818637474f6703). This update reviews participation, voting, research and independent proposals. Fictional local prototype only. HLC identifiers are distinct from implementation milestones.

## HLC-01 — Mission

**Scope:** documented local scope.

**Mechanism:** Investigate claims, causes and tests; preserve dissent and corrections.

**Limits and validation boundary:** Not a truth oracle.

**Source and implementation guide:** [README.md](../../README.md).

## HLC-02 — Architecture

**Scope:** documented local scope.

**Mechanism:** Next.js 15, React 19, TypeScript, Prisma/PostgreSQL; server authorization, separate labs and read-only Sentinel.

**Limits and validation boundary:** Local prototype.

**Source and implementation guide:** [docs/DEMO-GUIDE.md](../DEMO-GUIDE.md).

## HLC-03 — Discovery and circles

**Scope:** documented local scope.

**Mechanism:** Guests browse fictional editions and download questions; members save filters, bookmarks and circle preferences separately.

**Limits and validation boundary:** No automatic posting or geographic inference.

**Source and implementation guide:** [docs/REVIEW-STATUS.md](../REVIEW-STATUS.md).

## HLC-04 — Passkeys and recovery

**Scope:** documented local scope.

**Mechanism:** WebAuthn authenticates account control; fresh checks require presence and verification flags; recovery preserves membership.

**Limits and validation boundary:** Not unique humanity or physical liveness.

**Source and implementation guide:** [docs/PASSKEY-PRESENCE.md](../PASSKEY-PRESENCE.md).

## HLC-05 — Bounded admission

**Scope:** local experiment.

**Mechanism:** Sealed single-use slots consumed atomically; optional witnesses report counts before release.

**Limits and validation boundary:** One person can consume multiple slots.

**Source and implementation guide:** [docs/ADMISSION-TRIAL.md](../ADMISSION-TRIAL.md).

## HLC-06 — Ceremonies and appeals

**Scope:** local experiment.

**Mechanism:** Signed attendance, expiring credentials, objections and appeals in fictional trial.

**Limits and validation boundary:** No live issuer; undelivered objection can permit duplicate.

**Source and implementation guide:** [docs/CEREMONY-TRIAL.md](../CEREMONY-TRIAL.md).

## HLC-07 — Participation checks

**Scope:** documented local scope.

**Mechanism:** In account workshops, the first contribution in a session and every vote require fresh passkey approval. Further contribution checks occur unpredictably across workshops. Inactivity or elevated activity can bring a check forward. A scheduled check can offer Turnstile when configured.

**Limits and validation boundary:** A passkey demonstrates credential control. It cannot establish unique humanity or authorship.

**Source and implementation guide:** [docs/PARTICIPATION-CHECKPOINTS.md](../PARTICIPATION-CHECKPOINTS.md).

## HLC-08 — Workshop lifecycle

**Scope:** documented local scope.

**Mechanism:** Invite members before initial turns; private initial submissions reveal before responses; seven phases, objections, reviews, reopening and exact publication consent.

**Limits and validation boundary:** Account roles do not prove independent judgment.

**Source and implementation guide:** [docs/DEMO-GUIDE.md](../DEMO-GUIDE.md).

## HLC-09 — Claim grouping

**Scope:** documented local scope.

**Mechanism:** Group exact words and type within matching phase, cycle, turn and reply target; preserve originals, source roles and revisions.

**Limits and validation boundary:** Repetition is not independent evidence.

**Source and implementation guide:** [docs/IDEAS-AND-INFLUENCE.md](../IDEAS-AND-INFLUENCE.md).

## HLC-10 — Intent and polls

**Scope:** documented local scope.

**Mechanism:** A citation describes how a source relates to a claim. It carries no vote. Eligible members review the question and answer before voting. Approving the passkey casts that exact vote immediately. The electorate is fixed when the poll opens and totals stay hidden until it closes.

**Limits and validation boundary:** Polls express preferences. They cannot approve findings. The local operator can see individual choices.

**Source and implementation guide:** [docs/INTENT.md](../INTENT.md).

## HLC-11 — Evidence library

**Scope:** documented local scope.

**Mechanism:** Stable issue IDs and dated editions; correction preview, distinct reviewer and publisher; fresh approval on revision and holds preserved.

**Limits and validation boundary:** Fictional roles may be one tester.

**Source and implementation guide:** [docs/REVIEW-STATUS.md](../REVIEW-STATUS.md).

## HLC-12 — Source tracing

**Scope:** documented local scope.

**Mechanism:** Compare repeated URLs, source roles and possible common origins; retain disagreements.

**Limits and validation boundary:** URL repetition cannot establish independence.

**Source and implementation guide:** [docs/WORKSHOP-ORIGINS.md](../WORKSHOP-ORIGINS.md).

## HLC-13 — Correction impact

**Scope:** documented local scope.

**Mechanism:** Follow declared measurement dependencies to permitted successor editions; distinguish target from observed count.

**Limits and validation boundary:** Background citation is not dependency; no automatic conclusion rewrite.

**Source and implementation guide:** [docs/CORRECTION-IMPACT.md](../CORRECTION-IMPACT.md).

## HLC-14 — Research and writing

**Scope:** documented local scope.

**Mechanism:** Review the bundled sources manually or ask local Qwen V3 for suggestions. Check citations, missing evidence and dissent before adding text to a private draft. People decide what to submit.

**Limits and validation boundary:** The local benchmark measured source selection. V3 suggested sources on all three missing-evidence controls. Independent reader validation remains open. Writing assistance is self-reported.

**Source and implementation guide:** [docs/RESEARCH-NOTES.md](../RESEARCH-NOTES.md).

## HLC-15 — Simulations

**Scope:** documented local scope.

**Mechanism:** Last Bus and Seven Days compare assumptions; exact result appended through ordinary turn; visible unchanged blocks rerunnable.

**Limits and validation boundary:** Fictional models not predictions.

**Source and implementation guide:** [docs/SIMULATIONS.md](../SIMULATIONS.md).

## HLC-16 — Projects and forecasts

**Scope:** documented local scope.

**Mechanism:** Lock private forecast before first plan publication; compare observed result with prediction and target separately.

**Limits and validation boundary:** No real institutional authority.

**Source and implementation guide:** [docs/PROJECT-FORECASTS.md](../PROJECT-FORECASTS.md).

## HLC-17 — Institutional responses

**Scope:** documented local scope.

**Mechanism:** Review response, choose retain/revise/repeat/stop, assign follow-up and optionally reopen.

**Limits and validation boundary:** No automatic publication.

**Source and implementation guide:** [docs/INSTITUTIONAL-RESPONSES.md](../INSTITUTIONAL-RESPONSES.md).

## HLC-18 — Private history

**Scope:** documented local scope.

**Mechanism:** Revisit shared turns, corrections and forecast outcome; close clears view not stored records.

**Limits and validation boundary:** Operator access remains.

**Source and implementation guide:** [docs/PRIVATE-HISTORY.md](../PRIVATE-HISTORY.md).

## HLC-19 — Sentinel

**Scope:** local experiment.

**Mechanism:** Deterministic budgets enforce independently; read-only aggregate scanner; optional loopback model prioritizes existing findings; invalid output retains baseline.

**Limits and validation boundary:** No autonomous sanctions, identity classification or live DDoS defense.

**Source and implementation guide:** [docs/SENTINEL.md](../SENTINEL.md).

## HLC-20 — Signed archives

**Scope:** documented local scope.

**Mechanism:** Ordered signed manifests bind prior digest and issue heads; compare independently retained checkpoints.

**Limits and validation boundary:** Integrity not truth; independent key custody open.

**Source and implementation guide:** [docs/SIGNED-RELEASES.md](../SIGNED-RELEASES.md).

## HLC-21 — Offline recovery

**Scope:** documented local scope.

**Mechanism:** Mirror audit and standalone reader reconstruct permitted issue history from surviving copies and separate references; apply signed holds.

**Limits and validation boundary:** Independent operator drill pending; project/finding snapshots excluded.

**Source and implementation guide:** [docs/OFFLINE-RESTORE.md](../OFFLINE-RESTORE.md).

## HLC-22 — Midnight

**Scope:** local experiment.

**Mechanism:** Separate devnet trials for scoped one-use credentials and publisher-authorized sequence/digest checkpoints.

**Limits and validation boundary:** Public testnet and app integration unverified.

**Source and implementation guide:** [docs/MIDNIGHT-ARCHIVE.md](../MIDNIGHT-ARCHIVE.md).

## HLC-23 — Post-quantum

**Scope:** local experiment.

**Mechanism:** Isolated ML-KEM, ML-DSA, SLH-DSA, hybrid TLS and AES-GCM tests; plan migration.

**Limits and validation boundary:** Running app not certified quantum-resistant.

**Source and implementation guide:** [docs/POST-QUANTUM.md](../POST-QUANTUM.md).

## HLC-24 — Governance and privacy

**Scope:** documented local scope.

**Mechanism:** Separate report and appeal roles; exact publication consent and revocation; minimize data.

**Limits and validation boundary:** No real safety service or anonymity guarantee.

**Source and implementation guide:** [docs/DEMO-GUIDE.md](../DEMO-GUIDE.md).

## HLC-25 — Data and operations

**Scope:** documented local scope.

**Mechanism:** Workshop, Round, TurnUse, ContributionRevision, Finding and PublicationConsent; Lab models for accounts, budgets, polls, circles, projects and editions.

**Limits and validation boundary:** Not field-level audit; preserve local .data.

**Source and implementation guide:** [prisma/schema.prisma](../../prisma/schema.prisma).

## HLC-26 — Validation and decisions

**Scope:** documented local scope.

**Mechanism:** All 18 V3/V4 milestones reviewed; three audit findings locally fixed; unique-human research paused; guided fictional review only.

**Limits and validation boundary:** Independent pilot, hosted testing and real enrollment remain on hold.

**Source and implementation guide:** [docs/REVIEW-STATUS.md](../REVIEW-STATUS.md).

## HLC-27 — Living Social Contracts

**Scope:** documented local scope.

**Mechanism:** A workshop shares a finding through its consent process. Each active member can propose an independent response. Only its author can publish the reviewed revision with a fresh check. Private change requests can remain unresolved.

**Limits and validation boundary:** Publication gives readers a proposal to discuss. The affected community decides whether to adopt it. Check public wording carefully because free text can reveal personal information.

**Source and implementation guide:** [docs/LIVING-SOCIAL-CONTRACTS.md](../LIVING-SOCIAL-CONTRACTS.md).

## Maintenance

Update affected stable IDs, source references and limitations with significant changes. Record test evidence separately; never promote local experiments to production readiness without review. See [review status](../REVIEW-STATUS.md).
