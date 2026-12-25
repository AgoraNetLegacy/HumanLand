# Can signed attendance prevent duplicate enrollment?

25 December 2026 · Synthetic research only

**Only when witnesses report accurately.** In the [previous trial](ADMISSION-TRIAL.md) two valid invitations gave one operator two turns. Here, each witness signs the seats and associated public keys they say were present. Two observers who report the same false attendance can still authorize an extra credential.

## Reproduce

From the repository root run `npm --silent run ceremony:trial`. Node runs seven checks and prints six aggregate scenarios. No database, wallet, app server, external service or participant data is involved. All keys and records live in one process and disappear on exit. A restart creates a new round. The experiment cannot enforce spending across restarts or hosts.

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

Keep real admission disabled. One missing attendee held five other seats. Compare the whole-round hold with isolating only a disputed group, then test whether someone could exploit repeated reassignment. A held seat must never silently get a second allocation. Count valid people delayed, duplicates admitted, reviewer disagreements and unresolved appeals separately.

Before a supervised trial, follow the [admission research plan](ADMISSION-RESEARCH.md). Independent organizers should review accessible participation options, conflict disclosure, a separate human appeal panel, consent and deletion of attendance records. No observer should collect names, identity documents, biometrics or footage. Never combine unrelated rounds into a unique-person count. A later private proof must preserve revocations and spent scopes without disclosing these rosters.
