# Living Social Contracts in the local demo

A finding describes what a workshop learned. A social contract proposal describes what people could reasonably expect from each other in response. An institution project can test a rule and record a result. Each has its own review process. Publishing one does not approve the others.

## Start as a reader

Open [Social contracts](http://localhost:3000/contracts). The [B.C. example](http://localhost:3000/contracts/example) asks how a public body could protect services if gambling income fell. Compare the two versions. Which people bear the risks under each? What would the proposed trial measure? Trace the accounts and public health evidence through the [investigation](http://localhost:3000/challenges/gambling). Both versions are editorial illustrations. The 10% reduction is hypothetical.

Published workshop proposals appear separately. An edition shows its World Challenge, related values, source finding and disagreement, the proposed terms and a reconsideration date. Follow a finding to inspect the original public record. Follow the edition links to compare changes. A reopened or replaced source makes the older edition historical. Reaching the review date flags it for reconsideration. Neither event erases it or triggers an automatic decision.

## Try a private review

Use the updated local demo with fictional accounts and fictional text only. Launching with `npm run demo` regenerates the client and applies the additive migration. Preserve your existing `.data` directory.

1. Use a workshop with at least two active members and a published finding. As facilitator, open **Propose or review a social contract** under the finding. You can also start from **Social contracts → From your findings**.
2. Choose the relevant World Challenge. Write the promise, scope, affected groups, rights, duties and safeguards. Give sources and limits, assumptions, an alternative, competing values and the strongest objection. Describe a trial, a success measure, a future UTC review date and the reason for the proposal. Check all 16 fields before submitting. Unsubmitted edits live on this page and can be lost on reload.
3. As another workshop member, read the submission and its source. Choose **Request a change**, a term and a reason. Each member has one current response. Requesting a change replaces any permission that member gave. A member can retract a response during review.
4. As facilitator, refresh and revise. The previous requests and a comparison help members see what changed. Revising starts a fresh round with zero permissions. The facilitator can also withdraw a draft from review. The stored history remains private.
5. Each member, including the facilitator, must separately consent to sharing the exact revision. Refresh between accounts. If someone else responded while the page was open, reload and check the current version before trying again. The facilitator then confirms publication as a separate action.
6. Open the public record in a signed-out browser. Verify the published terms and disagreement, then compare with the earlier public edition if one exists. Later drafts stay private. The first publication fixes the challenge for that workshop’s series.

Permission to share says nothing about whether a member supports adopting the terms. No ballot is created, no policy takes effect and nobody outside the workshop is bound. Eligibility, thresholds, duration, appeals, withdrawal and the link from a decision to its exact revision still need agreement before an adoption process can be enabled.

## Implementation and limits

- One proposal series belongs to one account-backed workshop. Each submitted revision references a specific published finding by workshop and version. Terms and the reviewer roster are frozen. Reviews record ordered events. A new revision never inherits permissions. Public edition numbers advance only on publication, so private drafts do not create gaps.
- The [workshop mutation](../lib/institution-projects.ts) reuses the projects endpoint and its origin, session, membership, request limits and transaction locks. All six [actions](../lib/contract-actions.ts) use the existing fresh decision check in the standard demo. The proof covers the account, action, workshop and exact submitted payload. Turnstile applies when configured. The isolated browser fixture has separate rules.
- The [contract service](../lib/contracts.ts) rechecks revision, state, response sequence, role and source under lock. A changed roster or source pauses publication. The facilitator needs a new review once the workshop is eligible again. Revoked membership blocks publication. Expired proposals need a revised review date.
- Readers get a projection of public editions. It excludes draft identifiers, private responses, permission counts, roster and handles. Members see term and reason for outstanding requests without names. People in small groups may infer who responded. The local database operator can read stored text and events. Free text can disclose personal details, so keep it fictional. The existing finding export does not include proposals.
- The demo provides no independent identity, representativeness, factual accuracy or legal guarantees. These routes stay disabled in production. Published editions remain visible in the local history. The app has no public redaction or takedown workflow here.

## Verification

[Database tests](../tests/contracts.test.ts) exercise roles, fresh decision checks, invalid terms, stale and concurrent responses, withdrawal, revocation, source corrections, privacy and edition history. The [browser walkthrough](../scripts/check-contracts-browser.mjs) runs after a workshop publishes a corrected finding. The upgrade check verifies migration and reseeding create no proposals or responses. The production guard includes both reader routes.
