# Which conclusions need another look?

A fictional map counted 81 homes within a ten-minute walk of water. A locked gate ruled out nine routes. The [walking audit](http://localhost:3000/challenges/HL-WATER-0001?edition=6) reduced the count to 72. The target stayed at 90.

| Statement | What changed? |
| --- | --- |
| “We need to reach nine more homes.” | Recalculate the gap. It grew from 9 to 18 homes. |
| “We missed the target.” | Review the reasoning. Both counts are below 90, so this conclusion can stand. |
| “The target was 90 homes.” | The target field stayed the same. No review is triggered. |

The workshop flags a direct dependency for a reader to examine. It never changes the author's words or decides which conclusion is correct.

## Try it with fictional accounts

1. In an open turn in the [account workshop](http://localhost:3000/account-workshops), write “We need to reach nine more homes.” Expand **Cite a measurement**. Choose **HL-WATER-0001 · Edition 5 · Observed 81 homes within ten minutes**. The picker warns about the later correction before you use the historical value.
2. Choose **My argument depends on it**. Explain “I subtracted this count from the target of 90.” Select **Add measurement to draft**. Check the inserted line. It is editable and shares the normal draft, submission and reveal rules. Your reason is part of your contribution.
3. A second participant can cite that measurement for “We missed the target.” To compare, use **Background only** on a contribution that merely mentions the study.
4. After normal reveal, choose **Explore reasoning map** and **Examine this claim** on the first statement. Under **What needs another look?**, compare the cited edition and latest loaded edition. Expand a revision to inspect its wording and reasons.
5. Try **Conclusion stands** for the second statement. Explain why both counts miss the target. This private assessment lasts only in the open view. Clear it or close the reader to discard it. Nobody receives a message.

## How the preview works

The [reader](../lib/claim-examination.ts) first limits the discussion to visible, shared contributions in one phase and cycle. The [comparison](../lib/issues/correction-impact.ts) recognizes a complete measurement line with the issue, edition, field, value, unit, pinned digest, relationship and reason. Anyone can copy a line. A match establishes what it cites, without authenticating the writer.

The preview starts from the selected group's explicit dependencies. It compares the immediate correction in the loaded public history, then finds other visible revisions relying on the same field. Repeated reasons share one review item per affected revision. A background citation, a reply, a research excerpt or the number 81 alone cannot trigger a review. A later author correction remains visible in the history. Check it before reaching a conclusion.

Only the loaded workshop projection is available. A fresh read recomputes the list after a withdrawal or access change. An already displayed page cannot retract what a reader saw. Edited or removed citation lines can stop matching. There is no live subscription, persistent review record, automatic follow-up or cross-workshop search.

## After a new library correction

Reopen the workshop after publication. Preserve any in-memory draft first. The picker and reader share a snapshot of the bundled catalogue and validated local publications. A pending proposal supplies no measurements. An unavailable history shows a warning and leaves that issue’s bundled references usable. Offline exercises have only bundled records.

A dependency on Water edition 5 still compares 81 with 72 in edition 6. If a subsequent edition 7 records 71, a dependency on edition 6 compares 72 with 71. The target remains 90. When the direct correction differs from the latest edition, the reader links to both. The comparison requires an adjacent edition, the matching previous digest, the same units and the same total. The picker keeps the exact digest and field selected even if the list changes.

Run `node scripts/audit-edition-handoff.mjs` to try the seventh edition in memory. The Chrome exercise also publishes Governance edition 4, checks the unchanged target of 10, and examines a contribution citing the earlier count of 8 alongside the corrected count of 7.

## Published findings

[Private Inbox follow-up](CORRECTION-REVIEWS.md) uses published version links. This exercise remains local to the open reader.

[Regression tests](../tests/correction-impact.test.ts) · [V4 plan](HumanLand-Implementation-Plan-v4.md#how-a-correction-should-travel) · [Review status](REVIEW-STATUS.md)

## Workshop review

In the [fictional water exercise](http://localhost:3000/labs/reasoning#correction-trail), open **Follow the correction**. Read the original count and the walking audit, then decide whether the proposed tap would close the gap. Open **Compare the two conclusions** to check your reasoning. The endorsement, finding and project are examples. No sign-in or saved choice is needed.

In **My workshops**, open **Review changes to the evidence** when it appears. The list is built from the current member's workshop view and available editions. It offers several reasons to revisit a record.

- A shared, unrestricted statement or an appended correction explicitly depends on a changed field. The trail follows consecutive corrections while the unit and total match. It stops at a gap. Background citations and plain numbers do not establish dependence.
- Your active private endorsement refers to an earlier statement version or a version with a changed dependency. Withdrawal removes that personal marker. Other reasons to review the statement can remain.
- A proposed or approved phase finding links to a corrected statement in the same phase and cycle, or directly cites a changed field. The reviewer may already have considered the correction.
- The current published conclusion has a direct citation, corrects the preceding version, or deserves a context check because an approved phase finding appears above. A context check alone establishes no dependency.
- The latest published project has a direct citation, uses the affected current publication, or has an explicit chain of corrections starting at its source version. A follow-up or invalidated version breaks that chain.

Opening the list sends no messages and changes no votes, endorsements, findings or plans. It does not search other workshops, infer links from prose or establish that a conclusion is wrong. People review the original records and use the existing decision and publication controls.

[Trail tests](../tests/correction-trails.test.ts) · [Browser walkthrough](../scripts/test-endorsement-browser.mjs)
