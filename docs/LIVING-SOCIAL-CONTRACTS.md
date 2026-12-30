# Living Social Contracts in the local demo

A finding describes what a workshop learned. A social contract proposal describes what people could reasonably expect from each other in response. An institution project can test a rule and record a result. Each has its own review process. Publishing one does not approve the others.

## Start as a reader

Open [Social contracts](http://localhost:3000/contracts). The [B.C. example](http://localhost:3000/contracts/example) asks how a public body could protect services if gambling income fell. Compare the two versions. Which people bear the risks under each? What would the proposed trial measure? Trace the accounts and public health evidence through the [investigation](http://localhost:3000/challenges/gambling). Both versions are editorial illustrations. The 10% reduction is hypothetical.

Published workshop proposals appear separately. An edition shows its World Challenge, related values, source finding and disagreement, the proposed terms and a reconsideration date. Follow a finding to inspect the original public record. Follow the edition links to compare changes. A reopened or replaced source makes the older edition historical. Reaching the review date flags it for reconsideration. Neither event erases it or triggers an automatic decision.

## Communities decide

HumanLand makes proposals available for scrutiny. An affected community chooses its own decision procedure, including who participates, how disagreement is handled and whether to adopt, revise or withdraw an agreement. Publication, silence and participation counts confer no mandate. The demo sets no adoption rules and creates no ballot.

## Try two competing proposals

Use fictional accounts and fictional text only. Launch the updated local demo with `npm run demo`. Preserve your existing `.data` directory.

1. Open a workshop with at least two members and a published finding. Any active member can choose **Propose or review a social contract**. The workshop’s original publication and privacy rules still apply to its finding.
2. Under **My proposal**, choose the relevant World Challenge. Describe the promise, people affected, responsibilities, evidence, assumptions, alternatives and objections. Specify a trial, a success measure and a future UTC review date. Use your own words and public sources. Unsubmitted edits can be lost on reload.
3. Submit for workshop review. Another participant can open **Review**, request a change to a term, replace a request or retract it. Each request stays inside the workshop. The author may revise or withdraw the private draft. Revisions preserve a comparison and show the preceding requests.
4. The author checks all 16 fields, including the reason for revision, and confirms that the text can be published without private material. Select **Publish proposal** and review the confirmation. **Cancel** keeps the draft private. Approving the passkey publishes this revision for discussion. Silence and unresolved requests cannot block it. Only the author can release that revision. The public edition stays visible in the local demo.
5. As another member, open **My proposal** and publish a different response to the same finding. A facilitator has no special authority over either proposal. From the signed-out public record, open the available proposals and compare each history. The discussion link starts from the public question. Private feedback never travels with it.

## Privacy and implementation

- Each member has one independent series per workshop. The first publication fixes the World Challenge for that series. A random series identifier separates histories. Public edition numbers reveal no gaps for private drafts. Earlier shared submissions from the original prototype remain archived. Existing public editions remain readable. Private submissions from that version cannot be released under the new rules.
- The [project transaction](../lib/institution-projects.ts) checks origin at the route, enforces request budgets and rechecks session, membership and workshop access under lock. The five [proposal actions](../lib/contract-actions.ts) use a fresh decision check in the standard demo, including Turnstile when configured. Publication binds the author's confirmation to the exact revision and source. A changed source or roster requires renewed review. An expired date requires revision.
- The [contract service](../lib/contracts.ts) returns only public editions to visitors. It excludes author identifiers, private responses, rosters and unpublished drafts. Members can request changes to the latest eligible revision after publication. Feedback never edits a public edition. A group may infer who made a request. The local operator can inspect the database. Free text can disclose personal information, so review it carefully. There is no automatic redaction or public takedown process here.
- Existing findings, exports, projects and polls keep their own rules. The demo offers no independent identity, representativeness or factual guarantees. Production access remains closed.

## Verification

[Database tests](../tests/contracts.test.ts) cover independent authorship, stale and concurrent release, private feedback, earlier drafts, revocation and publication without consensus. The [standard browser test](../scripts/test-contracts-assurance.mjs) runs the [proposal walkthrough](../scripts/check-contracts-browser.mjs) with two fictional members, virtual passkeys and a separate guest. It checks cancellation, simulated dismissal of the device prompt and one approved publication. All 16 fields must match the reviewed revision. The guest sees neither the members’ handles nor their private change requests. The author stays signed in on the history page.

The legacy walkthrough uses an isolated fixture. Only the standard run exercises the passkey flow. Neither run verifies a physical device or live Turnstile. The [production guard](../scripts/test-production-guard.mjs) checks that demo pages and a publication request remain blocked.
