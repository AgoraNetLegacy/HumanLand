# HumanLand independent review brief

**Status on 26 December 2026** · Draft for a future review before public enrollment. No engagement has been commissioned. This brief grants no access or permission to test a hosted service. No reviewer has signed off.

## Request for a proposal

Please quote a fixed price and dates for an independent functional and security review of HumanLand’s account-backed local workshop demo, including one retest. Identify the named reviewer, relevant WebAuthn and accessibility experience, any conflicts of interest, proposed test devices, data handling, exclusions and delivery date. The reviewer must be independent of the implementation team. Agree in writing on cost, scope, an exact Git commit and a private reporting channel before work begins.

## Environment and limits

Use a disposable localhost installation, a fresh database, fictional memberships and consenting testers. Use a separate reviewer-controlled localhost widget for the live provider track. Keep credentials private. Exclude production, public services, AgoraNet, other users’ sessions, wallet activity and real elections. Use normal user flows and the supplied isolated regression suites. No load generation against third parties. Stop if real information appears or testing reaches another system. Remove local trial data and retire test credentials afterward.

## Acceptance matrix

| Area | Required evidence |
| --- | --- |
| Ordinary turns | Confirm a first-turn check, follow-ups within the documented allowance, a check after session change or inactivity, draft preservation and recovery after cancellation. |
| Voting | Compare a cancelled review with a separately authorized choice. Check the closed tally and the disposable database independently. Run the supplied changed-choice, stale assertion, wrong-session and duplicate-request tests. |
| Consequential decisions | Check workshop and project roles, consent, moderation rulings and publication. Confirm that required provider and passkey failures leave records unchanged. Check reporting abuse and withdrawing still work. |
| Live provider and Sentinel | Run the [local trial](ASSURANCE-TRIAL-2026-12-26.md#live-cross-check). Compare observed checks with aggregate counters and the known trial actions. Run the isolated outage and pressure tests. Assess privacy and false alarms. |
| Access and recovery | Include keyboard-only use, a screen reader, a platform passkey and an external key. Record blocked legitimate attempts, retry time and abandonment by flow. Verify recovery invalidates old approvals. |
| Claims | Distinguish device approval, control of a credential, human understanding and unique enrollment. Record what remains untested, including a misleading browser interface. |

## Deliverables and release decision

Provide a confidential findings report with impact, severity rationale, expected and observed behavior, sanitized reproduction notes, suggested fixes and retest results. Include the commit, test environment, sample counts and a separate publishable summary. Omit identifiers, keys, assertions, ballots, traces and raw discussion text from public materials. Send sensitive findings privately to the agreed maintainer.

Keep public enrollment paused until the owner reviews the report and retest, resolves any unauthorized or altered decisions and significant privacy issues, documents remaining risks and checks the separate [pilot requirements](PILOT.md). A passing review does not establish that every participant is human.
