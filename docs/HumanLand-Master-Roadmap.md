# HumanLand — Master Future Roadmap
Version 1.3 · 30 December 2026 · Development on `main`

## Public Explore milestone

**Released on 30 December 2026.** [PR #46](https://github.com/AgoraNetLegacy/HumanLand/pull/46) brought the [read-only preview](https://humanland.org/) to `main`. Visitors can try 12 fictional investigations. [Deployment notes](EXPLORE-PREVIEW.md) cover the production domain, HTTPS, DNSSEC, protected previews and rollback.

**Still open.** The full World Challenges directory and participatory workshops run locally. Public enrollment and voting remain closed. Production authentication, independent security testing, accessible recovery and evaluation of human participation safeguards remain prerequisites for a participatory pilot.

## Where to start

[Delivery plan and test evidence](DELIVERY.md) connects the 64 original MR records below to 21 follow-up tasks and decisions. The 44 results with local test evidence cover parts of those records. The status beside each MR describes the remaining work. Some features already have working local versions.

1. **Protect the working version.** Rehearse the upgrade on a restored copy, test with independent readers and verify the release candidate before each subsequent release.
2. **Connect a discussion to an exact proposal edition.** Today the link opens the broader topic. T-12 describes how to preserve the original terms and keep private feedback out of the discussion.
3. **Evaluate one complete case.** Follow the [B.C. example](LIVING-SOCIAL-CONTRACTS.md) from evidence to competing proposals, objections and a scheduled review.

To contribute, pick an open check in the [delivery plan](DELIVERY.md), cite its ID and follow the [contributor guide](../CONTRIBUTING.md). Use fictional examples. Keep private data out of issues and test reports.

## Purpose and baseline
Companion to [Knowledge Corpus](corpus/REGISTRY.md). This is a consolidated backlog, not a claim of completion or authorization to deploy. Existing milestone IDs remain authoritative; MR IDs below are stable tracking identifiers. The current [review register](REVIEW-STATUS.md) reports local fixes for all three V3/V4 audit findings. Local fictional demonstrations are available; independent validation, hosted testing of the full application and real enrollment remain open. No dates are promised.

Status: VALIDATE = local capability needs evidence; BUILD = proposed extension; RESEARCH = investigate before selecting; PAUSED = explicit hold; DEFERRED = outside current scope, not a commitment. Priority P0 = readiness gates; P1 = next product work; P2 = subsequent work; P3 = longer-term research. Ordering is a proposed synthesis, not a replacement for founder decisions.

[Public problem-solving plan](PUBLIC-PROBLEM-SOLVING.md) · [Purpose](HUMANLAND-WHY.md) · [Draft charter](FOUNDING-CHARTER.md)

## Non-negotiable boundaries
- Preserve AgoraNet independently; no KYC, mandatory wallets, biometric repository or dual identity.
- Human-led deliberation, equal scoped turns, minority objections, explicit consent and reversible review. AI never receives a member seat, vote, final appeal or autonomous sanction authority.
- Account control is not unique humanity. Do not make unique-human issuance a dependency for the next discussion/evidence work.
- No paid influence, popularity ranking, global reputation or automatic truth score. No public private-data hashes or membership links.
- Open source AGPL-3.0-only; independent operation and reproducibility; no claim of trustlessness merely because code is public.
- Real data, recruitment, external deployment, public chain transactions and outreach require separate approval.

## P0 — Validate and protect what exists
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-001 | VALIDATE | HL-10/V3-03: independent clean install, pinned dependencies, upgrade preserving .data, compare browser/CLI verification; record exact revision and reproducibility. |
| MR-002 | VALIDATE | V3-05/06: second operator with separate key/checkpoint and storage; recover permitted issue editions and dissent after losing original host; detect rollback/conflicts and apply current holds; measure time and storage. |
| MR-003 | VALIDATE | V3-07/V4-01/02: first-time readers on phone, keyboard and assistive technology explain 81→72, target 90, dissent, inquiry versus endorsement and return to original claim. |
| MR-004 | VALIDATE | Regress all three recent audit fixes: new-edition citations, direct correction dependencies, exact 4,000/4,001-character note boundary; preserve drafts and dissent. |
| MR-005 | VALIDATE | [Local Qwen V3](RESEARCH-NOTES.md) has a recorded source-selection benchmark. Compare citation accuracy, minority evidence omissions, latency, abstentions and model-off use with independent readers. Keep private drafts and Sentinel separate. Keep the manual route available. Further tuning and cloud comparisons are paused. |
| MR-006 | VALIDATE | Real-device passkeys, accessible alternatives, shared devices, lost-device recovery, revocation, retry and outage extensions using fictional accounts. |
| MR-007 | VALIDATE | Privacy inventory, retention/deletion, backup lifetime, session isolation, stale links, blocks, consent refusal and withdrawal; test cross-account and export leakage. |
| MR-008 | VALIDATE | Independent moderation/appeals, conflicts of interest, deadline fairness and unavailable reviewer behavior; preserve pending state rather than bypassing. |
| MR-009 | BUILD | Static Explore released. Harden a separate deployment for participation before opening accounts. Disable the demo selector and fixture writes. Review least privilege, TLS, dependency scanning, secrets, ingress, incident response, rollback and restore. Never expose demo ports. |
| MR-010 | VALIDATE | Founder and contributor review of corpus, README, exact source references and tests; verify seven-circle Seed of Life and green Land on mobile/desktop. |

## P1 — Deliberation, evidence and participation
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-011 | BUILD | Refine seven-phase workshop: neutral framing, root causes, competing hypotheses, testable solutions, review and dissent; improve progress and resume guidance without weakening equal turns. |
| MR-012 | VALIDATE | [Private endorsements](INTENT.md#private-workshop-endorsements) stay on the reviewed wording. Test whether readers can distinguish inquiry from support and find withdrawal after a correction. Public endorsements remain outside the demo. |
| MR-013 | BUILD | V4-02 epistemic funnel: examine origin, incentives, assumptions, uncertainty, counterevidence and falsifiers; retain exact context and accessible list view. |
| MR-014 | BUILD | V4-03 permission-aware durable source disputes and underlying observation/dataset provenance; record reasons and appeals; distinct URLs do not prove independence. |
| MR-015 | BUILD | V4-04 correction propagation beyond direct local links only after privacy review; idempotent Inbox notices, cycles, multiple paths, revocation and fresh consent; never auto-rewrite conclusions. |
| MR-016 | BUILD | V4-05 richer forecast resolution, confidence, calibration and inconclusive outcomes; preserve original misses; no betting, prizes or voting advantage. |
| MR-017 | BUILD | V4-06 private credibility history refinement; optional consented public contribution history only after linkability/appeal review; no global score. |
| MR-018 | BUILD | V4-07 authorship disclosures and revision-level AI attribution; distinguish human statements from assistance without claiming reliable AI detection. |
| MR-019 | VALIDATE | Manual review and optional local source suggestions exist. Check missing evidence, objections and uncertainty with readers before expanding research assistance. Use only available edition sources. People choose the sources and approve the text. |
| MR-020 | BUILD | V4-10 institutional accountability: responsible body, actual authority, safeguards, owner, review date, retain/revise/repeat/stop; preserve missed targets and reopen with consent. |
| MR-021 | BUILD | Extend simulations beyond Last Bus and Seven Days with transparent assumptions, sensitivity tests, replayable results and workshop handoff; distinguish scenarios from predictions. |
| MR-022 | BUILD | Improve Explore, chronological Following, private bookmarks, interests, broad voluntary regions, actionable prompts, accessibility and explanation of why items appear. |
| MR-023 | VALIDATE | Test Circle membership, invitations, blocking, moderation and private reminders with independent participants. Check mute, report, appeal and Inbox behavior. Prevent unsolicited contact and inferred location. |
| MR-024 | VALIDATE | Rehearse opt-in collaboration on a published project edition. Check project notes, withdrawal, retention, reporting, blocking and operator workload before expanding private conversations. |
| MR-025 | RESEARCH | Seven Pillars as optional reasoning lenses; Neural Pollinator-style questions, revisions and source cards; evaluate against existing workshop rather than importing legacy complexity. |

## P1/P2 — Living library and resilient records
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-026 | BUILD | Expand issue catalogue from three fictional cases toward editorial target of 12 categories × 5 issues × 5 prompts (60 issues, 300 prompts); real content only after editorial and privacy approval. |
| MR-027 | BUILD | Each issue: affected groups, scope, baseline, evidence/method/limits, assumptions, root causes, institutions, alternatives, experiment, dissent and dated history. Verify source rights and review dates. |
| MR-028 | BUILD | Preserve immutable approved project/finding editions and their references in recoverable public archive; exclude private data; test independent restoration. |
| MR-029 | BUILD | Signed release key rotation/succession, separately authenticated checkpoints, withdrawal distribution, mirror maintenance and conflict handling. |
| MR-030 | RESEARCH | Founder-resistant independent hosting and governance; compare ordinary signed archives, distributed storage and optional ledger checkpoints on cost, privacy and recoverability. |

Editorial categories: Housing, Water, Healthcare, Education, Governance, Artificial intelligence, Environment, Justice, Food, Peace, Economics, Information. Preserve Energy and existing subscriptions. Prompts: who is affected; what evidence changes our view; alternative explanation; who can change the rule; what outcome changes the intervention.

## P1/P2 — Sentinel and infrastructure
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-031 | VALIDATE | Evaluate deterministic baseline and local Qwen on synthetic and controlled traffic: flash crowds, coordinated low-volume accounts, retries, provider outages, missed anomalies and false alerts. |
| MR-032 | RESEARCH | Sentinel training/evaluation corpus, held-out cases, versioned labels, replay and calibration; assess whether ML adds measurable value before fine-tuning. |
| MR-033 | BUILD | Dedicated read-only database role/view, bounded queues, separate service identities, validated schemas, local-only runtime and retention limits; no private text, votes or credentials. |
| MR-034 | BUILD | Layered ingress and DDoS resilience: payload limits, account/workshop/global budgets, cacheable public reads, separate admission/appeal capacity, optional AI shedding, draft preservation and fair restart. |
| MR-035 | RESEARCH | Time-limited reversible traffic responses with operator-approved policy, audit and appeal; no autonomous account sanctions or bot identity claims. |
| MR-036 | BUILD | Operational metrics, backup/restore drills, capacity and failure testing, monitoring and incident runbooks; measure actual performance rather than extrapolating local fixtures. |

## P2/P3 — Privacy, Midnight and cryptographic research
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-037 | VALIDATE | V3-04A–F archive checkpoint comparison: independent network reader, key custody, sequence/digest conflict, stale calls, recovery, metadata, latency and cost. Signed offline archive remains primary. |
| MR-038 | RESEARCH | HL-13/14 public Midnight testnet one-use speaking-turn demo: fixed fictional cohort, repeat/nonmember rejection, next round, receipt reconciliation and independent verifier. Separate approval before transactions. |
| MR-039 | RESEARCH | Optional app receipt binding and scoped nullifiers; compare offline credentials; test expiry, revocation, recovery, replay and linkability. No private content on chain. |
| MR-040 | PAUSED | V4-09 unique-human issuance and optional community credentials: credible independent issuer, duplicate resistance, accessible appeals, no KYC or biometric collection. Resume only by explicit decision. |
| MR-041 | RESEARCH | Selective disclosure, anonymous/pseudonymous communities and private communications; evaluate issuer trust, metadata leakage, moderation and recovery; no dual identity or mandatory wallet. |
| MR-042 | RESEARCH | Evaluate Passport/DIDs, confidential notifications and Nightstream as candidate concepts; verify actual capabilities and maturity before adoption; no dependency selected. |
| MR-043 | RESEARCH | Compare Turnstile, Privacy Pass, witnessed admission, synchronized attention windows, BrightID/Idena and other no-KYC approaches only when admission research resumes; distinguish friction from personhood. |
| MR-044 | BUILD | Post-quantum inventory and migration plan: hybrid TLS, standardized ML-KEM/ML-DSA/SLH-DSA, algorithm agility, downgrade prevention, key rotation, archival signature migration and data minimization. |
| MR-045 | VALIDATE | Independent PQ lab reproduction and production transport/storage review; no platform-wide quantum-security claim from isolated tests. |

## P2 — Pilot, governance and public presentation
| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-046 | BUILD | Define host governance, admission rules, independent appeals, consent/withdrawal, exit, funding and operator responsibilities; resolve open decisions before pilot. |
| MR-047 | PAUSED | HL-11 hosted pilot only after all [pilot gates](PILOT.md) pass and owner/host approve: proposed one host, one issue, up to 12 invited participants, four weeks, follow-up 30 days later. |
| MR-048 | BUILD | Pilot measurement plan: comprehension, access failures, unresolved appeals, privacy incidents, operator workload, correction and recovery outcomes; consented retrospective and stop/revise/repeat decision. |
| MR-049 | BUILD | Developer onboarding, reproducible demo, contribution issues, architecture diagrams, corpus maintenance, accessible screenshots and accurate README; no simulated community activity. |
| MR-050 | BUILD | HL-15 three-minute public-ready walkthrough: equal turns, minority objection, evidence correction, failed checks, independent receipts and limitations; prepare reproducibility notes. |
| MR-051 | PAUSED | Outreach sequence: release approved demo/recording, seek Midnight community reproduction, consider Ecosystem Catalog, then concise invitation to Charles Hoskinson for technical criticism. No affiliation or endorsement assumed; contact requires approval. |

## Deferred idea register — retain without committing
| ID | Idea | Boundary |
|---|---|---|
| MR-052 | Reputation-based pacing / likes-based turn acceleration / Light Score | Earlier brainstorm superseded by equal scoped turns and no popularity advantage. Do not implement without explicit policy reconsideration. |
| MR-053 | Global feed, unsolicited DMs, anonymous aliases/dual identity, legacy account migration | Outside first release; privacy and governance review required; preserve AgoraNet separately. |
| MR-054 | Tokens, fees, treasury, rewards, paid actions, tournaments, council seats | Outside current civic deliberation scope; no economic influence. |
| MR-055 | Matching algorithms and cross-instance voting | Deferred; evaluate only with explicit need, consent, security and governance. |
| MR-056 | Autonomous AI participants or moderators | Excluded from current human-authority design; advisory AI only. |
| MR-057 | Mandatory wallets and blockchain-dependent social features | Excluded; core workshop must work without chain, wallet or model. |

## V5 — Proof of Contribution and Founding Contributors Program (P2/P3)
Proposed 25 December 2026. Recognition for meaningful accepted contributions, not a financial bounty, equity grant or legal co-founder appointment. Start with GitHub and signed certificates; optional NFT and Midnight research follow only if useful. Public launch, issuance and transactions require separate approval.

| ID | Status | Work and acceptance evidence |
|---|---|---|
| MR-058 | BUILD | Publish proposed bounty issues linked to roadmap IDs, with scope, deliverables, acceptance tests, recognition tier, claim process and reviewer. Include engineering, security, research, infrastructure, design/accessibility, documentation, community and QA. Use responsible private vulnerability disclosure. |
| MR-059 | BUILD | Establish Founding Contributors Registry and transparent human review: submission, independent acceptance, conflict disclosure, duplicate-credit checks, shared credit, appeal and correction. Recognition follows accepted work, not account creation or popularity. Public attribution opt-in; pseudonyms allowed. |
| MR-060 | BUILD | Define four proposed tiers: Founding Contributor (meaningful accepted work), Founding Builder (multiple substantial contributions or major milestone), Founding Architect (foundational technical/research/design work), Founding Steward (exceptional sustained contribution). Publish objective criteria before awards; no automatic promotion or authority. |
| MR-061 | BUILD | Prototype signed, verifiable contribution certificates with Seed of Life branding, issuance reference, tier, approved evidence, expiry policy if needed, correction/revocation and recovery. No wallet required; test forged and duplicate certificates. |
| MR-062 | RESEARCH | Evaluate optional non-transferable founder NFT versus signed credential; prevent resale of earned recognition, consider key loss, account transfer, consent, metadata privacy, issuance cost and legal implications. No speculative value, mandatory wallet or public mint without approval. |
| MR-063 | RESEARCH | Midnight Proof of Contribution: demonstrate privately proving recognized tier and valid issuer/credential without disclosing legal identity, wallet history or full contribution history. Compare offline baseline; test revocation, linkability and replay; fictional local experiment first. |
| MR-064 | VALIDATE | Review program fairness, licensing, contributor consent, legal terminology, privacy, accessibility, reviewer workload and abuse resistance before launch. Pilot recognition on accepted contributions; measure usefulness without promising financial return. |

**Recognition boundaries:** Optional profile distinction, historical contributor credit, certificate/NFT and advisory invitations only. No equity, ownership, revenue rights, extra votes, speaking turns, evidence weight, moderation immunity or private-data access. Recognition is distinct from proof of unique humanity. This narrow non-financial recognition proposal does not reopen MR-054 economic rewards or MR-057 mandatory wallets.

**Example bounty:** HL-BOUNTY-001 (MR-002), independent archive recovery: maintain a separate copy, restore without founder assistance, detect missing/modified records, document reproducible results and obtain independent review. Proposed reward: Founding Builder recognition, subject to approved tier criteria.

**Dependencies:** MR-049 developer onboarding and MR-046 governance; MR-058–060 before MR-061; signed credential baseline before MR-062–063; MR-064 before public launch. No displacement of P0 readiness gates.

## Hoskinson inspiration traceability
[Integrity V1](INTEGRITY-V1.md) records the local participation audit, objection safeguards and repeat-citation exercise. Live checks and reader validation remain open.

The prior discussion of [Bots Bots Bots, AI Slop, and the Death of the Internet](https://www.youtube.com/watch?v=89_sG1ZQW2E) inspired the following HumanLand adaptations, not a claim of endorsement or a verbatim video transcript: human-only aspiration (MR-040/043), privacy-preserving credentials (MR-038–042), human/AI distinction (MR-018), epistemic funnel (MR-013), inquiry versus vouching (MR-012), provenance (MR-014), AI evidence research (MR-019), credibility history (MR-017), forecasts (MR-016), self-correcting governance (MR-015/020), durable records (MR-028–030/037), anonymous communities/private communications (MR-041/042). Keep these visible even where paused.

## Delivery order and change control
1. Follow [Stage 1](DELIVERY.md#stage-1) for recovery, reader checks and regression testing. Keep optional model experiments paused.
2. Resolve failures, then link discussions to specific public editions and check accessibility, privacy and correction handling.
3. Extend library preservation, institutional accountability and simulations; harden operations in parallel.
4. Evaluate Midnight only after independent offline baseline; no public transactions without approval.
5. Pilot only after independent gates and explicit approval; outreach separately approved.

For each MR item record owner, status, dependencies, exact commit, acceptance test, evidence, residual risk and decision date. Update the corpus when implementation changes and README when public claims change. Do not delete paused ideas; record superseding decisions. No task is complete merely because code exists.

## Source plans
- [Original HL-01–15 plan](HumanLand-Implementation-Plan-v1.1.md)
- [V2 community plan](HumanLand-Implementation-Plan-v2.md)
- [V3 living library](HumanLand-Implementation-Plan-v3.md)
- [V4 evidence and accountability](HumanLand-Implementation-Plan-v4.md)
- [Current review](REVIEW-STATUS.md), [readiness audit](V3-V4-READINESS.md), [pilot gates](PILOT.md)
- [Sentinel](SENTINEL.md), [Midnight archive](MIDNIGHT-ARCHIVE.md), [PQ research](POST-QUANTUM.md)
- Earlier founder discussions and prior-plan summaries supplement these sources; deferred brainstorms are not approved requirements.
