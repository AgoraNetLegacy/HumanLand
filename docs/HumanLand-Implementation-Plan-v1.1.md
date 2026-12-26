# HumanLand
## Product and engineering plan for repurposing AgoraNet v3

**Version 1.1 · 20 December 2026 · Planning baseline for the first build**  
**Working name** — HumanLand · **Audience** — Shawn, contributors and pilot hosts

> A community should be able to run a fair discussion about changing an institution, publish what it learned and continue the work even if the founder disappears.

The first community release should demonstrate this with **one working discussion hosted by someone other than Shawn**. A visitor can read the outcome without an account. A participant can see why they have a turn, challenge an unfair decision and verify that their objection survived publication. An independent host can install the same release and run the exercise with its own members.

**Roadmap update · 24 December 2026.** This document preserves the original baseline. Follow the [V2 community plan](HumanLand-Implementation-Plan-v2.md), [V3 living library and Living Ledger roadmap](HumanLand-Implementation-Plan-v3.md), [V4 evidence and accountability proposal](HumanLand-Implementation-Plan-v4.md) and [current implementation evidence](REVIEW-STATUS.md) for subsequent work. V3 extends HL-06 publication and HL-10 independent operation. A possible directory checkpoint on Midnight is separate from the HL-13 and HL-14 private speaking-turn experiment.

**Start coding with [HL-01 through HL-04](#build).** They deliver a local workshop with a real turn limit using fictional members. No verification vendor, wallet, token or public deployment is needed to test that interaction. This document proposes the work. It does not record a completed implementation.

**What changed in 1.1** — Midnight has a dedicated testnet milestone. [HL-13 through HL-15](#midnight) take the equal-turn rule from the first local workshop to an independently repeatable demonstration. The [outreach plan](#outreach) aims to earn technical feedback from Charles Hoskinson and Midnight builders. Production adoption depends on the evidence. No outreach, deployment or partnership is assumed.

### Contents

1. [Mission, decisions and release boundaries](#mission)
2. [The workshop people will use](#workshop)
3. [Human membership without KYC](#membership)
4. [Participation, moderation and AI](#participation)
5. [What to take from AgoraNet](#reuse)
6. [Application structure and data contracts](#architecture)
7. [Trust, open source and independent operation](#trust)
8. [Implementation backlog and first coding session](#build)
9. [Tests and release gates](#tests)
10. [Distribution and the first community trial](#distribution)
11. [Open decisions and evidence](#decisions)

<a id="mission"></a>

## 1. Mission, decisions and release boundaries

HumanLand is an open-source civic discussion platform for people who want to understand why institutions fail and design better ones. It gives each admitted membership a limited, equal opportunity to contribute. Participants build an evidence record, examine rival explanations, propose changes and return to see what happened.

The first adoption problem is trust. Someone with no connection to the founder should be able to assess the rules, inspect the software, run a workshop and keep the resulting public record. Every promise should have a visible check or an explicit limit.

### Decisions and proposals

**Discussion and decision rights.** Useful discussion can proceed before a universal uniqueness solution exists. Evaluate each claim by its reasoning, sources, counterexamples and uncertainty. Preserve individual observations and dissent even when the wording matches. Repetition and agreement add no automatic authority. Keep the current membership limits to manage attention and workload. Do not infer independent review, popular consent or one-person-one-vote from a count of accounts. [Implementation and limits](IDEAS-AND-INFLUENCE.md).

| Standing | What it means for the build |
|---|---|
| Shawn’s direction | Open source, human participants, no KYC, no dual personas, structured first-principles deliberation, selective reuse of AgoraNet and minimal reliance on the founder. |
| Recommended baseline | Separate application and database. One durable pseudonym per admitted member on an instance. Public reading, enclosed working drafts, equal turns, human approval and a portable public record. |
| Proposed pilot settings | One independent host, 20–30 invited people, one institutional question, one proposal and one response per person per round, a 24-hour challenge window and a follow-up after 30 days. All are adjustable experiments. |
| Unresolved | Open enrolment method, biometric policy beyond the pilot, final branding, host governance, operational funding, remote participation options and which features will use Midnight in production. |

**Human-only is a rule about authority.** Only admitted people can submit, challenge, vote or approve a decision. A credential cannot establish who composed every sentence, whether a member handed over an account or whether participants coordinated elsewhere. Publish what the enrolment method actually establishes. Never advertise a guarantee of zero bots.

### Three levels of release

| Release | Who participates | What the release can demonstrate |
|---|---|---|
| Local demonstration | Synthetic members in a private development environment | The workshop flow, equal turns, evidence, objections and publication. No claim of human verification. |
| Hosted pilot | People admitted to a named, bounded cohort under a published procedure | One allowance per admitted membership within that cohort. Organizers still carry responsibility for admission. |
| Open participation | Members admitted under a separately evaluated no-KYC policy | Only the level of uniqueness, coverage and recovery supported by documented evidence. Publish limitations by issuer and instance. |

**Outside the first release** — legacy account migration, Alias creation, a global feed, direct messages, economic rewards, paid actions, token balances, tournaments, matching algorithms, global reputation, council seats, autonomous AI participants, mandatory wallets and cross-instance voting. Preserve the original project so those experiments remain available independently.

<a id="workshop"></a>

## 2. The workshop people will use

### The first screen

Open on a concrete question rather than an identity ceremony. Show the current phase, its objective, the latest accepted finding, unresolved objections and the action a member can take. A visitor can inspect public material and the host’s rules before joining. A returning member sees any saved draft, whether a turn remains and when the next opportunity opens.

Use four destinations in the initial interface.

| Destination | Primary job |
|---|---|
| **Questions** | Find an active question, see who hosts it and understand the participation rules. |
| **Workshop** | Review the current phase, contribute evidence, answer an objection and follow progress. Enforce membership on the server. |
| **Record** | Read approved findings, minority reports, revisions and follow-up commitments. Download a public copy. |
| **Verify** | Inspect the release, enrolment policy, operator powers, rule changes, moderation process and export checks. |

Offer a text-first, mobile-friendly interface. Make the entire flow usable with a keyboard. Label controls and states in words, display deadlines in local time with a time zone, and warn before private material becomes public. Allow drafting during a wait. Notify members once when a new turn opens, with an opt-out and no private text in external alerts.

### Open a Chamber

Reuse the Neural Pollinator’s three framing fields. Ask **what are we solving, what do we need to know, and how will we know we succeeded?** Add who is affected and why this question warrants attention. Keep a visible revision history. Before opening, the creator may edit the frame. Once members join, a material change needs a recorded proposal and review.

The Seven Pillars supply optional perspectives on values. The Seven Lenses supply prompts. The First Principles phases below determine the order of play. Members should be able to complete the process without learning the original vocabulary.

### Worked example · A municipal commitment

**Question** — How should a council report a public commitment when several institutions share the authority and funding to deliver it?

| Phase | Prompt and connection to AgoraNet | Evidence of completion |
|---|---|---|
| 1. Define | What should a resident be able to understand? *Essence* | A bounded question, affected people and a measurable definition of success. |
| 2. Establish evidence | What was promised and who had authority to act? | Dated source cards, context, disputed claims and known gaps. Record firsthand accounts as such. |
| 3. Trace causes | Why is delivery hard to establish? *Causation* | At least one explanation and an alternative or an explicit gap. State what would distinguish them. |
| 4. Challenge assumptions | Who is missing? Which constraint might be avoidable? *Identity and Unveiling* | Strongest objection, affected perspectives, accepted assumptions and remaining uncertainty. |
| 5. Propose changes | What could the institution actually change? *Method* | Options tied to causes, responsible actors, dependencies, costs and likely side effects. Separate immediate relief from prevention. |
| 6. Evaluate | What would count as improvement or failure? *Boundary* | A comparison against the same criteria, a small trial and conditions for revising or stopping it. |
| 7. Publish and revisit | Who checks the result later? *Flow* | Reviewed proposal, evidence, unresolved objections, any vote, an owner and a review date. |

**Example turn.** A member says a commitment was abandoned. Another supplies minutes showing that council approved its share and a separate grant remains pending. The facilitator records the approval, the missing grant decision and what evidence could settle the remaining question. The group proposes a public dependency field for each commitment. At follow-up, an uninvolved resident tries to identify who can act next. This is a fictional example, suitable for the demo dataset.

### How a phase ends

1. A facilitator links a proposed finding to the evidence and accounts for each substantive objection. The group can record several competing explanations.
2. A different member reviews the finding against the completion criteria. During the challenge window, members can point to missing evidence, misrepresentation or a procedural error without spending a speaking turn.
3. A material challenge returns the draft for revision. The reviewer records why each challenge was accepted, answered, deferred or preserved as dissent. Repeated identical challenges do not reset the clock automatically.
4. When the review is complete, the server records the approved version, reviewers, reasons and rule version. The next phase opens from that snapshot. If review stalls, disclose the delay and reassign the reviewer or pause. Silence never counts as consent.
5. New evidence can reopen a finding. Preserve the previous version, flag dependent conclusions for review and record the new round explicitly. Opening a branch does not grant additional turns.

**Publication is a separate action.** Compose a public finding from cleared material. Preview it exactly as a visitor will see it. Exclude private contributions, author details and membership lists unless specifically approved for publication. Preserve dissent through a consented summary or a notice of unresolved disagreement. Never turn a private thread into a public transcript by changing a visibility flag.

<a id="membership"></a>

## 3. Human membership without KYC

### What to build and what to evaluate

Build the rules that grant and limit participation. Keep the method for proving eligibility replaceable. The [repository specification](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/docs/PROOF_OF_HUMANITY_SPEC.md#L38-L82) already separates the issuer, the holder and the verifier. Its [rollout plan](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/docs/PROOF_OF_HUMANITY_IMPLEMENTATION_PLAN.md#L35-L81) proposes an interface for different providers. Adapt it for one membership and make the no-KYC constraint apply to the provider as well as HumanLand.

| Question | Required distinction |
|---|---|
| Was a person involved? | A challenge or supervised admission can supply evidence of interaction. It does not establish uniqueness. |
| Has this person enrolled already? | The admission process must explain the population and period over which it checks duplicates. A new wallet, email or handle is insufficient. |
| Does the member still control access? | Authenticate account access separately. Sensitive actions may require renewed confirmation. No login method by itself proves one person has only one account. |
| Has the member already acted? | A single-use marker or database constraint enforces a specific allowance. It only works across credentials recognized as the same membership. |
| Who is responsible for this contribution? | A member explicitly stands behind a submission. A declaration of human authorship is a separate claim. |

### Proposed pilot admission

- The independent host publishes the scope, eligibility criteria, expiry, process for objections and what organizers will learn. Ask for no government ID, legal name, biometric scan, wallet or payment.
- For a local pilot, two organizers supervise one session. Give each attendee one randomly distributed, single-use invitation. Reconcile total attendees, invitations issued, redeemed and cancelled. Keep identities and invitation codes out of the public report.
- On redemption, create one membership and one public pseudonym. Use a standard authentication library, with a second access method or recovery codes. Keep access credentials separate from the participation record. Store only what is needed to verify redemption and enforce the allowance.
- Disclose that organizers could collude, someone could transfer a code, and a single organized event excludes some people. Offer an accessible way to challenge exclusion. Run a separate remote trial before combining participant pools. A remote trial should not silently expand the first ballot.
- A host can pause admission and investigate discrepancies. Freeze consequential votes while the count is contested. Keep public reading and local drafting available. Record the resolution and any rerun.

### Research track for open enrolment

Evaluate at least two approaches with the same acceptance criteria. Start with [in-person proof of personhood](https://bford.info/pub/net/sybil-abs/) and [relationship-based verification](https://www.brightid.org/faq). Consider independently operated credential services only after reviewing their actual requirements and coverage. Exclude services that require KYC, including through an intermediary. A non-biometric pilot is the recommended starting point.

| Measure | Evidence to collect before expanding access |
|---|---|
| Duplicate resistance | Controlled tests of repeated enrolment, reissuance, multiple devices, multiple communities and coordination between endorsers. Document the scope of the result. |
| Access and fairness | Completion time, drop-off, wrongful rejection, appeal outcomes and participation without a smartphone, local event or existing social network. |
| Privacy | Who sees what, retention, deletion, correlation across topics, issuer dependence, recovery and whether an independent reviewer can verify the claims. |
| Ongoing control | Expiry, revocation, credential transfer, recovery after loss, issuer outage, and notification or appeal when access is challenged. |
| Operability | Cost per member, latency, geographic reach, independent hosting, continuity if a provider disappears and an exit plan. |

**Selection rule.** A method fails the no-KYC requirement if ordinary participation depends on legal-name or government-document verification. If evidence for uniqueness is weak, name the narrower assurance and keep voting limited to the cohort. Do not add together votes from multiple verification providers or independent hosts without a defensible way to detect overlapping memberships.

### Credential lifecycle

Separate enrolment, authentication, verification refresh and authorization. Suggested provider operations are `beginEnrollment`, `verifyEnrollment`, `beginRefresh`, `verifyRefresh` and `checkStatus`. Return a limited result with method, issuer version, scope, expiry and decision. Keep provider payloads, reusable global identifiers and verification secrets out of public records and logs.

- **Recovery** restores access to the existing member. Retire previous credentials and sessions. Preserve spent turns, ballots, restrictions and appeals. If continuity cannot be established, pause and review instead of creating a replacement membership automatically.
- **Outage** preserves read access and drafts. An action requiring fresh proof waits for a retry. Record extensions and give affected participants an equal opportunity to respond.
- **Migration** requires explicit opt-in and fresh admission. Do not import AgoraNet people, stitch together former personas or treat interim credentials as independently verified.
- **Single-pseudonym tradeoff** means readers may correlate contributions across topics. Explain this before enrolment. A blind review may hide names from reviewers during a round, but it cannot promise anonymity.

**Midnight is a planned testnet integration. Identus remains a candidate for the credential layer.** The [Identus demonstration](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/scripts/chain/identus-loop.ts#L115-L123) simulates recovery using a known subject commitment. The [Midnight contract](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/infra/midnight/contract/nullifier.compact#L34-L70) demonstrates scoped spending. Evaluate these components against the simpler database approach for privacy, independent verification, mobile usability, latency and operational burden. Neither component establishes unique humans on its own. Keep discussion text, credentials and personal information off public ledgers.

<a id="midnight"></a>

### Midnight demonstration · One private speaking turn

**The question for Charles Hoskinson and Midnight builders** — Can participants check that a host applied the same speaking limit to each eligible member without publishing the membership list or the discussion on-chain?

Use the earlier contract as a starting point. Build a direct testnet demonstration of one initial contribution per eligible test membership per round. Give the response its own allowance. Start with a fixed, fictional cohort. No real user data, real-value assets or mainnet deployment. The pilot remains usable independently of this experiment.

| Demonstration step | Evidence an independent reviewer should see |
|---|---|
| Freeze the rules | Publish a versioned rule, the test network, contract address, source revision, round identifier and a privacy-reviewed commitment to the eligible test group. Document who admitted members and who controls changes. |
| Admit a contribution | Show that the contract checks membership in the admitted group and accepts the first use of a turn. A marker scoped to this workshop, phase, round and type of turn must be tied to the admitted membership. A user-provided secret alone cannot establish eligibility. |
| Enforce the boundary | A second use of the same turn is rejected, including from another tab or branch. An unadmitted test credential is rejected. A different member can still participate. A new authorized round grants a new allowance. |
| Connect the proof to the discussion | Keep text off-chain. Link an approved test contribution to its receipt in a way reviewers can check without revealing a reusable person ID. Verify the mapping between confirmed receipts and counted contributions. A host could otherwise display extra posts or omit valid ones. |
| Test failure and recovery | Interrupt the application after a testnet confirmation. Reconcile the same receipt on restart without a second charge, turn or post. Mark discrepancies for review and pause the affected round if reconciliation fails. |
| Hand it to a second operator | Give a volunteer the repository, fictional data, verifier, network references and expected counts. Ask them to reproduce the result and identify exactly what they still must trust. |

**Two transaction paths.** Keep the existing single database transaction rule for local workshops. For a Midnight workshop, save a private pending contribution, request a proof, wait for the chosen network’s confirmation policy and reconcile the result into the application. Use a stable request ID and enforce one confirmed receipt per accepted turn. Do not imply that database and blockchain writes commit atomically. A network interruption must never silently switch the workshop to database-only verification.

**What the demonstration would establish.** At best it shows one accepted action per eligible test membership in a defined round under stated assumptions. A separate admission process must establish human uniqueness. The proof cannot establish human authorship, eliminate collusion, force a host to include every submission or establish secret-ballot security. Review wallet addresses, fee payments, timing and public metadata for linkability. Publish what the observer and host each learn. Do not call the demo anonymous unless that claim has been evaluated independently.

**Production decision.** Compare the same exercise with the database version. Measure independent detectability of discrepancies, proof latency, completion rate on mobile, cost per action, user steps, recovery and operational burden. If the trial adds too much friction for routine replies, evaluate Midnight for a narrower purpose such as a consequential ballot or a verifiable record of phase approvals. Keep private voting as a separately reviewed milestone. Do not present a turn receipt as proof of a correct vote tally.

<a id="participation"></a>

## 4. Participation, moderation and AI

### A turn worth waiting for

Start each round with one primary contribution and one response per eligible member. A response must reference another contribution, a claim or an open question. Members can pass without holding up others. Collect primary contributions over a common window and reveal them together to reduce the advantage of posting first. Open responses after reveal. The first pilot should use equal allowances regardless of likes, standing or tenure.

| Action | Rule for the first release |
|---|---|
| Contribute | Choose evidence, explanation, objection, proposal or test as appropriate to the phase. State the claim and why it matters. Cite an external claim or mark the evidence gap. |
| Respond | Identify the point at issue and explain what would change the conclusion. Preserve independent evidence even when claims overlap. |
| Revise | Save private drafts freely. Allow edits to a submitted contribution before reveal with version history. After reveal, append a correction that cannot silently replace the original. |
| Challenge or appeal | Use a separate, bounded process. A spent turn cannot prevent an appeal. Group repeated complaints and allow review of a mistaken merge. |
| Vote | Use only for an explicit preference or decision. Count one eligible membership per ballot. Hide interim tallies and publish the electorate definition, totals and limits. Voting cannot determine whether a factual claim is true. |

Later experiments may lengthen waits for repeated, adjudicated abuse. Publish the rule and expiry, show the reason and permit appeal. Never award extra votes or shorter waits for agreeing with a majority. For a larger workshop, cap admissions before opening a round or divide it into groups with a published reconciliation process. Avoid making the fastest submitters the only people heard.

### Human authority

Members may use assistive tools for translation, accessibility, research or drafting under the host’s published policy. For the first pilot, require members to review and personally submit their work and disclose substantial generated content. No autonomous accounts or unattended posting. No AI privileges to vote, close phases, approve admission, resolve appeals or publish findings.

Start with AI disabled. Later, an optional assistant may suggest missing sources, point out duplicate claims or draft a summary for human approval. Label its output, show evidence links and keep the original material available for correction. Do not transmit private drafts to an outside model by default. If the model is unavailable, the workshop must still function.

### Moderation with reasons

1. Invite the author to repair an unclear or abusive contribution when safe. Criticism, dissent and failure to persuade are legitimate.
2. For threats, targeted harassment or exposed private information, restrict visibility promptly and refer to a human reviewer. Never reproduce harmful personal data in the audit record.
3. A reviewer cites a published rule, evidence, action, duration and route of appeal. Another reviewer hears the appeal. Require recusal for conflicts, including those involving the host.
4. Publish a redacted disposition and correction history. Where too few independent people are available, pause the disputed decision and disclose the limitation.

### Resilience under load

Keep public records separately cacheable. Apply payload limits, request budgets and bounded queues before external calls or expensive verification. Enforce both per-member and workshop-wide budgets. Keep admission attempts, appeals and submissions from exhausting each other’s capacity. Under pressure, suspend optional summaries and defer new enrolments before slowing admitted participants. If writes must pause, preserve drafts, freeze deadlines and announce a fair restart. Test restoration from backups on a clean host.

<a id="reuse"></a>

## 5. What to take from AgoraNet

**Source baseline** — [AgoraNetLegacy/agoranetv3-platform at a724100](https://github.com/AgoraNetLegacy/agoranetv3-platform/tree/a724100ebd9da3d43f14b5986538f5b0b37426ba). The earlier owner address resolves to this repository. Use the pinned revision to reproduce the review. Review subsequent upstream changes explicitly before importing them.

Build HumanLand in a separate repository and fresh database. Port small pieces with their tests. A full fork would bring registration grants, per-profile voting, dual-token workshop fees, face switching and treasury logic into the first release. The existing [registration](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/identity.ts#L87-L128), [Chamber creation](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/chambers.ts#L287-L342), [posting](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/discussions.ts#L338-L434) and [ballot](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/polls.ts#L375-L432) functions show why removing the payment screens alone would leave those dependencies in place.

| AgoraNet source | Reuse in HumanLand | Required change or test |
|---|---|---|
| [Seven Lenses](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/canon.ts#L7-L27) | Plain-language prompts and optional example questions | Keep the question library independent of workflow state. No required values questionnaire. |
| [Chamber framing](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/chambers.ts#L225-L271) and [edits](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/chambers.ts#L388-L433) | Three required fields, prior versions, membership and workshop visibility | Remove fees, owner-only control of approved findings and tournament eligibility. Test redaction of private material. |
| [Source cards](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/discussions.ts#L436-L471) and [post history](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/prisma/schema.prisma#L831-L888) | Citations, evidence type, vouching and revisions | Link claims to supporting or conflicting sources. Keep original and corrected text distinct. |
| [Profiles](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/prisma/schema.prisma#L59-L128) and [parking](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/parking.ts#L50-L156) | Stable handle and sanction state | Replace the two-face model, linked sessions and pillar locks with one membership. Keep authentication separate. |
| [Gate transaction](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/gate.ts#L174-L238) and [scope uniqueness](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/prisma/schema.prisma#L476-L482) | One-use semantics and atomic writes | Use a stable entitlement per round. Reject cross-branch reuse. Keep the actual provider independent. |
| [Polls](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/polls.ts#L388-L466) and [gate tests](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/gate.test.ts#L73-L111) | Ballot validation, duplicate rejection and delayed tally | Change per-profile voting to membership-based eligibility. Remove costs and rewards. Rewrite the test that intentionally permits two faces. |
| [Posting limits](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/rateLimit.ts#L30-L55), [defaults](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/rails.ts#L716-L722) and [inbox](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/notifications.ts#L16-L42) | Burst protection and aggregated reminders | Separate traffic limits from deliberation turns. Send one reminder per opportunity. |
| [Consent](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/consent.ts#L25-L46), [appeals](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/moderation.ts#L1179-L1245) and [ledger](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/ledger.ts#L43-L78) | Versioned acknowledgments, review pattern, public corrections | Rebuild for a small host, using a public event allowlist. No private content, membership IDs or credential data. |
| [Circles](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/circles.ts#L594-L642) and [matching roadmap](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/docs/MATCHING_FOUNDATION_PROGRESS.md#L134-L149) | Volunteer ownership and later evidence of action | Begin with an owner and follow-up date. A co-signature is testimony. Automated matching remains future work. |

**Do not copy** old service credentials, member data, production configuration, brand assets, hosted infrastructure or treasury balances. For every adapted file, record upstream path, revision, licence notices, edits and replacement tests in a provenance register. Use reviewable commits so other contributors can follow each change.

<a id="architecture"></a>

## 6. Application structure and data contracts

**Proposed starting stack** — TypeScript, Next.js, Prisma, PostgreSQL and Vitest, consistent with the [existing project](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/package.json#L1-L95). Use a single deployable application and a single PostgreSQL database for initial development, testing and hosting. This keeps transaction behaviour consistent. Pin supported versions and commit the lockfile when implementation begins. Supply a local development setup and a documented container-based installation. Keep the core logic independent of UI and hosting vendors.

### Responsibilities

| Module | Owns | Does not decide |
|---|---|---|
| Membership | Admission method, credential status, sessions, recovery and eligibility | Whether an argument is correct |
| Deliberation | Workshop state, phases, rounds, claims, responses and challenges | Legal identity, credential issuance or model selection |
| Participation | Permission checks, remaining turns, ballot eligibility and idempotent writes | Ideological alignment or popularity |
| Review | Phase approvals, moderation decisions, appeals and conflicts | Changes to rules already applied to a concluded round |
| Publication | Consent checks, public versions, corrections, exports and follow-up | Membership secrets or access to unapproved drafts |
| Operations | Release metadata, host configuration, backups, alerts and queue limits | Undisclosed extra votes, turns or administrative shortcuts |

Start with modules inside one codebase. Extract a reusable verification library or discussion engine only when a second application needs it. Keep the identity provider, AI helper, notification delivery and public record storage behind replaceable interfaces.

### Minimum data model

Names are proposals for a fresh schema. Public IDs and private database keys serve different purposes.

| Records | Essential properties and constraints |
|---|---|
| `Membership`, `Account`, `AccessCredential` | One account per membership per instance. Unique normalized handle. Multiple login methods can recover the same membership. No alias table. |
| `Admission`, `Invitation`, `VerificationStatus` | Method, assurance, cohort or issuer scope, expiry, revocation and a minimized duplicate check. Redeem a token once. Keep secret material out of public records. |
| `Workshop`, `FrameRevision`, `WorkshopMember` | Public question, private working frame, version, eligibility snapshot, roles and consent version. One membership row per workshop participant. |
| `PhaseRun`, `Round`, `TurnUse` | Active phase, revision, open and close times, rule version and one use per member, round and contribution type. Each round belongs to exactly one phase run and workshop. |
| `Contribution`, `Revision`, `Claim`, `Source`, `ClaimSource` | Content, author, parent, contribution type, revision history, source provenance and whether the source supports, disputes or contextualizes the claim. |
| `Objection`, `PhaseDecision`, `Review` | Target version, supporting reason, disposition, reviewer, conflict check, challenge deadline and reopening history. |
| `Poll`, `BallotUse`, `Ballot` | Frozen eligibility rules, one use per membership and poll, eligible count, choices and close time. Separate participation checks from ballot contents. Do not promise ballot secrecy from the operator without independent validation. |
| `ModerationCase`, `Appeal`, `Consent` | Cited rule, affected member, restricted evidence, time limit, decision, independent review and consent scope. |
| `FindingVersion`, `PublicEvent`, `FollowUp` | Approved text, consented sources, dissent, publication date, superseded version, next review date and outcome. Public exports use only these approved fields. |
| `Notification`, `OutboxEvent` | Event key, recipient, delivery state and bounded retries. Deduplicate so a retry never sends extra turn notifications. |

### Rules that must hold under concurrency

**Posting.** Derive the acting membership from the authenticated session. Read the current phase, round, membership eligibility, restrictions and deadline on the server. Within one database transaction, confirm the round is still open, reserve the appropriate turn, write the contribution and enqueue the notification. If one write fails, all roll back. A retry of the same request returns the previous result. A different request using an already spent turn receives an explanation and the next opportunity.

**Voting.** Freeze the electorate and voting rules at opening. Use a distinct allowance for the poll. Commit the ballot and its use together. Return only the member’s own participation status while the vote is open. Publish aggregate counts after closing, including turnout, abstentions where collected and the outcome rule. A restricted tally is weaker than an independently verifiable secret ballot.

**Closing.** Compare the expected phase version with the current version, lock the transition against concurrent submissions and check unresolved challenges. Only one close operation can advance the workshop. A late post must receive an explicit rejection with its draft preserved. Corrections always create another version.

**Publication.** Build the public object from an allowlist, preview it, obtain the required approvals and save a snapshot. Public readers, search, exports and notifications must never query unfiltered working tables. Treat citations as untrusted links. Avoid automatic server-side link fetching in the first release.

<a id="trust"></a>

## 7. Trust, open source and independent operation

The project succeeds when a community can judge a release, challenge an operator and continue its own work. Publishing the code is the first step. Make the remaining trust assumptions visible on the **Verify** page.

| Visitor’s question | Evidence to ship | Remaining trust |
|---|---|---|
| Which software is this? | Source link, commit, release digest, build instructions, dependency lockfile and visible configuration affecting decisions | A server can misreport its version. Independent builds help assess an artifact. They cannot alone prove what a remote server runs. |
| Who can admit members? | Admission policy, cohort size, aggregate counts, exclusions and appeal procedure | Pilot organizers may collude or make errors. Never describe the host as independent of its own admission decisions. |
| Could someone rewrite an outcome? | Numbered versions, changes with reasons, previous digest, downloadable snapshots and copies held by the community | A host can replace an entire local history. An outside copy provides a comparison point. Hashes cannot establish that the content was true. |
| Who moderates the founder? | Published powers, conflict rules, separate appeals and redacted administrative actions | A server administrator has technical access beyond ordinary application permissions. Disclose it and limit access. |
| Can we leave? | Versioned JSON and readable Markdown exports, importer or independent reader, deployment guide and a restore exercise | An export preserves the released record. It does not automatically carry membership guarantees or private identities across hosts. |

### Open-source release checklist

- [ ] Default to `AGPL-3.0-only` for a derivative build. Preserve applicable copyright, licence and modification notices. Offer the corresponding source for the release to network users. Review [the project licence](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/LICENSE#L540-L552), [package metadata](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/package.json#L1-L14) and [name and mark policy](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/TRADEMARKS.md) before publication. Use original HumanLand branding.
- [ ] Include a README with quick start, fictional demo, screenshots, limitations, contribution guide, code of conduct, governance, private security reporting process, privacy notice, threat model and data-retention schedule.
- [ ] Document local setup, migrations, configuration, backup, restoration, upgrades and rollback. Keep a clean example configuration with invented values. Scan release contents and history for secrets and personal data.
- [ ] Give every release a public change log, dependency inventory and test results. Publish build instructions and artifact digests. Claim reproducibility only after an independent rebuild matches.
- [ ] Ship a public export with schema version, workshop question, phase decisions, evidence links, objections, ballot totals if used, published revisions, review dates and a manifest of file digests. Provide a check that runs offline without contacting Shawn.
- [ ] Demonstrate a clean install and recovery by a second operator who has no access to the founder’s accounts. Document the steps where they needed help and remove those dependencies.

### Privacy and governance defaults

Collect only what the current feature needs. Explain that the host may observe IP addresses, timing, writing style and stored drafts. Disable third-party tracking by default. Keep raw invitation codes, authentication material, private contributions and provider payloads out of the public ledger, analytics and application logs. Document retention separately for drafts, expired invitations, operational logs, backups and public records. Agree on deletion and redaction rules before collecting real participant data.

Issue rule changes as versioned proposals with a reason, review and effective date. Record emergency pauses, their scope and expiry. Never silently change the outcome rules of a running poll. Publish a process for contested decisions and for handing over maintenance if the founder leaves.

**Later federation.** Start with compatible public exports and independent hosting. Add optional sharing of published findings before considering cross-host membership. Different communities may use different assurance policies. Never imply one person globally merely because two instances run compatible code.

<a id="build"></a>

## 8. Implementation backlog and first coding session

Complete each row with reviewable code, tests and a short decision note. The identifiers below are proposed work items. No GitHub issues or branches have been created.

| ID | Depends on | Deliverable | Acceptance check |
|---|---|---|---|
| HL-01 | — | Separate repository, pinned toolchain, database migrations, continuous integration and fictional seed data | A clean checkout starts locally with no vendor credentials. Production configuration rejects the demo admission method. |
| HL-02 | HL-01 | One membership, one handle, workshop roles, public reader and server-side access checks | Reader sees public material only. Alice, Ben and Casey have separate test memberships. No Alias, wallet or balance is needed. |
| HL-03 | HL-02 | Chamber creation, three required answers, revision history and first phase | Empty answers fail. The seeded council question shows the current objective, deadline and remaining turn. |
| HL-04 | HL-03 | First atomic turn and response with draft preservation | Two simultaneous submissions consume one turn. Ben still has his. A failed save permits retry. A new branch does not reset the allowance. |
| HL-05 | HL-04 | All seven phases, claim cards, sources, counterarguments, challenges and review | A reviewer can return a draft, preserve dissent, reopen a finding and inspect prior versions. |
| HL-06 | HL-05 | Safe public finding, correction history, exports, offline checks and follow-up | An outsider can read and validate a published result while private draft markers remain absent. |
| HL-07 | HL-02 | Replaceable admission interface, pilot codes, access recovery and revocation | Redemption is single-use. Recovery keeps the same membership, sanctions and allowances. No customer identity checks. |
| HL-08 | HL-04, HL-07 | Moderation, independent appeals, traffic limits, reminders and outage handling | A member can appeal with no turns left. Excess load keeps public reading available. A rejected check has a retry route. |
| HL-09 | HL-05, HL-07 | Optional single-choice poll with frozen eligibility and hidden interim counts | One membership casts once across devices. Invalid, late or duplicated submissions do not alter totals. Omit this feature from pilots without votes. |
| HL-10 | HL-06, HL-08 | Verify page, source offer, deployment package, backup and independent restore | A second host runs the demonstration, exports a record and restores the service without founder assistance. |
| HL-11 | HL-10 | Hosted workshop, debrief and public retrospective | Participants review the finding, dissent is preserved and the follow-up meeting is scheduled. Include HL-09 only if the pilot votes. |
| HL-12 | HL-07 | No-KYC provider comparison and independent evaluation | Written tradeoffs and test results justify the proposed assurance. Keep enrolment bounded if the evidence is insufficient. |
| HL-13 | HL-04 | Midnight testnet demonstration using a fixed fictional cohort and a versioned eligibility rule | First use succeeds, repeat and nonmember attempts fail, a peer can participate, and the next round opens correctly. Record the exact testnet and contract revision. |
| HL-14 | HL-06, HL-13 | Receipt reconciliation, independent verifier, recovery test and privacy review | An outside reviewer reproduces results, notices an altered fixture and records what remains dependent on the operator. The released example contains no private material. |
| HL-15 | HL-14 | Short public-ready walkthrough, reproducibility notes, outreach draft and invitation to review | The evidence and limitations can be understood in three minutes. Publication and contact are separate owner decisions. |

### First coding session

**Goal** — In a fresh local application, Alice opens a council workshop, Ben submits a sourced contribution and Casey responds with a challenge. A second primary contribution from Ben is refused without losing his draft. No external service is involved.

1. Leave AgoraNet untouched. Start a new working tree with a provenance register and a short record of the single-membership decision. Use this plan as the initial backlog.
2. Create migrations for membership, workshop, member role, frame revision, phase run, round, turn use, contribution, source and revision. Seed three synthetic members, one reader and one workshop.
3. Write the duplicate-turn, transaction-rollback, authorization and cross-branch tests before building the form. Use the real development database for race tests.
4. Adapt Chamber framing and source validation. Show the question, current phase, remaining turn, editor and the next opening. For the demo only, use an explicit fixture control to move from submission to response.
5. Run the demo twice from a clean database. Record the commands, tests, limitations and upstream files used. End the session with an independently repeatable local demonstration.

**Stop point for the first slice** — no production deployment, live issuer, AI provider, token integration or federation is necessary. The next slice starts when a reviewer can see the turn rule working and inspect the tests.

<a id="tests"></a>

## 9. Tests and release gates

The earlier AgoraNet review ran 15 isolated checks using selected functions with simulated storage and fee dependencies. Those checks documented the existing behaviour. They do not validate HumanLand, real transactions, external issuers or production hosting. Preserve useful fixtures from [identity](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/identity.test.ts#L45-L108), [Chambers](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/chambers.test.ts#L420-L504), [discussions](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/discussions.test.ts#L45-L125), [voting](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/polls.test.ts#L74-L165) and [transaction handling](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/gate.test.ts#L159-L208). Replace tests that encode dual voting or payment requirements.

| Scenario | Expected result |
|---|---|
| Two requests redeem the same invitation | One admission succeeds. The other receives a neutral retry or recovery message. |
| Two sessions submit concurrently or replay a saved request | One contribution is committed. A genuine retry returns its result. No extra notifications. |
| One member changes handle, device or discussion branch | No new primary turn, vote or membership is issued. |
| A write fails after eligibility is checked | No orphan turn or ballot use remains. A retry can succeed. |
| A submission races phase closure | Either it belongs to the approved snapshot or the writer sees a refusal and keeps the draft. |
| An objection is unpopular or challenges the host | Its status and reason remain visible. The host cannot hear their own appeal through the normal workflow. |
| Two contributions sound similar but cite different evidence | Both sources survive grouping. An incorrect merge can be reversed and explained. |
| A test draft contains a unique private marker | The marker is absent from public pages, search, exports, logs, notifications and analytics. |
| A verification service times out or a credential is revoked | Affected actions wait or are denied as appropriate. No silent fallback to a weaker mode. |
| Several admitted members submit at once | Queue capacity is bounded, unused turns remain available and interrupted deadlines are handled consistently. |
| A published export is changed | The independent reader detects a mismatch against the original manifest held by another operator. |
| The founding operator is unavailable | A second host installs, runs and restores a workshop using documented procedures and the released source. |

**Midnight showcase gate** — complete HL-13 and HL-14 before presenting integration results. Run the checker from another machine, disclose unsuccessful cases and confirm that every figure in the demo matches the released evidence. Keep this separate from approval for live users or mainnet.

**Local demo gate** — repeatable setup, passing permission and turn tests, and clear fictional data labels.

**Real pilot gate** — admission procedure published, accessible onboarding tested, reviewer and backup reviewer named, privacy and retention notice approved, restore rehearsed, exports checked, no unresolved critical data-exposure or vote-integrity problem. If ballots are absent, disable voting explicitly.

**Open enrolment gate** — document the selected assurance method, coverage and limitations. Test recovery, appeals, repeat enrolment, revocation, accessibility and operation independently. Publish limitations and unresolved risks. Do not expand a claim beyond what the trial supports.

<a id="distribution"></a>

## 10. Distribution and the first community trial

**Offer an existing community one better meeting.** A neighbourhood group, student association or civic organization can bring a question and its own participants. HumanLand supplies the process, a public record and a way to follow up. Members should get value before anyone asks them to create a permanent account or join a wider network.

### Two demonstrations

1. **Public demo with fictional data** — Use the municipal commitment example. Include conflicting interpretations, one corrected claim and a minority view. Provide a three-minute walkthrough, a sample export and a link to the exact code.
2. **Community pilot** — Let the host choose a real, bounded question. A suitable first question for a technically interested group is “How should a community limit duplicate voices without asking members for government ID?” Publish the limits of the admission method being used to discuss it. Participation in this trial does not establish broad public consent.

### Suggested pilot sequence

| When | Host and participant activity | What to retain |
|---|---|---|
| Before opening | Choose the question, independent reviewers and follow-up owner. Publish participation and privacy rules. Rehearse admission and recovery. | Public brief, criteria, declared conflicts and release version |
| Opening | Admit the cohort, demonstrate turns and collect framing corrections. | Aggregate counts and an approved question |
| During the rounds | Invite evidence and alternative explanations. Ask explicitly for missing perspectives. Reassign reviewers if needed. | Reviewed findings, disagreement and unresolved gaps |
| At close | Preview and approve public material. Let the host and an independent participant download separate copies. | Public report, export, correction route and review date |
| After 30 days | Check whether anyone acted, whether the proposed test worked and what must be reopened. | Follow-up note and a public list of product changes |

### What success looks like

Track aggregate counts with denominators and a short voluntary survey. Do not collect political profiles or publish small-group breakdowns that could identify individuals. Treat the following as proposed trial targets, not evidence of current performance.

| Question | First trial target or decision |
|---|---|
| Can others operate it? | One outside host completes setup and export without founder-only accounts. Record where help was needed. |
| Can people participate? | Report invited, admitted, first contribution, completion and drop-off counts. Ask non-completers what prevented them from taking part. |
| Did the process treat dissent fairly? | Ask everyone whether the final record represents their reasoning. Privately invite people who disagreed to identify omissions. Review every material omission. |
| Can readers use the result? | Ask five uninvolved readers to identify the decision, strongest objection, owner and next check. Aim for four successful readers. |
| Did the controls work? | No duplicate committed turns or votes in the tested scenarios, and no private marker in public outputs. A failure pauses expansion. |
| Is there a reason to return? | At least one documented follow-up, and a host willing to run a second workshop or explain why they would decline. |

Publish a short retrospective with the release, process, participant totals, what failed, what changed and a second workshop template. Let communities adopt the template and host it themselves. Prioritize the next release according to observed obstacles. Do not introduce a federation service to solve a problem a portable report can already solve.

<a id="outreach"></a>

### Earning a technical review from Charles Hoskinson

The [transcript of Hoskinson’s June 15 discussion, Discord, Part 3](https://thehosksaid.com/video/cjNnqPvGGiw?q=ecosystem) connects structured governance conversations with the possibility of porting open-source voting systems to Midnight. The [Midnight Request for Startups](https://midnight.network/request-for-start-ups) includes private voting for DAOs. HumanLand asks a related question about equal participation before a vote. This is an opportunity for technical feedback. It implies no affiliation, endorsement or commitment to review.

**Opening question for the filmed workshop** — How should a community decide whether a proposal is ready for a vote when a minority says evidence is missing?

| Time | What to show |
|---|---|
| 0–30 seconds | Show the question, the equal-turn rule and the limited test group. Explain what a host could decide unilaterally in a conventional forum. |
| 30–90 seconds | Show Alice’s first contribution and the independent testnet receipt. Attempt a second primary turn. Show that Ben can still submit an objection using his own allowance. |
| 90–135 seconds | A facilitator revises the proposed finding. Ben’s objection stays visible in the approved public result, with the private conversation kept separate. |
| 135–180 seconds | A second operator checks the receipts against the released example. Show which facts remain unproven. Invite criticism of the admission and verification design. |

**Proposed sequence after Shawn approves publication**

1. Release the source, one-command demonstration, independent check, short recording and one-page description of the trust assumptions. Include the failure cases. Reuse the earlier AgoraNet brief as background only.
2. Ask for technical review in the [Midnight Ecosystem forum](https://forum.midnight.network/c/ecosystem/7). Seek one independent maintainer willing to reproduce the result. Address feedback publicly, including any failed checks.
3. Once there is a working application, review the [Midnight Ecosystem Catalog](https://midnight.network/ecosystem-catalog) submission criteria and consider applying. Treat acceptance and attention as uncertain.
4. Send one concise invitation to Charles through an appropriate public channel after approval. Lead with the demonstration and one specific question. Link to the independent reproduction. Avoid repeated tagging or suggesting an endorsement.

**Draft invitation for use only after successful reproduction**

> Charles, your discussion about structured governance and private voting on Midnight raised a question for me. Could a community verify equal speaking turns before the vote, without putting the debate on-chain?
>
> We built an open-source HumanLand testnet demo with a fixed test group. A second host reproduced the check. The open question is how to admit unique humans without KYC.
>
> Would you be willing to challenge our admission model or point us to a Midnight builder who would? The three-minute demo and reproduction steps are linked below.

Add the actual recording, pinned source revision and independent report before sending. If the test has not succeeded, describe the open problem instead. Success for this effort is an independent review that improves the design, whether or not Charles responds.

<a id="decisions"></a>

## 11. Open decisions and evidence

### Decision register

| Question | Starting assumption | Revisit when |
|---|---|---|
| Is HumanLand the final name? | Working title with distinct branding | Before public launch |
| How much AI assistance should be permitted? | Human submission and accountability, disclosed substantial assistance, no built-in AI for the demo | Before publishing pilot rules |
| How do we admit remote members without KYC? | Separate trials with comparable evaluation criteria | Before combining cohorts or enabling open sign-up |
| Which identifiers must survive recovery? | One private membership record with replaceable login methods | Before implementing a live issuer or accepting former memberships |
| Who can change the rules? | Named host team, published proposals, conflicts disclosed and independent appeals | Before the first real workshop and after each pilot |
| Where should Midnight be used in production? | Build the testnet turn demonstration and compare it with the local workflow | After an independent reproduction, privacy review and usability measurements |
| How is hosting funded? | Host-provided infrastructure, no paid influence | When measured hosting or support costs require a funding decision |
| When should communities connect? | Exchange public findings first | When two independent hosts request interoperability and define the trust boundary |

### Source and review notes

This plan consolidates *First Principles Discussion Platform v2*, the supplied AgoraNet v3 design collection, *HumanLand — AgoraNet Review*, *HumanLand Code Review* and the subsequent discussion about founder trust and distribution. Earlier material remains useful background. HumanLand’s single-profile and no-KYC requirements take priority over conflicting legacy assumptions.

The repository links are pinned to `a724100ebd9da3d43f14b5986538f5b0b37426ba`. Review the [implementation plan](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/docs/PROOF_OF_HUMANITY_IMPLEMENTATION_PLAN.md#L3-L33) alongside [the disclosure used by the application](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/disclosures.ts#L51-L77). They differ on how confidently the current system can describe unique participation. Make the demo, pilot and open-enrolment labels part of automated copy tests.

Useful references for the implementation team include the [personhood credentials research paper](https://arxiv.org/abs/2408.07892), [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and the [definition of reproducible builds](https://reproducible-builds.org/docs/definition/). These inform the proposed checks. No external provider has been selected.

**First independent demonstration** — A person who has never met Shawn can start the application, see an equal turn enforced, challenge a conclusion and take away a readable account of what happened. That is the first demonstration worth sharing.
