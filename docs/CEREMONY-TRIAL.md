# Can signed attendance prevent duplicate enrollment?

25 December 2026 · Synthetic research only

**Only when witnesses report accurately.** In the [previous trial](ADMISSION-TRIAL.md) two valid invitations gave one operator two turns. Here, each witness signs the seats and associated public keys they say were present. Two observers who report the same false attendance can still authorize an extra credential.

## Reproduce

From the repository root run `npm --silent run ceremony:trial`. Node runs 23 checks and prints the original six scenarios, 32 oversight comparisons, a summary of 189 observer combinations and six receipt cases. The first table describes the original baseline. No database, wallet, app server, external service or participant data is involved. Private keys and decision state stay in the fixture process and disappear on exit. The receipt check sends fictional verification copies to a temporary child process. A restart creates a new round. The experiment cannot enforce spending across restarts or hosts.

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

**Follow-up.** The reserve experiment below measures missing reports, duplicate uses and additional disclosure. A separate accessible attendance option, a second panel for conflicts and real volunteer review remain open. No live app, Sentinel, Midnight or enrollment policy changed.

## How a reserve observer works

Imagine that you attend a meeting with two other participants. Two witnesses, an auditor and a reserve observer have already been assigned to the group. Each sends a separate signed list of the seats they saw during the same attendance window. A reserve must observe the meeting even if everyone else shows up. Nobody can choose a replacement after seeing the reports.

1. **Normal admission.** All four reports include all three seats. The issuer releases one expiring credential per seat. The second group makes its own admission decision.
2. **A report is missing.** The group waits. Each holder may appeal directly or authorize a helper. If three reports include your seat and no report omits it, two reviewers can jointly release your original seat under the reserve policy. If two reports are missing, the appeal cannot succeed.
3. **Someone disagrees.** A submitted list that leaves out your seat counts as contrary evidence. Even three positive reports and two approving reviewers cannot undo that omission. Other seats supported by all submitted lists can still qualify. A signer changing a report freezes their whole group.
4. **You use a credential.** The verifier checks the signature, holder, expiry and current serial, then records the seat and poll together. Replacing a lost key leaves that record intact. A second poll use from that seat fails. If one person controls two accepted seats, each can still be used once.

### What the comparison established

The [experiment](../ceremony-trial/reserve.mjs) varies reports for one seat in the second group. Other seats appear on every submitted list. Each observer can include that seat (Y), omit it (N), or submit nothing (-). The evaluator considers both possible realities behind the same evidence. The seat could belong to a sixth person or to someone already holding another seat. Only the evaluator knows the difference. All held seats request review and both reviewers attempt release.

| Policy | Report combinations | Single absences resolved when everyone else confirms | Roster entries with everyone present, both groups |
| --- | ---: | ---: | ---: |
| Existing strict group of three observers | 27 | 0 of 3 | 18 |
| Four observers with reserve appeals | 81 | 4 of 4 | 24 |
| Four required for every release | 81 | 0 of 4 | 24 |

The 189 cases exhaust these choices for one seat. They do not estimate fraud rates. The entry count measures repeated seat and public key pairs in submitted rosters. Adding the reserve exposes each attendee to another observer and adds six entries across the two groups. It does not add six people.

**Why silence matters.** In report order (two witnesses, auditor, reserve), YYYN blocks the disputed seat. YYY- permits an appeal. A truthful reserve can stop three false confirmations by submitting a contrary report. If that report never arrives, three colluding observers can obtain a sixth poll use for five people. The issuer cannot tell an ordinary absence from a suppressed report. Requiring all four blocks that case but loses all single-absence recovery. Four coordinated false confirmations defeat both four-observer policies.

**Decision.** Keep the strict group policy as the research baseline. The reserve policy improves availability under one missing report. It does not raise the minimum number of false confirmations needed to admit a duplicate when one report can go missing. The next question is whether an observer can independently verify receipt of their report and flag an omitted submission before a release. The current in-memory simulation assumes a single issuer, simulated time and separate keys controlled by one process. It demonstrates neither independent observers nor unique humanity. No live enrollment or voting behavior changed.

## How an observer checks a receipt

Suppose three observers list an extra attendee. You saw only two people and submitted a list of two. How do you know the issuer used your report?

1. Before attendance, obtain the issuer public key, round, group and assigned observer numbers through a trusted channel. The lab supplies this information directly. A key supplied only with a disputed list cannot independently identify the issuer.
2. Keep your signed report and the issuer's signed receipt. The receipt binds the round, group and observer number to a SHA-256 digest of the exact signed report. Retrying the identical submission returns the same receipt.
3. At simulated tick 10, submissions close. The issuer signs one fixed list of observer numbers and report digests per group. Compare your copy with the receipt and check that the list contains the same digest under your number. A separate Node process performs this check with JSON copies and no private keys.
4. Before tick 15, present the receipt alone to flag an omission or conflicting digest. The challenge does not need your attendance list. A forged receipt cannot freeze another group. The issuer also compares the list with its retained receipts before release, even when an observer stays offline.
5. At tick 15 or later, a missing list, omission or conflicting digest holds the entire affected group through appeals. The other group can proceed. The trial has no automatic repair or retry after a discrepancy. Credentials still expire at tick 40.

### What the six cases show

The [receipt trial](../ceremony-trial/receipt-trial.mjs) uses two groups of three seats. It attempts unanimous approval for every held seat. In the dissent cases, the reserve observer leaves one disputed seat off their list. The other three observers include it.

| What happened | Observer's check | Initial credentials | Poll uses after appeals | Disputed seat used |
| --- | --- | ---: | ---: | --- |
| All four agreed | Included | 6 | 6 | Yes |
| Objection included | Included | 3 | 5 | No |
| Acknowledged objection omitted | Omitted | 3 | 3 | No |
| Acknowledged report altered | Conflict | 3 | 3 | No |
| Affected group's list unavailable | Unverified list | 3 | 3 | No |
| Objection never delivered | No receipt | 3 | 6 | Yes |

**What a receipt establishes.** The issuer acknowledged a particular signed report. A matching entry shows that the issuer listed its digest. Neither statement proves the observation was truthful. In the last case, the reserve appeal rule accepts three positive reports. If the extra seat belongs to someone who already voted, five people still get six uses. This experiment retains that failure as a test.

**Trust and privacy.** The [verifier](../ceremony-trial/receipts.mjs) can compare signed copies offline. Its inputs cannot establish whether other readers received different lists. Observer numbers, participation and matching digests can link copies. Keep the original roster private. The issuer controls the simulated journal, signing key, working data and release process. A separate verification process does not establish independent custody or compel a dishonest issuer to obey a hold.

**Decision.** Keep the strict three-observer group as the baseline. Test delivery to a separately operated witness and compare signed lists across readers before considering any change to real admission. Measure the additional metadata exposure and how many legitimate seats are delayed when a delivery service fails. No participant data, public ledger or live enrollment is involved.
