# Following a published correction

A workshop publishes finding 2. A committee bases project 1 on that finding. When the workshop publishes a correction as finding 3, a participant may think the new evidence changes the committee's plan even if the overall conclusion still stands. The Inbox lets that participant assess the two questions separately.

## Try it in the fictional passkey lab

Start the updated local demo with `npm run demo` so its database includes the private assessment table. Use fictional reasons only.

1. As a workshop member, follow its published finding **before** the correction. Saving a record for later does not subscribe you.
2. Publish a project using that version if you want to try the project review. Prepare a correction to the finding. Collect consent for the exact preview and publish it. A draft alone creates no review.
3. Open [Inbox → Correction reviews](http://localhost:3000/inbox?view=reviews). Compare the earlier and corrected conclusions, dissent and next steps. Check the public change note. A separate project review appears if the latest approved project used the version that was corrected.
4. Choose **Revisit the conclusion**, **Conclusion stands** or **Leave disputed**. Explain why in up to 500 characters. Saving records one private, final assessment for that revision. Reload to check it. Clearing a notice only removes it from Updates.
5. A publication still requires its own normal review and fresh consent. Your answer cannot approve a project, reopen a phase, change a finding or send a message to the author.

## Scope and privacy

The Inbox rebuilds the list from published records. It reuses the existing finding notice and creates at most one additional review notice for the directly affected project. It checks active membership, workshop participation, subscriptions, mutes and blocks. A public follower outside the workshop gets only the usual public update.

A link identifies a specific recipient, correction, earlier finding and, where relevant, project edition. Opening the link checks current eligibility. Saving takes the workshop and account locks, then checks eligibility again. Repeating the same answer is safe. A conflicting answer cannot overwrite the first one.

Only current requests appear. A later finding or reopening retires the earlier request. A replacement approved project retires its predecessor's request. Muting or unfollowing stops private reviews. Resuming starts with future updates. A block with another member of the workshop suppresses the private review. A page already loaded can still show an earlier snapshot.

The local database stores the assessment, its reason and the referenced revisions. This is account-level privacy. A database operator can read the text. Hiding a request does not delete the stored assessment. Deleting its membership, correction or linked project cascades to the corresponding row. The public receipt excludes this information.

## What still needs work

The separate [measurement preview](CORRECTION-IMPACT.md) uses editable citations. A sentence pasted into a contribution cannot create an Inbox request. The project review links to [your own forecast](PROJECT-FORECASTS.md) when its plan used the affected finding. Cross-workshop references, downstream chains and historical review access remain outside this implementation. Only a direct published correction triggers this workflow.

[Request logic](../lib/correction-requests.ts) · [Database tests](../tests/correction-requests.test.ts) · [Passkey browser exercise](../scripts/test-passkey-browser.mjs)
