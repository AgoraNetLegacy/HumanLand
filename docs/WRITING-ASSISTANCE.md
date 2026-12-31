# Who wrote this, and what help did they use?

A participant might write their own question and attach a research note that includes two suggestions from a model. A reader should be able to see both facts without guessing how the question was written.

| What you see | Who supplies it | Where it appears |
| --- | --- | --- |
| Writing assistance | The participant chooses an optional statement for each version. | The visible workshop contribution, earlier wording, corrections and claim reader |
| Research selections | The note records manual choices, suggestions retained by the reviewer and any retained question. | The note and a comparison with the bundled fictional edition |
| Public disclosure | The facilitator proposes wording and all participants consent to the public preview. | The published conclusion and its exported record |

All three are self-reported. The platform cannot verify human authorship or identify which model someone used. **Assistance unspecified** means the author made no declaration. That includes older records.

## Follow a contribution through the workshop

Start the updated demo with `npm run demo`. Use fictional material in the [guided workshop](http://localhost:3000/workshop) or [passkey workshop](http://localhost:3000/account-workshops).

1. Write a statement. Under **Writing assistance (optional)**, leave the selection unspecified or report writing without AI, help with wording, help with research or ideas, or both. You can complete the workshop without a model.
2. Submit the turn. Before reveal, change the declaration or wording. The earlier version keeps its original declaration. Replaying a submission with a different declaration is rejected.
3. After reveal, open **Examine this claim**. If several participants used the same words, inspect the originals separately. A matching sentence cannot tell you how another participant prepared it.
4. Add a correction and choose its assistance label. The correction starts unspecified. It does not overwrite the statement or earlier disclosures.

## Check an edited research note

Use the [manual research walkthrough](RESEARCH-NOTES.md) to insert a fictional Water note. Keep your own reasoning outside its header and final edition fingerprint.

- Remove the disagreement paragraph and its following blank line. **Restore original disagreement** appears only when putting the exact paragraph back would restore the entire pinned block.
- Change a cited source number to an invented value. The draft flags the mismatch. Inspect the cited edition, fix the text yourself or choose **Remove unmatched note**. Removal asks for confirmation and removes the complete block including any edits inside it.
- A match checks text against a bundled edition. People can still copy or change attribution flags. Unrecognized or incomplete notes can remain ordinary text. The warning does not establish deception or prevent submission.

These checks run locally. They do not send drafts to Sentinel or a model. Retaining a suggestion gives the model no endorsement, vote, membership or publication authority.

## Decide what to publish

The facilitator can expand **Disclose assistance on this public finding** to add an editable statement to the conclusion. Review that statement for accuracy. The public finding describes its own preparation, separately from private contributions.

The normal preview and consent process applies. Publication and export use the same approved conclusion. No private assistance metadata is copied automatically. The facilitator should check any pasted free text for names or other private information. Replacing a preview resets prior approvals.

[Disclosure tests](../tests/assistance.test.ts) · [Revision tests](../tests/workshop.test.ts) · [Research browser exercise](../scripts/check-research-browser.mjs) · [Passkey browser exercise](../scripts/test-passkey-browser.mjs)

## Newly published editions

On opening a workshop, the server also supplies public note fields for local corrections that passed the same archive reconstruction checks as the issue page. Each issue is checked separately. Pending proposals stay out of the snapshot. The editor and claim reader compare the complete block against its exact edition in the browser. Neither typing nor pasting sends the note for lookup.

- **Matches the cited edition** means the text can be reconstructed. Authorship, truth and independent sourcing remain separate questions.
- **Research edition unavailable** means this view has no reference for the requested edition. Preserve your draft before reopening the workshop after publication. A view already open may still have an earlier snapshot.
- **Unmatched research note** means a reference was available but the block differed. Restoring dissent is offered only when that one change produces a complete match.

The standalone reader has only bundled references. Local publication does not extend Qwen inputs or trigger correction notifications. Run `node scripts/audit-edition-handoff.mjs` to check the in-memory Water example. The Chrome test also checks a Governance correction before and after publication.
