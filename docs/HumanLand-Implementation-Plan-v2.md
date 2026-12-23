# HumanLand v2 · From a shared question to a better institution

23 December 2026 · AGPL-3.0 · local fictional preview on `work/passkey-lab`

**Product decision.** Make it easy to find people who care about the same problem, investigate it together and come back to see what changed. HumanLand is free to use and open source. A person can read a finding without signing in. Participation uses one pseudonymous handle per account. No legal identity, dual faces, mandatory wallet, fees, balances, advertising, paid reach, tokens, registration grants or rewards.

This plan extends [v1.1](HumanLand-Implementation-Plan-v1.1.md). Keep its HL-01 through HL-15 obligations and the [review status](REVIEW-STATUS.md) as the evidence register. V2-01 below is implemented for local review. Everything from V2-02 onward is proposed. No dates imply a release.

## A first visit and a reason to return

A resident opens **Water commons** and asks “Which households would a free water programme still miss?” A second member takes the question into a private workshop. They define who counts as served, seek evidence about unconnected households and test the assumption that removing the bill solves access. A competing explanation remains visible. The group proposes a public refill service, identifies the office with authority to run it and records how residents could evaluate it.

The first slice ends at the handoff into the existing workshop. Later, a member could follow the published finding, volunteer to count working stations, and return for a 30-day review. A negative result or a correction is useful progress. The circle should learn only what participants intentionally publish.

## What carries forward

| Foundation on the development branch | Keep or finish |
| --- | --- |
| HL-01–04 · seeded local app, passkey accounts, invitations, member roles, required framing, atomic turns, passes, retries and scoped drafts | Keep anonymous reading and separate the Alice/Ben/Casey tutorial from account sessions. Improve onboarding and resume links. |
| HL-05 · evidence references, revisions, replies, challenges, dissent, idea grouping and a reasoning map | Keep all originals reachable. Suggestions can be reversed. A group of repeated claims supplies no independent corroboration. |
| HL-06 · consented findings, corrections, reviewed updates, follow-up reminders and verification | Link to approved versions. Preserve old versions, dissent and a clear correction trail. Verify independent distribution separately. |
| HL-07–09 · admission and recovery experiments, scoped budgets, reminders, moderation, appeals, access extensions, optional polls and fresh checks | Keep membership checks server-side. Interim totals stay hidden from participants. The operator can see votes. No secret-ballot claim. |
| HL-10–12 · local hosting, restore drill, fictional walkthrough and no-KYC admission comparisons | Independent hosting, real accessibility evaluation and a consented pilot remain outstanding. Passkeys demonstrate account control. Witnesses can still admit multiple accounts controlled by one person. |
| HL-13–15 · Compact and isolated Midnight devnet research, sample receipts and verification | Public testnet sync and real app binding remain open. No blockchain dependency for social features. Never put handles, board posts, ballots, membership links or drafts on a ledger. |
| Sentinel, Qwen and post-quantum experiments | Retain deterministic enforcement. Use synthetic or approved aggregate evidence only. No AI access to boards or drafts, automated guilt decisions or human badges. Local crypto experiments do not establish deployment readiness. |

Keep the seven steps in order. **Define the problem → Establish evidence → Trace causes → Challenge assumptions → Propose changes → Evaluate → Publish & revisit.** The circle supplies a question. The facilitator still needs to explain what is being solved, what is unknown and how success will be measured.

## AgoraNet v3 code review and reuse decisions

Read-only baseline at `a724100`. Adapt the interaction and test boundaries in HumanLand's own schema. No shared accounts, imports from a running AgoraNet service or copied user data.

| Reviewed code | Decision |
| --- | --- |
| [Circle discovery](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/app/circles/page.tsx#L30-L82), [formation and purpose](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/circles.ts#L179-L344), [join and leave](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/circles.ts#L418-L510), [tests](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/tests/circles.test.ts#L97-L181) | Bring over purpose-led discovery, membership and repeat-safe actions. Use a question board instead of a public roster. Add purpose history later. Drop paid gates and alternate profiles. |
| [Private saves](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/saved.ts#L1-L103) and [search](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/search.ts) | Preserve private intent and check visibility again when opening content. Start with circles. Expand to approved findings and version changes. No save counts for rankings. |
| [Feed sections](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/app/feed/FeedSections.tsx#L208-L390) and [Pollinator](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/app/pollinator/page.tsx) | Give members control of sources. Try “Surprise me” within filtered results. Later surface unanswered questions and contradictory evidence, with reasons for each suggestion. |
| [Profile](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/app/profile/page.tsx#L63-L145) | Keep optional self-description and interests. Offer built-in avatars. Exclude identity switching, financial panels and automatic activity disclosure. |
| [Inbox](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/notifications.ts#L16-L114) | Group repeated updates, distinguish deadlines, respect mute and read state. Recheck permissions before drawing a preview or following a link. |
| [Chamber framing](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/chambers.ts#L210-L273) and [action log](https://github.com/AgoraNetLegacy/agoranetv3-platform/blob/a724100ebd9da3d43f14b5986538f5b0b37426ba/lib/circles.ts#L594-L642) | Use editable prompts and evidence of follow-through. A volunteered observation is testimony with a source and date. It does not prove a causal claim. |

## V2-01 · Circles and private saves · local implementation

- **Explore** shows three illustrated examples, or up to three joined or privately saved circles. Six starter topics cover water, housing, governance, education, energy and health. Artwork is local SVG. No fake activity or traction figures.
- **Circles** supports search across name, purpose, topic and opening question. Joined and Saved filters belong to the current member. Surprise me samples the visible results. A save does not join a circle.
- **Formation** requires an active lab membership, a unique name, topic, purpose and opening question. Creating joins the creator. A demo membership can start three circles. Their descriptions remain visible to all active members after leaving. Circle editing, archival and moderation are follow-up work.
- **Question board** allows one current question per joined membership. Replace or remove it, or leave to remove it. Any active member may join. A board is unsuitable for secrets. There is no roster. Members see the handles of contributors. The local operator can read the database.
- **Workshop handoff** checks membership and the question's current circle again on the server. The link carries opaque references to the circle and optional board entry. Only an editable title and question enter the form. No automatic invitations, publication, role grant or shared workshop link. Copies already made in workshops survive removal.
- **Data** lives in two additive tables, LabCircle and LabCircleLink. The latter is unique per membership and circle. Requests use the local origin, session lock, active membership, current handle, bounded JSON and lab budgets. Revoked authors disappear from the board. Saves are private to the account in the UI. No analytics destinations.
- **Limits** include full local directory reads, a shared workshop traffic budget and no circle-specific report workflow. This design is for small fictional groups. Add pagination, abuse handling, retention rules and independent budget tests before a larger trial.

### Try it on a local clone

Stop the old demo, run `git pull --ff-only` on `work/passkey-lab`, then `npm run demo`. The demo regenerates Prisma, applies migrations and seeds examples. Preserve the existing local database.

1. Open [Explore](http://localhost:3000/) and [Circles](http://localhost:3000/circles). Search “water” or use Surprise me.
2. Sign in through Membership with a fictional passkey account and activate a demo membership. Return to Water commons. Save it privately, then join.
3. Share a fictional question. Use it to open the private workshop form. Check that the three framing prompts are empty. Close the form without submitting to avoid creating a workshop.
4. In a second browser profile, use a different active fictional account. Verify that the save is invisible, the board requires joining and the workshop remains inaccessible. Leave with the first account and refresh the second. The question should disappear.
5. Reproduce with `npm run test:isolated`, `npm run test:reads`, `npm run typecheck` and `npm run build`. The [browser exercise](../scripts/test-passkey-browser.mjs) must use a disposable local demo with virtual credentials. Never point it at a personal database.

## Delivery order after V2-01

| Milestone | Visible experience | Acceptance check |
| --- | --- | --- |
| V2-02 · Welcome and profile | One “Create account” flow, optional built-in avatar, short bio, interests and an audience preview. Pick a circle and return there after sign-in. Offer a private home with next turn and saved items. | Skip every optional field. Recover the same membership. Another account sees only deliberately shared fields. No profile search by contact information. |
| V2-03 · Group stewardship | Version the purpose, explain rules before joining, archive circles, name a steward and provide mute, block, report and independent appeal. Allow a workshop facilitator to issue an explicit invitation with recipient consent. | A founder cannot read another member's workshop. Leaving or blocking withdraws future suggestions. Appeals remain available when speaking turns are spent. Test revocation, outage recovery and keyboard use. |
| V2-04 · Following and inbox | Follow topics, groups and approved findings. Offer chronological “Following”, upcoming turns and a private reading list. Bundle reminders and corrections. Add read, mute, unfollow and clear controls. | A correction generates one notice per subscriber. Recheck access at read time. Removed content leaves no preview. No email, phone, contact import or automatic subscription. |
| V2-05 · Find a useful contribution | Browse “Needs evidence”, “Question an assumption” and “Ready for a test”. Let members acknowledge a source or a clarifying objection. Compare two arguments in the reasoning map. | A thousand repeated acknowledgements change no ballot, placement, turn budget or finding. Include an accessible list alternative and preserve minority reasoning. |
| V2-06 · Institution projects | Turn a consented finding into a proposal naming the responsible body, its authority, a rule to change, safeguards, experiment, measurable outcome, volunteer and review date. Show an action history and compare expected and observed results. | A reader can trace a decision to evidence, see what failed and locate a correction. Volunteering is opt-in. Publication requires new review. No fundraising or external actions. |
| V2-07 · Optional collaboration | Evaluate mutual-consent introductions and small project conversations after blocking, reporting, retention and abuse budgets are proven. | Decline quietly, revoke access and report without joining. No unsolicited direct messages. Defer the feature if those protections cannot be supported. |

## How to evaluate progress

Use seeded scenarios before seeking independent review. Ask a new reader to find a question, explain its audience, frame a workshop, challenge an assumption, find the dissent and identify the next decision-maker. Record failures at each step. Measure whether a reader can tell what changed after follow-up. Avoid follower totals, time on site and page views as success criteria.

For each slice, test guest, pending, active, revoked, expired and switched sessions, cross-circle links, concurrent writes, mobile layout, keyboard navigation, failure and retry. Check all public outputs for private text and vote markers. Keep ranking rules inspectable and provide a chronological path. Before any real pilot require a separate owner decision, independent restore, accessible appeals, operating and moderation plans, privacy review and clear admission limits. No enrollment, deployment, external transaction or outreach is authorized by this plan.
