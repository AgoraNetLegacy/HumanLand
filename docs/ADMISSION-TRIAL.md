# Can one operator get two turns?

23 December 2026 · HL-12 · fictional local evidence

**Yes.** In both sealed modes one operator with two accounts and two valid invitations took two turns. Every count reconciled. The application correctly enforced its membership rule in this case. It had no evidence linking the accounts to one operator.

**Decision.** Keep participation bounded to one cohort. Require a separate count review before considering any supervised trial. Do not promote a peer approval, a passkey or matching counts to a verified-human credential. Do not combine vote totals from separate hosts. A disputed or incomplete batch stays on hold. This result does not authorize enrollment.

## Reproduce the evidence

With repository dependencies installed, run these commands from the project root.

```sh
npm run db:generate
npm --silent run admission:trial
```

The command takes no arguments. It starts temporary PostgreSQL on loopback, overrides the application database URL, runs migrations and checks the actual admission, invitation, turn and review functions. It compares the resulting object with [recorded.json](../admission-trial/recorded.json), prints aggregate JSON on success and removes the temporary cluster. CI runs the same comparison. To investigate a mismatch, inspect the failed assertion and [test cases](../admission-trial/comparison.test.ts) before changing any reference result.

In the local demo open **Demo & research → Compare admission methods** at [localhost:3000/labs/admission](http://localhost:3000/labs/admission). This view reads the checked-in results. It does not run a trial, query live accounts or send data to an issuer. The JSON download contains the same aggregate results. No private draft, vote, handle, credential, invitation or session is included.

## What was held constant

The trial runs each of 13 cases twice, once with an ordinary two-slot seal and once with two witnesses. Each starts with two intended participants, four synthetic accounts and empty admission records. Two accounts are reserved for the witness roles when applicable. The trial seeds authenticated sessions and exercises redemption by existing accounts. Browser coverage of passkey registration is separate. All turns use the isolated lab round. No workshop posts or votes are required.

Each first redemption is retried and must return the same membership. A second turn from that membership must fail. In witnessed releases an assigned witness must fail to redeem a participant code. The trial also tests a second account replaying a spent code, the same account presenting another valid code, cancellation, expiry and closure.

The trial assigns a fictional operator to each recipient account in memory. It never gives these assignments to admission code. Changing only that assignment lets us test what the same observable events could mean. This is a counterexample, not an estimate of real fraud rates.

| Scenario | Ordinary turns | Witnessed turns | Finding |
|---|---:|---:|---|
| Separate recipients | 2 | 2 | Both intended participants represented |
| One operator controls two accounts | 2 | 2 | One extra turn and one missing participant |
| Second invitation transferred | 2 | 2 | An outsider took the intended participant's place |
| One witness absent | 2 | 0 | Both intended participants wait |
| Reports of two and one | 2 | 0 | Conflicting counts blocked issuance |
| Both report one | 2 | 0 | Matching reports below capacity blocked issuance |
| Coordinated false reports | 2 | 2 | One outsider controlled both recipient accounts |
| Same account twice or spent code replayed, two cases | 1 each | 1 each | Only the first membership took a turn |
| Cancelled, expired or closed, three cases | 1 each | 1 each | All barred second redemptions failed |
| Revocation followed by a different account | 2 | 2 | One active membership remained, with two historical turns by one operator |

A count discrepancy is an inconsistency in invitation and membership records. All 26 runs reconciled. Extra turns count recorded turns beyond the first per assigned operator. Outside turns count turns by an operator outside the intended pair. These categories overlap. Unrepresented participants are intended operators with no turn, whatever the reason. The release field describes initial issuance, including in the case closed later.

## Peer review

The separate three-character Humanity Lab permits two distinct peer accounts to complete a review. The six cases cover separate reviewers, one unavailable reviewer, a repeated reviewer, an early objection, a late objection and applicant control of both reviewers. The first and last cases completed with identical review counts. In the last case there were zero independent approving operators. A repeat approval did not replace the missing reviewer.

An early objection left one uninvolved reviewer who could overturn it. An objection after another review left no eligible third party and the appeal stayed pending. No peer outcome granted a credential or a membership. This tests HumanLand's own review rules. It cannot predict how an external social graph provider would perform.

## Comparison and open questions

| Criterion | Witnessed count | Peer approval |
|---|---|---|
| Duplicate resistance | Caps the batch and blocks a second redemption on one account. A second account can use a separate slot. | Requires distinct reviewer accounts. Coordinated aliases can approve. |
| Access | Missing witnesses delay everyone. A host needs an accessible alternative to simultaneous attendance. | A participant without two available peers waits. A small group can exhaust independent appeals. |
| Privacy | Assigned accounts and their counts are stored locally. Observers could recognize attendees. | Applications and reviewer relationships are visible to the demo group. No relationship graph is exported by this trial. |
| Control | Expiry, cancellation, closure and membership revocation were exercised. A second identity can still return. | An appeal decision changes review status only. No issuance, recovery or revocation guarantee follows. |
| Operation | Two observers and an organizer must coordinate. | Needs enough independent reviewers and a reserve for appeals. |

No real completion times, costs, disability access, geographic reach, wrongful rejection rates, issuer independence or cross-community overlap were measured. A separate controlled evaluation would need those measures, an independent appeal route, a recovery procedure, retention limits and an exit policy. This experiment makes no provider selection or global uniqueness claim. See [admission research](ADMISSION-RESEARCH.md) and [the witness procedure](WITNESSED-ADMISSION.md).
