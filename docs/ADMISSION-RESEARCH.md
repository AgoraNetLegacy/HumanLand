# HumanLand: no-KYC human admission research

Updated 25 December 2026. The [synthetic ceremony trial](CEREMONY-TRIAL.md) models signed attendance and credential recovery. Matching false reports still allow duplicate participation. Real ceremonies remain untested. See the [reproducible admission comparison](ADMISSION-TRIAL.md) for results from 32 fictional runs. Findings below are design research, not product certification or a selection of a live provider. The application is still a local fictional demonstration.

## What the mission requires

HumanLand tracks distinct assertions. They must not share a label or a badge.

| Assertion | Current state | What it does not establish |
|---|---|---|
| Account control | Local passkey lab, including a single recovery code | A person is present or unique |
| [Fresh passkey confirmation](PASSKEY-PRESENCE.md) | The current session presented an assertion with presence and verification flags for this action | Physical liveness, uniqueness or human authorship |
| Bounded admission | A sealed organizer allocation, one-use registration codes, account and admission created atomically | The organizer distributed codes fairly or to distinct people |
| One-use turn | Database membership/round constraint; separately, a fictional Midnight commitment and nullifier devnet exercise | A membership represents an independently verified person; that person wrote the message unaided |
| One person within a defined cohort | Research only | Global uniqueness or freedom from collusion, coercion, automation or credential sharing |

**No KYC** means no requirement for legal-name verification, government identification, an identification intermediary or biometric identity database. The initial design avoids biometrics even if a third-party provider offers them. A user may use a local device passkey PIN or device unlock; HumanLand does not receive that biometric or PIN. Information learned by a human verifier or external organization is still information exposure. The product cannot advertise anonymity against that observer.

## Candidate approaches

The original research on [privacy-preserving personhood credentials (2024)](https://arxiv.org/abs/2408.07892) explains the issuer/holder/verifier separation and discusses inclusion, issuer power and privacy. Cryptography can verify a credential or a membership statement; the quality of the human admission evidence is separate.

| Method | Human admission signal | Trust assumption and bootstrap | Decision |
|---|---|---|---|
| Organizer-coded cohort (implemented with fictional data) | Organizer allocates a finite number of seats | Operator chooses recipients. A transferred code or multiple allocated codes defeats uniqueness. Works for a software demo without a community. | Use for engineering and synthetic evaluation only. |
| Synchronized in-person pseudonym ceremonies | Attendees present at coordinated events; one allocation per witnessed attendee | Event organizers must count honestly; timing and coordination matter; travel, disability and geography affect access. No proof of global uniqueness if ceremonies are uncoordinated. | Primary long-term non-biometric research track, requiring independent organizers and real volunteers. |
| BrightID | A graph of trusted connections and groups that know one another | Trust in connection patterns, verification method, network and recovery. People without a usable network may face onboarding friction. The provider says names/photos are shared on participants' devices and not stored centrally; that does not remove exposure to connections. | Secondary research track. No integration until the specific verification method, present-day availability, account recovery and disclosures are reviewed. |
| Idena | Simultaneous timed image-puzzle validation, with an invitation process | Relies on the claimed difficulty of puzzle automation and participants being unable to complete several sessions. These assumptions need independent testing against current multimodal AI and accessibility scenarios. | Do not adopt as the primary admission mechanism without updated evidence. |
| Passkeys, ordinary CAPTCHA, rate limits | Device/account control, traffic friction, fixed pacing | Multiple accounts/devices, delegated credentials and automated challenges remain possible. | Use only as defense-in-depth, never as proof of personhood. |
| Midnight proof | A private witness satisfies a defined membership rule and a scope marker has not been spent | Admission issuer, commitment binding, canonical scope, secret management, network and proof implementation. | Keep separate from admission. Public-testnet demonstration and app integration remain incomplete. |

Sources consulted on 21 December 2026:

- [Pseudonym Parties research (Ford and Strauss)](https://bford.info/pub/net/sybil.pdf) and [Proof-of-Personhood: Redemocratizing Permissionless Cryptocurrencies](https://bford.info/pub/dec/pop.pdf) describe proposals grounded in physical attendance.
- [BrightID FAQ](https://www.brightid.org/faq) and [About BrightID](https://www.brightid.org/about) describe the project's group and social-graph mechanisms. Provider descriptions are not independent evidence of performance.
- [Idena technology whitepaper](https://docs.idena.io/docs/wp/technology) describes validation, timed puzzles and invitation-based enrollment. No current resistance measurement is claimed here.
- [Personhood credentials paper](https://arxiv.org/abs/2408.07892) provides a broader design and risks framework.

## Proposed path without an existing closed group

1. **Stage 0 — reproducible synthetic review.** The founder is not a humanity authority. Any code reviewer can reproduce fictional admission and manipulation scenarios. Use the sealed mode: inspect allocated slots, attempt unauthorized account creation and redemption, then exercise the equal-turn rule, recovery, moderation, appeals and publication. The independent verification page checks only public data integrity.
2. **Stage 1 — recruit independent organizers, not a mass membership.** Seek volunteer civic groups, library or community partners and open-source reviewers willing to critique an explicit procedure. No participant admissions, association or public endorsement is presumed. Recruitment materials must state that this is an experiment, not a verified-human network. Offer an accessible alternative and no real-data demos before privacy and consent review.
3. **Stage 2 — isolated ceremony trials.** A protocol candidate would define bounded slots, independent witnesses, simultaneous attendance windows, conflict checks, denial reasons, revocation and appeal. Witnesses would see presence but not collect legal-identity documents or retain footage. Record only minimized aggregate outcome data in a published report; review whether any identifiers or event metadata could link people. Do not infer uniqueness across ceremonies held at unrelated times.
4. **Stage 3 — private membership demonstration.** Use a reviewed issuance and recovery policy, commit an approved fictional or test cohort to a ledger and demonstrate a private one-use entitlement. Test independently verified scope mapping, replay rejection, revocation, outage reconciliation and linkability before admitting actual people.
5. **Stage 4 — real pilot decision.** Require evidence from independent reviewers and organizers before making a personhood claim. Keep groups bounded and separate until overlap detection has been evaluated. Public readers may remain unverified and may inspect public evidence without an account.

## Evaluation protocol

Define denominators and failure conditions before any consented pilot; publish aggregate results, not raw personal evidence. Include both honest and adversarial test participants, and distinguish one apparent person, one observed attendance, one active credential and one verified account.

| Test | Desired outcome | Evidence required |
|---|---|---|
| Uninvited automated registration | No new account/membership in sealed mode | Synthetic test already exercises missing and forged codes; independent reproduction requested |
| Replayed, cancelled, expired or replaced code | At most one account/member; no replacement slot after consumption | Transaction and real browser tests |
| Recovery | Same membership and used turns; old credential cannot authorize | Synthetic integration tests; independently review real recovery and its accessibility |
| One person requesting multiple slots | Prevent or detect based on independently observed attendance | Real controlled trial not yet conducted |
| Coordinated dishonest organizers | Reject/flag unaccounted allocation; expose limits of trust | Independent multi-organizer trial, transparent governance and appeals |
| Proxy, remote synthetic or delegated participation | Document false acceptance and false denial; avoid automated identity verdicts | Independent trial, no real data collected without review |
| Legitimate members facing access barriers | Record delays and refusals; provide a reviewed equivalent route | Accessibility testing with volunteers |
| Credential sharing or AI-authored text | Do not confuse credential possession with unaided human authorship | Separate content policy/disclosure and abuse review |
| Cross-cohort duplication | Do not sum votes until overlap can be defensibly resolved | Independent multi-cohort trial |
| High-volume traffic | Preserve availability or pause safely; reject excessive requests without spending turns | Isolated load and outage test; current request budgets alone are not DDoS protection |

## Recommendation and launch gate

Retain one pseudonymous account and independent admission scope. Do not require a wallet, payment, telephone number, email or KYC to try the fictional demo. Keep account and membership recovery linked. Use the local bounded admission controls as a safe research fixture, not a real credential issuer. An optional Turnstile challenge adapter is now implemented for local participation checks; it has not been exercised against the live provider and is not an admission issuer. See [participation checkpoints](PARTICIPATION-CHECKPOINTS.md). No live personhood issuer has been selected or integrated. An independently reviewed admission process with real participants, a documented abuse and accessibility assessment, and verifiable issuance/revocation procedures remain hard gates for any real-human verification label. Open source is necessary to inspect the rules, but it does not demonstrate that a remote host runs the published code or that its observers are honest.
