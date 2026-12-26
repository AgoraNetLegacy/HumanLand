# V4-01 · What did the participant mean?

A participant asks, “Did anyone check the gate on Sunday?” The question identifies missing evidence. It gives no support to the route count, the water board or an earlier reply. An author can also say they walked the route themselves. Readers can then ask what they observed and what they inferred.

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

## What remains open

Ask a new reader to distinguish a question, a firsthand report, a source relationship and a personal endorsement. Have them identify the supported edition after the correction and find the withdrawal. Record any confusion before considering persistent support.

A real workshop endorsement would need a durable revision identity, authorized reads and writes, stale decision checks, repeat-safe withdrawal, privacy rules after loss of access, and a decision about retention. The current exercise supplies none of those permissions. It changes no publication approval or moderation policy.

## Local upgrade and checks

If the demo was running before this change, save any unsent work and stop it before updating the branch. Restart with `npm run demo` so the local launcher applies [the label migration](../prisma/migrations/20261225000040_contribution_intent/migration.sql). It expands the database allowlist and preserves existing contributions. Keep the existing local data folder.

[GitHub checks for the implementation](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51854616371) passed on commit 9c46829, including 367 Vitest tests across 48 files and the Chrome workflows. The [intent tests](../tests/intent.test.ts) exercise wording history, intent and withdrawal. The [database tests](../tests/account-workshop-lab.test.ts) cover the initial and response labels, reveal boundaries, rejected labels and retry. The [keyboard walkthrough](../scripts/check-examination-browser.mjs) checks the fictional support exercise and absence of write requests. These automated checks do not establish human comprehension.
