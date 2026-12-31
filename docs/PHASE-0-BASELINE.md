# Phase 0 | World Challenges integration baseline

Captured for the local fictional demo, 29 December 2026. This record describes the pre-expansion state. No production clearance or independent security sign-off is implied.

## Reproduce the reference

| Reference | Evidence |
|---|---|
| Demo parent | [b2c1dd9](https://github.com/AgoraNetLegacy/HumanLand/commit/b2c1dd954eda30423838cd9a7754200f36273172) · [Checks 52213483019](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52213483019) · 5 successful jobs |
| Main | [9a0dae6](https://github.com/AgoraNetLegacy/HumanLand/commit/9a0dae6d5acc0f83f54e0090958549afe7430025) · [Checks 52196501529](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52196501529) succeeded. Demo was 209 commits ahead and one behind. File comparison stopped at 300 paths. Keep main integration separate. |
| Product guidance | [PR 36](https://github.com/AgoraNetLegacy/HumanLand/pull/36) open at inspection, head 263d01cfdc747a36f4a9380159d9350d1a3ace0f, one commit and 19 files over demo. [Checks 52215043123](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52215043123) succeeded. Recheck categories, navigation, workshop panel and browser journeys when combining. Product FAQs remain distinct from deferred personal help and support. |
| Application | Node 22.24.0 in the parent test job, 48 migrations, lockfile Git blob 83759f50ffa1f9d6720d6be9a640745541035722, Prisma schema Git blob d0e3206eff3e64f6cca9feef9534f06d4cfc3946 |
| Parent evidence | [Test job](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/52213483019/job/161462604540) passed 480 tests in 71 files, typecheck, build, upgrade, production guard, Chrome assurance, legacy workshop and cohort restore. Separate jobs passed for Sentinel, container, Midnight and post-quantum lab. These results apply to the parent only. |

Use disposable databases, fictional members and the checked-in [workflow](../.github/workflows/ci.yml) for the isolated jobs. Never point a seed, restore or browser trial at a working demo. Run npm ci and npm run db:generate, then npx vitest run tests/phase-zero.test.ts for the new pure checks. Follow the full CI job for integration and browser tests. No changes to feature code, policy, workflows or migrations are required.

## Discovery fixtures

[Regression tests](../tests/phase-zero.test.ts) pin the following baseline. Preserve the old fixture when adding content. Review any intended differences and test old and new versions separately.

- 15 categories, 124 distinct question anchors, nine alias targets, four evidence labels, three local pilots and 12 related inquiry edges. The crisis question is still under Crime & public safety. Preserve its old anchor when restructuring.
- Empty case search returns Water, Housing, Governance in order. “locked gate” returns Water only. “zzznomatch” returns no prompts or cases. Check Vancouver, British Columbia, Canada in the housing question.
- Test filter shape, invalid extra fields, a Coastal water filter and Water edition 5. This exercises pure functions. It does not exercise saving in PostgreSQL.
- Three bundled fictional cases, 12 editions, sorted public directory digest `ce2d2389dd13948980c3a4524c9bdfde8cda86370d71b068d37164131b9a420e`. Regenerate from the pinned parent with preview, packDirectory and checkDownload. The bundled snapshot excludes later database corrections and private material. Preserve a separate disposable snapshot before any migration.

## Route and action register

Scope covers the existing discovery surfaces and adjacent workflows likely to be reused. The entries below record the controls observed in source. Contract decisions and opportunity publishing have no authorization inferred from this list.

All POST rows refer to app/api/demo. Each uses the configured origin and checkOrigin, bounded JSON input and lab request budgets. Except for admission, these routes charge workshop ingress before scoped budgets. Handlers use the lab session cookie and dispatch errors through errorResponse. Failures may consume request budget. Tests should check the protected business state separately. Do not record tokens, private drafts, contact data, health interests or individual votes in test evidence.

| Surface and source | Actor, action, target and transaction | Output, failure and regression check |
|---|---|---|
| GET /challenges · app/challenges/page.tsx | Demo readers, including guests. Categories, practice cards and case directory share the page. Published library is projected with indexIssue. Place is scoped to the browser session. | Public cards and examples. Keep update/unavailable notices, demo guard, anchors and empty state. Test guest and member separately. |
| GET /challenges/archive, /offline and /[id]/download · lib/issues/download.ts and individual route | Demo readers. Published editions only. Sorted projected histories for JSON and HTML, single known issue and one validated edition for a file. No membership write. | Check snapshot equality, unavailable archive, malformed edition 404 and size refusal for oversized bundles. No saved preferences or review drafts. |
| POST explore · lib/explore-home.ts | Workshop budget. Active account and matching handle under session lock in communityTransaction. Save/clear filters or pin/unpin a published version. Compare revision and upsert LabExplorePreference. | Private preferences with a new revision. Exercise two tabs, stale revision 409, invalid filters, clear and pin persistence. No fresh participation proof for preferences. |
| POST passkey · lib/passkey-lab.ts | Admission budget. Registration, login and recovery start/finish have distinct state. Session creation and revocation belong to authentication operations. Activation and invitations require their own membership rules. | Test wrong account, cancellation, logout and recovery with fictional credentials. A new session does not submit a pending draft. Never reuse a login as a vote. |
| POST account-workshops · lib/account-workshop-lab.ts | Workshop/checkpoint/review budget by action. Submit validates handle, workshop, round and request ID. submitContribution rechecks actor in its transaction and consumes due proof with the turn. The schedule follows membership. | First turn, timed and pressure checks, scheduled alternatives, one accepted turn, replay, expired session and draft recovery. The receipt approves a turn, not authorship of its wording. |
| Same route, polls and decisions · lib/decision-policy.ts and lib/decision-check.ts | Vote has its own scoped check. Explicit listed workshop decisions use requireDecision with member, workshop, area and input. Revalidate membership, role, scope and current object at write. | Verify choice, expiry, double submit and session changes against committed records. Test mandatory provider failure and no vote. A passkey demonstrates credential control only. |
| POST issue-reviews · lib/issues/review.ts | Review budget. Issue advisory transaction lock, locked active session, latest published head, author/reviewer/publisher roles, revision and digest confirmation. LabIssueReview updates precede LabIssueEdition publication. | Private review result until publication. Verify stale base, hold, revision, wrong role and duplicate publish. Digest confirmation is distinct from fresh passkey approval. |
| POST evidence-review · lib/investigations/review.ts | Review budget. Active account in communityTransaction. Author saves/sends/withdraws, assigned reviewer decides. Status-conditional LabEvidenceProposal write, target, block and active-pair checks on handoff. | Private result. Test changed status, changed target, revoked reviewer and blocked pair. Never expose draft or decision reasoning through discovery. |
| POST projects · lib/institution-projects.ts | Workshop budget or review for safety actions. Check active handle and workshop access, lock workshop, recheck session and member in communityTransaction. requireDecision covers the listed project actions only. | Success acknowledgement. Test unauthorized access, changed edition, volunteer withdrawal and consent. Reassess listing roles and visibility before reuse. |
| POST circles · lib/circles.ts | Workshop or review budget. Locked session and active account in communityTransaction. Validate topic, ownership and action-specific membership. | No-store response. Test private saves, blocked peers, membership changes and reporting. Keep public counts independent of private state. |

### Policy boundary

Read lib/participation-assurance.ts, lib/decision-policy.ts and docs/PARTICIPATION-CHECKPOINTS.md together. Preserve the initial and 15-minute passkey rules, membership allowance of zero through six further unchecked contributions, the account pressure rule, fresh vote checks and configured combined checks. A new action name does not automatically enter the protected decision lists. Inventory each future write and require a direct server test before enabling it. Retain accessible reporting, appeal and withdrawal.

### Remaining evidence and responsibilities

- Engineering owns baseline reproduction, database assertions and regression triage. Check the new branch’s CI independently. For mobile use the 390 × 844 assurance walkthrough. Repeat in-place sign-in and cancellation and the separate private draft save/reopen flow. Record run IDs and any flake without hiding failed attempts. Capture redacted screenshots on fictional data only.
- The parent job logged preservation after reauthentication and cancellation, scheduled checks, a separate vote and private draft handoff. An earlier intermittent draft report remains unconfirmed. No live Turnstile or physical authenticator result is inferred from a software browser.
- Shawn confirmed Compassion, Justice, Freedom, Unity, Harmony, Hope and Progress. Editorial review owns the definitions and assignment rationale. No values are attached to member profiles. Keep all tagging, category expansion, contracts and opportunities out of this baseline.
- Independent review remains unassigned. Before release, verify live provider behavior, device accessibility and recovery, and review each future consequential handler separately. Preserve the current public enrollment boundary. Roll back this baseline by reverting its tests and documentation only.
