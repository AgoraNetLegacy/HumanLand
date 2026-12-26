# ![HumanLand — Seed of Life](docs/images/humanland-wordmark.svg)

**Reclaiming the digital space for humanity.**

*Human by design. Open by principle. Constructive by purpose.*

HumanLand is a free, open-source platform being built to create a **human-only digital space** for first-principles thinking, collective intelligence and constructive problem-solving. We want people, not autonomous bots or AI agents, to shape discussions and decisions about the problems we share.

Built for understanding rather than engagement. Evidence rather than popularity. Solutions rather than endless arguments.

[Try the demo](#quick-start) · [What sets us apart](#what-sets-humanland-apart) · [Human-only by design](#human-only-by-design) · [Contribute](#build-with-us) · [Master roadmap](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Master-Roadmap.md)

**Project status:** Local development prototype with fictional data. Public code review welcome. Human-only participation is our design objective, not a demonstrated guarantee of bot exclusion. Hosted testing and real enrollment remain on hold.

**License:** [AGPL-3.0-only](LICENSE). The current application runs from [`work/passkey-lab`](https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab); the default branch contains older application code.

## Why HumanLand matters

Online discussion can be distorted by automated accounts, coordinated repetition and incentives that reward attention rather than understanding. Generative AI makes it easier to produce convincing content at scale. Meanwhile, communities face difficult problems that require careful reasoning, cooperation and the willingness to revise decisions.

HumanLand explores a different model: protect human participation, organize disagreement into constructive inquiry, investigate underlying causes and preserve an inspectable record of what people learned. A community should be able to change its mind and show its work.

## What sets HumanLand apart

| Design principle | How HumanLand approaches it |
| --- | --- |
| Human-only participation | Ongoing human-presence assurance, not just account registration; no autonomous bot or AI participant seats. |
| Privacy without mandatory KYC | No required government ID or wallet. Human participation is the goal; one person per account is not a prerequisite. |
| First-principles thinking | Define the problem, examine assumptions and root causes before proposing interventions. |
| Structured collective intelligence | Seven-phase workshops, scoped turns, evidence, objections and explicit publication consent rather than unrestricted posting. |
| Evidence over popularity | Repeated claims do not create independent evidence; polls express preferences rather than establish truth. |
| Institutional accountability | Testable proposals, forecasts, observed outcomes, responsible bodies and traceable corrections. |
| Human-controlled AI | Optional research and writing assistance; no AI vote, final appeal or autonomous sanction authority. |
| Open-source transparency | Inspectable rules, reproducible experiments and research into independent operation and verifiable records. |

## Human-only by design

Our goal is to establish that humans are participating, not to establish their legal identity or require every human to hold only one account. Authentication alone cannot prevent an account from being handed to automation.

**What exists today:**

- Passkeys, bounded invitations and scoped participation limits.
- Optional randomized workshop checkpoints selecting approximately one quarter of member-rounds, with a configured puzzle, Cloudflare Turnstile or passkey provider.
- Server-side Turnstile token validation in the localhost integration; real configured keys are required.
- Fresh scoped checks for major polls and server-side challenge expiry.
- [Sentinel](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL.md) aggregate traffic monitoring, deterministic controls and optional advisory AI.

**What we intend to strengthen:** Mandatory randomized participation checks, unpredictable selection between Turnstile and stronger human-verification puzzles, additional checks for consequential or suspicious activity, session integrity, accessible alternatives and independent adversarial evaluation. This layered policy is proposed, not yet implemented as a platform-wide requirement.

**What we do not claim:** Passkeys establish credential control, simple arithmetic puzzles are readily automated, and Turnstile is a bot-resistance mechanism rather than proof of physical humanity. Neither the current controls nor the proposed architecture establish a guarantee of zero bots. Unique-human issuance research remains paused.

See [participation checkpoints](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PASSKEY-PRESENCE.md), [checkpoint implementation](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/lib/participation-checkpoints.ts) and [current readiness](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md).

## What HumanLand can do

The following capabilities are documented in the active local prototype. They are not claims of production readiness.

| Capability | Explore the implementation |
| --- | --- |
| Structured deliberation | Seven-phase workshops, scoped turns, grouped claims, evidence, dissent and explicit publication consent. [Deliberation](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/IDEAS-AND-INFLUENCE.md) |
| Community discovery | Explore, World challenges, Circles, chronological following, private bookmarks and Inbox. [Demo guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md) |
| Living evidence library | Fictional Water, Housing and Governance histories, earlier editions, corrections and offline readers. [Verification walkthrough](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#check-a-saved-issue-edition-locally) |
| Evidence and accountability | Examine claims, investigate shared source origins, preview direct correction dependencies and review affected projects. [Source origins](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/WORKSHOP-ORIGINS.md) · [Correction reviews](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/CORRECTION-REVIEWS.md) |
| Institutional responses | Record whether to retain, revise, repeat or stop an intervention, who follows up and when. [Institutional responses](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/INSTITUTIONAL-RESPONSES.md) |
| Forecasts and private history | Compare private forecasts with observed outcomes and revisit personal contributions without a global reputation score. [Forecasts](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PROJECT-FORECASTS.md) · [Private history](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PRIVATE-HISTORY.md) |
| Interactive simulations | Compare fictional transit and repair-reporting plans, inspect assumptions and bring replayable comparisons into workshops. [Simulations](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SIMULATIONS.md) |
| Research assistance | Edition-aware source selection, objections, downloadable notes and optional local Qwen assistance with human confirmation. [Research notes](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/RESEARCH-NOTES.md) |
| Authorship transparency | Revision-level writing disclosures and retained AI suggestions; labels are self-reported, not verified AI detection. [Writing assistance](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/WRITING-ASSISTANCE.md) |
| Resilient records | Signed release rehearsals, rollback detection, mirror maintenance and offline restoration of permitted fictional editions. [Signed releases](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SIGNED-RELEASES.md) · [Recovery reader](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/OFFLINE-RESTORE.md) |

## Experience first-principles reasoning

In fictional Alder Bay, the water board wants 90 of 100 homes within a ten-minute walk of free water. Its map says 81 qualify. A walking audit discovers a locked park gate and nine long detours. The corrected count is 72; the target remains 90.

**Before building another tap, what would you investigate?**

The demo lets you compare editions, inspect shared sources, challenge the audit's limitations, draft a question and follow the correction into a workshop or institutional response. The audit covered one weekday and did not test wheelchair access. Opening the gate alone does not meet the target.

Try [The Last Bus](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#the-last-bus) and [Seven Days](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SIMULATIONS.md) to explore competing interventions under explicit fictional assumptions. These are teaching models, not real-world predictions.

## Quick start

Install Git, Node.js 24 and npm. The local demo includes PostgreSQL on supported platforms. No separate database, wallet, AI model, service keys or account is required for guest exploration.

```sh
git clone --branch work/passkey-lab https://github.com/AgoraNetLegacy/HumanLand.git
cd HumanLand
npm ci
npm run demo
```

Wait for **HumanLand is ready**, then open [localhost:3000](http://localhost:3000/). Choose the Water case, compare editions 5 and 6, or open the [guided workshop](http://localhost:3000/workshop). Use fictional data and keep the demo on localhost.

For an existing development checkout, save unsent drafts, stop the demo and use `git pull --ff-only && npm ci && npm run demo`. Preserve `.data`. For startup problems run `npm run doctor` with the demo stopped. See [setup and Docker help](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#start-the-local-demonstration).

## Security, participation and privacy

| Area | Demonstrated locally | Important limits |
| --- | --- | --- |
| [No-KYC participation](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PASSKEY-PRESENCE.md) | Passkeys, bounded invitations, turn limits and fresh checks for major polls | Account control is not unique humanity. Multiple memberships may belong to one person. Unique-human issuance research is paused. |
| [Credential trial](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/CEREMONY-TRIAL.md) | Fictional signed attendance, expiring credentials, appeals and receipt checks | No live issuer; duplicate resistance is incomplete. |
| [Sentinel](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/SENTINEL.md) | Aggregate traffic signals, deterministic controls and optional local model trials | Cannot establish identity or autonomously ban people; live effectiveness and capacity need validation. |
| [Midnight](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/midnight-demo/README.md) | Isolated local devnet experiments for scoped credential reuse and [archive checkpoints](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/MIDNIGHT-ARCHIVE.md) | Public testnet deployment and app integration remain unverified. Signed offline archives remain primary. |
| [Post-quantum research](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/POST-QUANTUM.md) | Isolated ML-KEM-768, ML-DSA-65, SLH-DSA, hybrid TLS and AES-256-GCM experiments | Not a claim of production quantum resistance or storage protection. |

The repository's default branch requires pull requests and has CodeQL scanning configured. These controls complement application security research; they do not certify the platform as secure.

## Build with us

HumanLand welcomes developers, security researchers, designers, accessibility reviewers and people interested in better public reasoning.

- **Developers:** Reproduce the demo, inspect the architecture and propose focused fixes or failing tests.
- **Researchers:** Challenge the evidence model, credential assumptions, privacy boundaries and recovery mechanisms.
- **Designers and community reviewers:** Try the fictional cases on a phone or keyboard and report where explanations fail.
- **Potential pilot hosts:** Review the proposed safeguards, independent recovery requirements and approval gates.

Start with the [contributor guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/CONTRIBUTING.md), [open issues](https://github.com/AgoraNetLegacy/HumanLand/issues) or [development review](https://github.com/AgoraNetLegacy/HumanLand/pull/1). Target application patches at `work/passkey-lab`. Do not post private information, credentials or sensitive vulnerability details in public issues.

### Proposed Founding Contributors Program

The V5 roadmap proposes recognition for meaningful early contributions, scoped bounties and research into non-transferable recognition credentials and Midnight-backed contribution proofs. These are proposals, not an active rewards program, token offering, promise of payment or source of voting power. See the [master roadmap](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Master-Roadmap.md).

## Documentation and architecture

| Resource | Purpose |
| --- | --- |
| [Knowledge Corpus](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/corpus/REGISTRY.md) | Registry of 26 mechanisms, technical references and boundaries |
| [Founder learning guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/corpus/FOUNDER-GUIDE.md) | Understand and explain the platform |
| [Machine-readable corpus](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/corpus/REGISTRY.json) | Structured knowledge retrieval |
| [Master roadmap](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Master-Roadmap.md) | 64 development, validation, research and deferred items |
| [Technical demo guide](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md) | Architecture, setup and research commands |
| [Readiness audit](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/V3-V4-READINESS.md) | V3/V4 review and limitations |
| [Current review status](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/REVIEW-STATUS.md) | Evidence, local fixes and outstanding validation |
| [Pilot plan](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/PILOT.md) | Proposed pilot and approval gates |

Built with Next.js, React, TypeScript, Prisma, PostgreSQL, Vitest and Playwright. See the [architecture overview](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#architecture) and [package scripts](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/package.json).

## Testing and readiness

In the development checkout, after installing dependencies and stopping the demo:

```sh
npm run db:generate
npm run typecheck
npm run test:isolated
npm run build
```

The isolated suite creates a temporary PostgreSQL database. See [development CI](https://github.com/AgoraNetLegacy/HumanLand/actions/workflows/ci.yml?query=branch%3Awork%2Fpasskey-lab).

The current review register records local fixes for all three V3/V4 audit findings. Guided fictional walkthroughs are appropriate. Independent recovery, live local model evaluation, real-device accessibility, privacy and operational readiness still require validation. No hosted public service or real enrollment is authorized by this README.

## Where we are going

1. Validate the existing platform independently and improve usability, recovery and security.
2. Deepen evidence tracing, deliberation, simulations and institutional accountability.
3. Develop resilient infrastructure, evaluate privacy-preserving technologies and refine contributor onboarding.
4. Consider a bounded pilot only after the documented gates and explicit approvals are satisfied.

The [master roadmap](https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/HumanLand-Master-Roadmap.md) preserves proposed, paused and deferred work without presenting it as completed functionality.

## License

[GNU Affero General Public License v3.0 only](LICENSE). HumanLand is open source so its mechanisms can be inspected, challenged and improved.
