# Can signed attendance prevent duplicate enrollment?

25 December 2026 · Synthetic research only

**Only when witnesses report accurately.** In the [previous trial](ADMISSION-TRIAL.md) two valid invitations gave one operator two turns. Here, each witness signs the seats and associated public keys they say were present. Two observers who report the same false attendance can still authorize an extra credential.

## Reproduce

From the repository root run `npm --silent run ceremony:trial`. Node runs 13 checks and prints the original six scenarios plus 32 oversight comparisons. The first table describes the original baseline. No database, wallet, app server, external service or participant data is involved. All keys and records live in one process and disappear on exit. A restart creates a new round. The experiment cannot enforce spending across restarts or hosts.

Six fictional seats are shuffled into two groups of three. Four separate witness keys are randomly assigned in pairs. Both groups use the same simulated time window [0, 10). The issuer requires two matching, complete signed rosters per group. A changed report, missing witness, different roster or empty seat holds the entire round. Matching totals alone cannot resolve different lists. Tests use a simulated clock and scripted observations. No physical presence or timing was measured.

| Case | Result | Credentials | Poll uses | Distinct operators using poll |
| --- | --- | ---: | ---: | ---: |
| All attend | Sealed | 6 | 6 | 6 |
| Same operator assigned two seats in different groups, both witnesses report the absence | Incomplete | 0 | 0 | 0 |
| One witness reports the absence | Disagreement | 0 | 0 | 0 |
| Both witnesses falsely attest the extra seat | Sealed | 6 | 6 | 5 |
| One witness fails to report | Missing report | 0 | 0 | 0 |
| A participant cannot attend | Incomplete | 0 | 0 | 0 |

The evaluator assigns the extra seat to the same operator outside the issuer. This deliberately constructs a cross-group duplicate after assignment every time. All 100 randomized sets reproduced these outcomes. The table shows consequences under chosen conditions. It cannot estimate fraud prevalence, witness independence or how often groups collude. The baseline and collusion cases look identical to the issuer.

## Credential limits

The [fixture](../ceremony-trial/fixture.mjs) uses Ed25519 signatures with fresh keys for the issuer, observers, holders and two reviewers. A holder signs a use for one of two fixed scopes. The verifier checks the current credential, signature, scope, expiry and spent seat in memory. Approval by both simulated reviewers can revoke a credential or replace its key while retaining spent scopes. All credentials expire at tick 40. There is no automatic renewal, live appeal, production authentication or persisted recovery.

The issuer can link a seat to its key and uses. The same test driver controls all keys. These credentials are pseudonymous, linkable and unusable in the application. There is no Midnight submission, participant verification, automated Sentinel verdict or change to real voting rights.

## Decision and next experiment

Keep real admission disabled. One missing attendee held five other seats. The comparison below tests smaller holds. Reassignment across rounds remains untested. A held seat must never silently get a second allocation. Count valid people delayed, duplicates admitted, reviewer disagreements and unresolved appeals separately.

Before a supervised trial, follow the [admission research plan](ADMISSION-RESEARCH.md). Independent organizers should review accessible participation options, conflict disclosure, a separate human appeal panel, consent and deletion of attendance records. No observer should collect names, identity documents, biometrics or footage. Never combine unrelated rounds into a unique-person count. A later private proof must preserve revocations and spent scopes without disclosing these rosters.

## Try an appeal

Run `npm --silent run ceremony:appeal` from the repository root. Enter one number per prompt. You play the participant and both reviewers. Use only fictional choices. The text interface accepts keyboard input without a time limit. Enter 0 to leave. No decision survives exit.

- Enter 1, 2, 1, 1 to request help filing and release a seat that all observers confirmed.
- Enter 2, 1, 1, 1 to see why even unanimous approval cannot substitute for missing evidence.
- Choose 3 at a reviewer prompt to recuse that reviewer. A split decision or recusal leaves the seat held.

The assisted route requires signed permission from the original holder and a signature from the designated helper. The helper can deliver one request. Switching routes reuses the same case. The helper receives no credential or reviewer authority. A helper cannot solve lost key access or an inability to attend. This exercise has no live assistance service, independent panel, appeal escalation or tested accessibility claim.

## Oversight comparison

Each group has two local witness keys. The three experimental policies add a randomly assigned auditor from a separate pool. All reports close together. The issuer evaluates them before issuing any seats.

| Policy | Initial hold | Appeal evidence for an individual seat |
| --- | --- | --- |
| Baseline | Whole round | No admission appeal |
| Round | Whole round | Auditor and both witnesses |
| Group | Disputed group | Auditor and both witnesses |
| Relaxed, failure example | Disputed group | Auditor and at least one local report, with all submitted reports agreeing on the seat |

Changed reports block release for the affected group. Two separate panel keys must sign release of the original held seat before expiry. A vote binds the round, case, seat and choice. A reviewer cannot vote twice. The original expiry and spent scope still apply. This only simulates independence. One process controls every role.

The [comparison](../ceremony-trial/oversight.mjs) requests review for every held seat and attempts release even with missing evidence. One scenario deliberately splits the panel. Each eligible credential is used once in the same fictional poll. The evaluator tracks the actual fictional operators separately from the issuer. Each of 100 randomized sets reproduced all 32 outcomes. Repetition checks the effect of shuffled assignments, without estimating real fraud rates.

| Scenario | Valid participants initially delayed, round / group | Still excluded after strict group appeals | Excess poll uses after strict group appeals |
| --- | ---: | ---: | ---: |
| Everyone attends | 0 / 0 | 0 | 0 |
| Two local witnesses claim a duplicate, auditor flags it | 5 / 2 | 0 | 0 |
| All three claim a duplicate | 0 / 0 | 0 | 1 |
| Missing local witness | 6 / 3 | 3 | 0 |
| Missing auditor | 6 / 3 | 3 | 0 |
| One participant cannot attend | 6 / 3 | 1 | 0 |
| Same absence plus split decision on a supported seat | 6 / 3 | 2 | 0 |
| Auditor and one witness claim a duplicate, other witness missing | 5 / 2 | 2 | 0 |

**Decision.** Retain strict group holds for the next synthetic trial. The relaxed rule restored all three seats after an ordinary missing witness. Under partial collusion the same exception gave five operators six poll uses. The strict group policy prevented that extra use at the cost of excluding two valid attendees in the disputed group. All policies failed when every assigned observer agreed on a false attendance list.

**Next test.** Assign a reserve observer before the window opens and require contemporaneous evidence. Measure wrongful holds, duplicates and additional disclosure. Never let reviewers select a favorable replacement after seeing reports. A separate accessible attendance option, a second panel for conflicts and real volunteer review remain open. No live app, Sentinel, Midnight or enrollment policy changed.
