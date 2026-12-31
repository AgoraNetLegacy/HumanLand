# V4-01 · What did the participant mean?

A participant asks, “Did anyone check the gate on Sunday?” The question identifies missing evidence. It gives no support to the route count, the water board or an earlier reply. An author can also say they walked the route themselves. Readers can then ask what they observed and what they inferred.

## Voting in an account workshop

A poll records a preference separately from the discussion. Choose an answer, select **Review vote** and check the question and choice. **Change answer** returns to the poll. Select **Confirm and cast with passkey** only when ready. Approving the device prompt casts the reviewed vote immediately. See the [voting walkthrough](PASSKEY-PRESENCE.md) for eligibility and recovery.

## In a private workshop

1. During an initial or response turn, choose **Question** or **Firsthand account** under **Contribution type**. The existing evidence, counterargument, proposal and other labels remain available. An author may leave the contribution unclassified. The label describes their statement and cannot establish whether it is true.
2. If you attach a source, choose whether it supports, challenges or provides context for your own words. A source supporting a reply says nothing about whether you agree with the parent. Questions use the same turn allowance and submission rules as other contributions.
3. Once the contribution is visible, open the reasoning map and **Examine this claim**. The reader shows the turn, declared intent, wording number, correction count and citation role. Inspect individual originals when wording is repeated. The reader does not use votes, acknowledgements, names or popularity to assign intent.
4. Edits before reveal replace the wording and keep earlier text. A correction after reveal stays beside the earlier account. Wording numbers describe the visible history of one contribution. They are not durable identifiers across workshops. An older contribution marked **Observation or experience** stays under that original label.

A question mark still helps the map find possible questions. It never changes the author’s label. Acknowledging a helpful source, examining a claim or filing an objection does not create an endorsement.

## Try supporting one exact revision

Open [Endorsement practice](http://localhost:3000/labs/reasoning#endorsement) with the local demo running. The exercise uses the two pinned fictional Water editions. It is separate from the workshop reader.

1. Choose **Ask about the routes**. Edition 5 still has no endorsement.
2. Choose **Consider supporting edition 5**. Cancel once and verify nothing changed. Then confirm support for the 81-home count.
3. Choose **Reveal the correction**. The walking audit reports 72 homes. Edition 6 starts without support. An earlier decision is visible only beside its own count.
4. Withdraw the earlier support. The withdrawal remains visible until you reset the example or reload. You can separately consider the corrected count.

The rehearsal keys each decision to the issue, edition, edition digest, measured field and value. Even identical numbers on a different edition do not inherit a decision. The exercise keeps state only in this page's memory. It has no account identity, database writes, public totals, votes or effect on a workshop result. Reset clears the rehearsal.

## Private workshop endorsements

In **My workshops**, open a shared contribution and choose **Review for private endorsement**. For grouped wording, expand **Inspect individual contributions and actions** first. Review the original and all corrections shown. The choice applies only to that contribution in that workshop, even when another contribution uses identical words.

- Choose **Endorse version 1 privately** for an original without corrections. The number increases for each appended correction. Earlier private edits remain in the revision history. The current account must confirm a fresh passkey decision and, if configured, Turnstile. Cancel to leave the record unchanged.
- A later correction leaves your earlier version intact. Expand **You endorse an earlier version** to see which corrections you endorsed. Compare the additions with the wording you supported. The application rejects a stale confirmation even if the same words appear again.
- **Withdraw endorsement** removes only your selected record. Withdrawal requires an active session and workshop membership and remains available without an extra provider check when moderation hides the wording. A delayed withdrawal cannot delete a later endorsement.
- Contributions labelled **Question** have no endorsement action. Reading, asking, citing, correcting, voting or acknowledging never creates an endorsement. There are no totals or effects on moderation, speaking turns, approvals or publication.

The account-backed local pilot stores a member and contribution reference, a version fingerprint and correction count in the demo database. Other participants see none of your choices. The local database operator can inspect the rows. Removing a workshop membership or contribution deletes dependent rows. Revoking demo access alone blocks access without erasing rows. The lab exercise above remains ephemeral.

Run `npm run demo` after updating to apply the [additive migration](../prisma/migrations/20261227000047_private_endorsements/migration.sql). The [browser exercise](../scripts/test-endorsement-browser.mjs) requires a disposable local test environment with the normal participation policy enabled and a virtual passkey.

## Reviewing an author correction

Open **Inbox → Updates** and follow the workshop title under **Endorsement review**. Expand **You endorse an earlier version** on the linked statement.

- **Keep** leaves the endorsement on the original version and clears the current notice. You can still switch later.
- **Switch endorsement** replaces the original only after confirmation of the updated statement. Cancelling leaves the original intact.
- **Withdraw endorsement** removes support. Close the panel to decide later.

Updates refresh when you load the Inbox. One notice per endorsed contribution shows the latest version. A subsequent author correction can produce a new notice even if you cleared the previous one. Marking a notice read or clearing it never changes support. The notice contains the workshop title and version numbers. It omits statement text and author names. Existing private Inbox marks store the dismissal separately.

The notice is personal and only covers appended author corrections. For changes to an underlying measurement, use [the workshop evidence review](CORRECTION-IMPACT.md#workshop-review). There are no external messages or automatic transfers of support.

## What remains open

Before considering public endorsements, have new readers distinguish a question, a firsthand report, a citation and a personal endorsement. Ask them to identify their supported version after a correction and find withdrawal. Review accessibility, consent, data retention and deletion after loss of access.

## Local upgrade and checks

If the demo was running before this change, save any unsent work and stop it before updating the branch. Restart with `npm run demo` so the local launcher applies [the label migration](../prisma/migrations/20261225000040_contribution_intent/migration.sql). It expands the database allowlist and preserves existing contributions. Keep the existing local data folder.

[GitHub checks for the implementation](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51854616371) passed on commit 9c46829, including 367 Vitest tests across 48 files and the Chrome workflows. The [intent tests](../tests/intent.test.ts) exercise wording history, intent and withdrawal. The [database tests](../tests/account-workshop-lab.test.ts) cover the initial and response labels, reveal boundaries, rejected labels and retry. The [keyboard walkthrough](../scripts/check-examination-browser.mjs) checks the fictional support exercise and absence of write requests. These automated checks do not establish human comprehension.
