# HumanLand Humanity Lab

## Purpose and boundaries

This local-only simulator explores a no-KYC, pseudonymous admission workflow with three imaginary participants. It is disabled in production. The participant selector is not authentication: one person can select all roles. Nothing in this lab verifies a real person, establishes uniqueness, issues credentials, grants workshop access or calls Midnight. No actual meeting takes place. **Never enter personal information or use this lab for real membership decisions.**

## Run scenarios in the browser

Use the setup in the main README, then open Humanity Lab from the workshop navigation or go to `http://127.0.0.1:3000/humanity`.

1. Select Alice and start a demo application. Select Ben and approve it. Select Casey and approve it. Status becomes `DEMO_COMPLETE`, not verified-human.
2. Select Ben and start another application. Select Alice and raise an objection. Status becomes `ON_HOLD`; additional reviews are blocked. Ben can request a demo appeal, and Casey can decide whether to uphold or overturn the objection, provided Casey did not take part in the original review. Neither outcome grants membership or a credential.
3. If both other fictional participants reviewed the application before the objection, neither can decide the appeal. With no independent participant available, the appeal remains pending.
4. An applicant cannot review their own application, a reviewer cannot review twice, and one applicant cannot create duplicate demo applications. Only Alice, Ben and Casey are allowed to use this simulation. Use “Reset my demo application” to delete your fictional application and its reviews and try again.

The database holds fictional membership IDs, application status, review decisions, appeal outcomes and timestamps. It has no fields for legal names, documents, meeting recordings, photographs, biometrics, video, or free-text review evidence. It is not an encrypted or independently secured system, and local logs/network metadata may still be present. Do not use real data. The lab makes no claim that 2 reviewers, or any other quorum, is sufficient against coordination. The quorum exists only to test distinct-reviewer state transitions.

## Design and research backlog

- **Separate authentication from admission.** Implement reliable authentication with established libraries and recovery without KYC, only after the product chooses an operating model. Keep account recovery tied to the same membership and revoke replaced credentials.
- **Admission and uniqueness.** Design transparent and accessible verification practices, reviewer independence, quotas, recusal, coercion protection, abuse adjudication and appeals. The core unsolved problem is detecting multiple enrollments without collecting identity data or excluding vulnerable users. Even valid distinct people can coordinate; no system here eliminates this.
- **Private membership and Midnight.** Evaluate an established credential representation and proof integration. A valid proof establishes the property and trust boundaries encoded by its issuer and verifier; it does not establish that issuance was fair or globally unique. A secure, production-ready design, privacy review and external audit are required.
- **Several admission methods.** Do not merge provider credentials into a shared one-person registry until there is a tested way to prevent cross-provider duplicates without violating privacy. Do not represent scores or bot checks as verified humanity.
- **Recovery and revocation.** Specify lost credential recovery, freezing, re-issuance, and race behavior; prevent old and replacement credentials from both being active. Specify appeals and how review conflicts are handled.
- **Evaluation.** Test duplicate registration, compromised/coordinated reviewers, accessibility, adverse inclusion errors, coercion, repeat enrollments, recovery, stale/revoked credentials, operator omission, availability and independent reproduction. Tests on synthetic fixtures are necessary but cannot establish performance against real-world abuse.
- **Privacy and governance.** Publish data flows, retention, who sees or learns what, trusted parties, threat model, operational costs, and externally reviewed source. Verify whether a proof process or third-party provider exposes metadata or linkability; do not imply that a cryptographic proof hides all identifying information.
- **Availability.** Add per-account and service-wide request budgets, overload handling, separate admission and appeal queues, monitoring and restore drills. Current body-size limits are not Sybil or DDoS protection.
