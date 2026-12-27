# My history in this workshop

A participant can revisit what they wrote, the exact versions they still endorse, what has changed and what happened to their forecast. The view covers one fictional passkey workshop at a time. It adds no public profile, cross-workshop search, score, rank or voting privilege.

## Try it

1. Start the local demo with `npm run demo`. Sign in and open a workshop you participate in under [My workshops](http://localhost:3000/account-workshops).
2. Expand **My private history** and choose **Show my private history**. Opening the view requests a fresh snapshot for that workshop. The participant list has no link to someone else's history.
3. **Contributions** shows shared turns, newest submission first. Expand **Earlier wording** to review the text that was replaced and its writing assistance disclosure. Initial turns stay out of the history until the round reveals them.
4. **Corrections** shows turns with appended corrections. Expand the original statement to compare it with each correction. Follow **Open in discussion** for context or to use the existing correction controls.
5. **Endorsements** lists active private choices. Updated statements appear first. Compare **You endorsed version** with **What changed since then**. A later correction says nothing about whether you changed your mind. Follow **Review or withdraw in discussion** to decide. A withdrawal removes the entry on the next read. The feature keeps no archive of withdrawn positions.
6. **Forecast** shows your prediction for a published project plan, its rationale, confidence and original outcome. Compare it with the project target and any later results. When an edition includes a correction reason, the reason appears beside it. The original outcome remains visible. A missed prediction and an inconclusive comparison are different outcomes. **Review forecast and dispute options** leads to the project workspace.
7. Choose **Close and clear view** to withdraw permission for this display. Reopening requires another explicit request. Collapsing the history, switching browser tabs or leaving the page also clears the view.

## What is worth revisiting?

The **Contributions** section offers shortcuts to changed endorsements and a published plan forecast when available. For example, suppose you endorsed “The survey covered seven days.” The author then adds “Only weekdays were measured.” The original wording appears under version 1. The clarification appears separately under version 2. Consider whether the sample still supports your conclusion. Nothing automatically endorses the clarification or records an inference about your beliefs.

The history checks the saved version against the statement and the corrections included at the time. If the check fails or moderation restricts the statement, the view withholds the text. Unrevealed initial turns never appear.

## What stays private

The server checks the current passkey session, expected account, active membership and workshop participation together. It selects the participant’s own shared records and the visible statements attached to their active endorsements. The local database operator can inspect stored records. The request does not accept another author as the subject. Restricted contributions show a moderation link instead of their text and revisions. Existing appeal eligibility and independent review rules still apply.

The view omits unrevealed statements, unpublished forecasts, other participants’ private choices, approval lists, ballots, Inbox assessments and project messages. It creates no persistent consent flag or history table. The browser receives a private, no-store response. The underlying contributions and forecasts keep their existing storage and access rules.

Closing the view does not erase workshop records. A person who saw the screen could have copied it. A change in access cannot recall a snapshot already displayed. **Refresh my history** rechecks access and drops the previous view before requesting another. Sign out when leaving a shared device.

## Review boundaries

Use a second fictional account and workshop to check separation. Confirm that a restricted author can reach the existing appeal process and a later correction cannot erase an earlier forecast miss. Test whether a new reader understands the difference between closing the view and deleting original records. Public linking remains deferred because combining activity across communities could identify participants.

[History query](../lib/private-history.ts) · [Permission tests](../tests/private-history.test.ts) · [Forecast tests](../tests/project-forecast.test.ts) · [Browser exercise](../scripts/test-passkey-browser.mjs)
