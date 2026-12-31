# HumanLand delivery plan

30 December 2026 · [Tested development baseline](REVIEW-STATUS.md) · [Master roadmap](HumanLand-Master-Roadmap.md)

**Released on 30 December 2026.** [Explore](https://humanland.org/) is public and read-only. The [deployment guide](EXPLORE-PREVIEW.md) covers verification and rollback. The tasks below still apply to the full application.

**Current priority — protect the local demo.** Start with T-01. Use a disposable copy for testing. Report the revision, steps, expected and observed results, and any retries. A successful software check cannot establish that a person understood a choice.

Each T identifier tracks a task or decision. MR identifiers retain the original backlog. The [evidence table](#local-evidence) records 44 tested parts across both lists. Some share tests. Independent review, live services and public enrollment require separate decisions.

## Stage 1

**Protect and test the baseline**

| ID | Work | Next check or decision |
|---|---|---|
| T-01 | Protect the last good state | Verify a private backup by restoring it separately. Upgrade a fresh duplicate and compare accounts, workshops and contributions. Never upload the database or settings. |
| T-02 | Simplify branches | PR #46 merged into `main`. Use `main` for contributions and review remaining branches for unique changes. Preserve security reporting and require explicit release approval. Keep recovery branches until their unique work is accounted for. |
| T-03 | Phase 0 baseline | Open an earlier archive, check aliases and saved filters, and repeat draft recovery after reload. Record intermittent failures and retries. |
| T-04 | Seven foundational Circles | Navigate the seven value Circles by phone and keyboard. Verify that choosing a value neither joins a group nor edits a profile. |
| T-11 | Independent proposals | Rehearse two authors publishing different proposals from one finding. Keep an objection open, withdraw a draft and reopen the source to check that publication pauses. |
| T-20 | Human authorization across actions | Check the [decision policy](../lib/decision-policy.ts) against consequential writes. Extend browser coverage to proposal retraction and withdrawal. Test recovery, outages, physical passkeys and configured Turnstile separately. |

## Stage 2

**Follow one exact proposal**

| ID | Work | Next check or decision |
|---|---|---|
| T-05 | Find work by values or topic | Combine multiple values with topic, location and evidence filters. Check counts for private material before extending filters to projects and proposal editions. |
| T-06 | Review value assignments | Record the reason and revision behind each value assignment. Let readers challenge a tag and retain competing interpretations. |
| T-12 | Discuss an exact edition | The [current link](../app/contracts/page.tsx) carries the broad question. Link to the exact public edition and original terms. Show alternatives and later changes without rewriting earlier debates or disclosing private feedback. |
| T-13 | Protect community authority | Ask a reader who can adopt a proposal. Keep that decision with the affected community. Publication, objections and silence confer no mandate. |
| T-14 | Publication safety and corrections | Before wider sharing, test reporting, privacy holds, independent review, appeal and correction or withdrawal notices across links, downloads and mirrors. |
| T-19 | Product help and onboarding | Test first sign-in and recovery without coaching. Ask readers to find a proposal, explain who can publish it and locate the original evidence. |

## Stage 3

**Trace one public problem from evidence to review**

| ID | Work | Next check or decision |
|---|---|---|
| T-07 | Mental Health and Wellbeing | Compare public, private and community care access using dated evidence and explicit gaps. |
| T-08 | Addiction prevention and recovery | Distinguish treatment capacity from actual starts, transitions and recovery outcomes. |
| T-09 | Institutional conflicts of interest | Identify who benefits, who bears harm, who can act and what evidence would challenge the explanation. |
| T-10 | Gambling and public revenue | Trace one dated B.C. transfer to a service. Compare disclosure, current funding and a transition plan. Keep the shortfall hypothetical and household harm separate. |

## Stage 4

**Decide whether a pilot is viable**

| ID | Work | Next check or decision |
|---|---|---|
| T-21 | Operating cost and hosting | Compare desktop and managed hosting using measured demand, power, availability, bandwidth, backup and operator costs. Set a ceiling and fallback before selecting a host. |

## Stage 5

**Consider a reviewed directory**

| ID | Work | Next check or decision |
|---|---|---|
| T-15 | Opportunities directory | After publication safeguards pass, test a small directory of reviewed fictional opportunities. |
| T-16 | Opportunity submissions | After the directory proves useful, test submission ownership, authorization, human review, expiry and withdrawal. |

## On hold

| ID | Work | Next check or decision |
|---|---|---|
| T-17 | External review package | Defer external briefing and outreach until independent readers have reviewed the demo and outreach is approved. |
| T-18 | Personal support matching | Keep personal support matching and case intake outside product Help. Revisit only with safeguarding, privacy and moderation plans. |

## Local evidence

Each row describes the part exercised in the local demo. Use the [original backlog](HumanLand-Master-Roadmap.md) or the stages above for the remaining work. The links follow the revision you are reading. For a fixed reference, use the [baseline tree](https://github.com/AgoraNetLegacy/HumanLand/tree/562c04efd999aa0839f4daa076818637474f6703).

| ID | What the local check covers | Evidence |
|---|---|---|
| MR-001 | Local setup checks, database upgrade guards and demo recovery | [demo-setup](../tests/demo-setup.test.ts) · [demo-readiness](../tests/demo-readiness.test.ts) · [community-db](../tests/community-db.test.ts) · [membership-db](../tests/membership-db.test.ts) |
| MR-002 | Offline recovery of permitted public issue history after simulated mirror loss | [issue-recovery](../tests/issue-recovery.test.ts) |
| MR-003 | Guest housing example and two-earner rent calculation | [housing-sample](../tests/housing-sample.test.ts) · [rent-calculation](../tests/rent-calculation.test.ts) |
| MR-004 | Direct correction preview and preservation of the earlier citation | [correction-impact](../tests/correction-impact.test.ts) |
| MR-005 | Local model assessment interface and fallback checks | [llama-server](../tests/llama-server.test.ts) |
| MR-006 | Passkey registration, sign-in, scoped presence and fictional recovery | [passkey-lab](../tests/passkey-lab.test.ts) · [passkey-presence](../tests/passkey-presence.test.ts) · [recovery-lab](../tests/recovery-lab.test.ts) |
| MR-007 | Private initial turns and separation of workshop drafts | [visibility](../tests/visibility.test.ts) · [workshop-drafts](../tests/workshop-drafts.test.ts) |
| MR-008 | Independent moderation, appeals and pending status if a reviewer is revoked | [account-workshop-lab](../tests/account-workshop-lab.test.ts) |
| MR-009 | Production guard for local demo pages and writes | [test-production-guard](../scripts/test-production-guard.mjs) |
| MR-011 | Seven workshop phases, controlled turns, objections and reopening | [workshop](../tests/workshop.test.ts) · [workshop-guidance](../tests/workshop-guidance.test.ts) · [discussion-coach](../tests/discussion-coach.test.ts) · [account-workshop-lab](../tests/account-workshop-lab.test.ts) |
| MR-012 | Private endorsements tied to the reviewed version, including correction and withdrawal | [intent](../tests/intent.test.ts) · [test-endorsement-browser](../scripts/test-endorsement-browser.mjs) |
| MR-013 | Claim examination, reasoning links, idea map and competing evidence | [claim-examination](../tests/claim-examination.test.ts) · [claim-review](../tests/claim-review.test.ts) · [reasoning](../tests/reasoning.test.ts) · [idea-map](../tests/idea-map.test.ts) |
| MR-014 | Source origins, repeated citations and minority evidence visibility | [source-provenance](../tests/source-provenance.test.ts) · [workshop-origins](../tests/workshop-origins.test.ts) · [amplification](../tests/amplification.test.ts) · [round-repetition](../tests/round-repetition.test.ts) · [finding-evidence](../tests/finding-evidence.test.ts) |
| MR-015 | Private correction notices, review requests and linked correction trails | [correction-requests](../tests/correction-requests.test.ts) · [correction-trails](../tests/correction-trails.test.ts) |
| MR-016 | Locked project forecasts, retained misses and disputed results | [project-forecast](../tests/project-forecast.test.ts) |
| MR-017 | Consent and access checks for private workshop history | [private-history](../tests/private-history.test.ts) |
| MR-018 | Writing assistance disclosures and checks against altered sources | [assistance](../tests/assistance.test.ts) |
| MR-019 | Private evidence submission, assignment, reviewer feedback and revision | [evidence-review](../tests/evidence-review.test.ts) · [test-evidence-review-browser](../scripts/test-evidence-review-browser.mjs) |
| MR-020 | Institution project plans, reviewed results, response and reopening | [account-workshop-lab](../tests/account-workshop-lab.test.ts) · [test-passkey-browser](../scripts/test-passkey-browser.mjs) |
| MR-021 | Last Bus and Seven Days simulation workflows and workshop replay | [last-bus](../tests/last-bus.test.ts) · [simulations](../tests/simulations.test.ts) · [trial-replay](../tests/trial-replay.test.ts) |
| MR-022 | Explore filters, contribution paths and profiles with selective sharing | [explore](../tests/explore.test.ts) · [contribution-paths](../tests/contribution-paths.test.ts) · [test-profile-browser](../scripts/test-profile-browser.mjs) |
| MR-023 | Community Circles, invitation consent, stewardship and moderation | [circles](../tests/circles.test.ts) · [stewardship](../tests/stewardship.test.ts) · [test-stewardship-browser](../scripts/test-stewardship-browser.mjs) |
| MR-024 | Opt-in collaboration on a published project edition | [project-collaboration](../tests/project-collaboration.test.ts) |
| MR-026 | Searchable topic catalogue, editable prompts and geographic selection | [world-categories](../tests/world-categories.test.ts) · [challenge-place](../tests/challenge-place.test.ts) |
| MR-027 | Dated evidence links, local guides and twelve shared practice investigations | [challenge-evidence](../tests/challenge-evidence.test.ts) · [local-investigations](../tests/local-investigations.test.ts) · [shared-investigations](../tests/shared-investigations.test.ts) |
| MR-028 | Issue editions, publication review, saved directory and finding verification | [issue-library](../tests/issue-library.test.ts) · [issue-review](../tests/issue-review.test.ts) · [issue-directory](../tests/issue-directory.test.ts) · [public-record](../tests/public-record.test.ts) · [finding-summary](../tests/finding-summary.test.ts) |
| MR-029 | Signed checkpoint, mirror repair and clean-reader comparison | [signed-mirror](../tests/signed-mirror.test.ts) |
| MR-031 | Read-only Sentinel monitoring, pressure signals and synthetic comparisons | [sentinel](../tests/sentinel.test.ts) · [sentinel-pressure](../tests/sentinel-pressure.test.ts) · [sentinel-patterns](../tests/sentinel-patterns.test.ts) · [sentinel-benchmark](../tests/sentinel-benchmark.test.ts) · [sentinel-study](../tests/sentinel-study.test.ts) |
| MR-032 | Blinded synthetic evaluations and paired model instructions | [sentinel-blind](../tests/sentinel-blind.test.ts) · [sentinel-comparison](../tests/sentinel-comparison.test.ts) · [sentinel-brief](../tests/sentinel-brief.test.ts) |
| MR-034 | Local request size and traffic budgets | [request-body](../tests/request-body.test.ts) · [lab-request-budget](../tests/lab-request-budget.test.ts) |
| MR-038 | Verification of saved fictional Midnight devnet evidence | [midnight-evidence](../tests/midnight-evidence.test.ts) |
| MR-043 | Fictional invitation redemption, registration limits and admission exercises | [bounded-registration](../tests/bounded-registration.test.ts) · [invitation-lab](../tests/invitation-lab.test.ts) · [humanity-demo](../tests/humanity-demo.test.ts) |
| T-01 | Upgrade and reseed preservation on a disposable database | [test-upgrade](../scripts/test-upgrade.mjs) |
| T-03 | Original prompt identifiers, aliases and baseline regression checks | [phase-zero](../tests/phase-zero.test.ts) |
| T-04 | Seven value Circles, topic associations and explanations | [values](../tests/values.test.ts) |
| T-05 | Multiple-value matching across categories while keeping topic preferences separate | [values](../tests/values.test.ts) |
| T-07 | Mental health topic links with continuity of the earlier crisis question | [accountability](../tests/accountability.test.ts) · [world-categories](../tests/world-categories.test.ts) |
| T-08 | Addiction and recovery topics, treatment access and dated source references | [accountability](../tests/accountability.test.ts) · [world-categories](../tests/world-categories.test.ts) |
| T-09 | Challenge connections, decision-maker analysis and scoped review handoff | [dependencies](../tests/dependencies.test.ts) · [connections](../tests/connections.test.ts) |
| T-10 | B.C. gambling distribution reconciliation and hypothetical shortfall calculations with compact and exact amounts | [accountability](../tests/accountability.test.ts) · [figures](../tests/figures.test.ts) |
| T-11 | Independent proposals, cancelled publication, one approved revision, private feedback and archived drafts | [contracts](../tests/contracts.test.ts) · [check-contracts-browser](../scripts/check-contracts-browser.mjs) · [test-contracts-assurance](../scripts/test-contracts-assurance.mjs) |
| T-13 | Publication despite unresolved feedback without creating an adoption ballot | [contracts](../tests/contracts.test.ts) · [check-contracts-browser](../scripts/check-contracts-browser.mjs) |
| T-19 | Product Help centre, source-linked answers and optional local suggestions | [help](../tests/help.test.ts) |
| T-20 | Scoped participation checks and protected decisions, including frozen poll eligibility and duplicate-vote prevention | [participation-assurance](../tests/participation-assurance.test.ts) · [participation-checkpoints](../tests/participation-checkpoints.test.ts) · [account-workshop-lab](../tests/account-workshop-lab.test.ts) · [contracts](../tests/contracts.test.ts) · [test-contracts-assurance](../scripts/test-contracts-assurance.mjs) · [test-assurance-browser](../scripts/test-assurance-browser.mjs) |
