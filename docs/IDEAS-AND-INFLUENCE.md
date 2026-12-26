# How HumanLand treats repeated claims

The question for a workshop is whether an explanation survives examination. Ten accounts repeating one report cannot supply ten independent confirmations. A single counterexample might change the conclusion. A second participant might also bring genuinely new evidence for an existing idea.

## Try it with fictional data

1. Create an account workshop with two fictional members. Before submissions begin, add all participants.
2. Enter the same initial statement and contribution type from each account. Use a different source or choose conflicting source relationships. Initial contributions remain private until reveal.
3. Open responses. **By idea** shows the statement once with its cited links and all distinct source roles. **Inspect individual contributions and actions** reveals the underlying submissions. **In order** shows the original sequence. Select a specific original when replying.
4. Link one contribution when proposing a finding. If an unlinked contribution challenges the claim through its source label, follow the private review prompt to the exact original. Record any uncertainty or objection before approval.
5. Correct one original. It appears separately so readers can see the change. Its replies remain attached. The other author’s words and linked references remain intact.

## Rules the software applies

| Situation | Behaviour |
|---|---|
| Identical words and author-selected type | Group only within one workshop, phase, cycle, turn type and exact reply target. Order ideas by first appearance. |
| Different case, punctuation, units, qualifiers, labels or reply targets | Keep separate. The [reasoning map](REASONING-MAP.md) can suggest a comparison within the same context. Readers can challenge a link without merging or deleting any entry. |
| Same URL used in different ways | Display each relationship in the group. A repeated link in the selected evidence prompts a check for independent support. Distinct URLs can still share one underlying source. |
| Objection or conflicting source | Preserve individual contributions and formal objections. Point reviewers to unlinked counterarguments and disputing source labels, including when a matching statement cites a different source. |
| Private, restricted or corrected record | Only shared, unrestricted material enters the idea map. Preserve authorized access to the original and moderation controls. Corrected contributions stand alone. |
| Poll result | Express a preference about priorities, tests or action. A poll cannot approve a finding, dismiss an objection or advance a phase. |

The view derives from contributions already authorized for the viewer. It writes no merged records and uses no model, identity graph, vote data or external processing. A reviewer can disagree with a grouping by using the original entries separately. An unlinked item may have been addressed in prose. A missing prompt does not mean every objection was answered.

## Where an additional account still matters

- **Reading and discussion.** Public findings can be read without enrolling. Private discussion still requires membership. A repeated statement receives no popularity score. Each admitted membership keeps its existing turn allowance. An operator with several memberships can still submit distinct messages and consume review time.
- **Review and moderation.** An account that appears independent may belong to the same operator. Preserve role exclusions, objections and appeals. If no eligible reviewer is available, keep the disputed matter pending.
- **Polls and governance.** The demo limits voting to the eligible memberships recorded at opening. Fresh passkey checks confirm account control. They cannot establish one person per membership. A consequential decision needs a separately evaluated admission procedure and a way to challenge eligibility and conflicts. Keep independent cohorts separate.
- **Publication.** Every member must consent to the specific public draft. This protects participants but leaves a potential veto for a disruptive account. Consent authorizes publication. It does not certify truth.

The [admission trial](ADMISSION-TRIAL.md) demonstrates the remaining risk. The goal is to reduce the influence of repetition while preserving useful disagreement. Identity research continues for decisions where counting independent participants matters.

## Verification

Run `npm run db:generate` and `npm run test:isolated`. The [grouping tests](../tests/idea-map.test.ts) include 1,000 matching entries. This is a functional check of ordering and preservation, not a traffic benchmark. The [account tests](../tests/account-workshop-lab.test.ts) exercise private reveal, distinct source roles, corrections and reply targets. The [browser scenario](../scripts/test-passkey-browser.mjs) checks the two views and navigation to an omitted source in the fictional workshop.
