# HumanLand v2 · From a shared question to a better institution

23 December 2026 · AGPL-3.0 · local fictional preview on `work/passkey-lab`

**Product decision.** Make it easy to find people who care about the same problem, investigate it together and come back to see what changed. HumanLand is free to use and open source. A person can read a finding without signing in. Participation uses one pseudonymous handle per account. No legal identity, dual faces, mandatory wallet, fees, balances, advertising, paid reach, tokens, registration grants or rewards.

This plan extends [v1.1](HumanLand-Implementation-Plan-v1.1.md). Keep its HL-01 through HL-15 obligations and the [review status](REVIEW-STATUS.md) as the evidence register. V2-01 through V2-07 are available for local review. Collaboration is a bounded fictional evaluation. No dates imply a release.

**Next after V2-07.** The [V3 roadmap](HumanLand-Implementation-Plan-v3.md) brings issues, Circles, workshops and approved projects together. Start with one fictional water-access issue. Keep the membership, review, volunteer privacy and release boundaries below. No existing consent grants permission to copy private content into the library or distribute it through external archives.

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
- **Formation** requires an active lab membership, a unique name, topic, purpose and opening question. Creating joins the creator. A demo membership can start three circles. Their descriptions remain visible to all active members after leaving. V2-03 adds purpose and rule revisions, archiving and question review.
- **Question board** allows one current question per joined membership. Replace or remove it, or leave to remove it. Any active member may join. A board is unsuitable for secrets. There is no roster. Members see the handles of contributors. The local operator can read the database.
- **Workshop handoff** checks membership and the question's current circle again on the server. The link carries opaque references to the circle and optional board entry. Only an editable title and question enter the form. No automatic invitations, publication, role grant or shared workshop link. Copies already made in workshops survive removal.
- **Data** lives in two additive tables, LabCircle and LabCircleLink. The latter is unique per membership and circle. Requests use the local origin, session lock, active membership, current handle, bounded JSON and lab budgets. Revoked authors disappear from the board. Saves are private to the account in the UI. No analytics destinations.
- **Limits** include full local directory reads, a shared workshop traffic budget and a small, account-based review pool. This design is for small fictional groups. Add pagination, abuse handling, retention rules and independent budget tests before a larger trial.

### Try it on a local clone

Stop the old demo, run `git pull --ff-only` on `work/passkey-lab`, then `npm run demo`. The demo regenerates Prisma, applies migrations and seeds examples. Preserve the existing local database.

1. Open [Explore](http://localhost:3000/) and [Circles](http://localhost:3000/circles). Search “water” or use Surprise me.
2. Sign in through Membership with a fictional passkey account and activate a demo membership. Return to Water commons. Save it privately, then join.
3. Share a fictional question. Use it to open the private workshop form. Check that the three framing prompts are empty. Close the form without submitting to avoid creating a workshop.
4. In a second browser profile, use a different active fictional account. Verify that the save is invisible, the board requires joining and the workshop remains inaccessible. Leave with the first account and refresh the second. The question should disappear.
5. Reproduce with `npm run test:isolated`, `npm run test:reads`, `npm run typecheck` and `npm run build`. The [browser exercise](../scripts/test-passkey-browser.mjs) must use a disposable local demo with virtual credentials. Never point it at a personal database.

## V2-02 · Welcome, profile and private home · local implementation

**Entry.** Choose an example circle before sign-in or start at [guided account setup](http://localhost:3000/passkeys?start=1). Register a fictional handle and confirm the passkey. In an unrestricted local demo, an explicit activation issues and consumes one fictional invitation atomically. A sealed cohort keeps its existing organizer and witness rules. Recovery preserves the membership and its profile. The advanced lab controls remain under Membership.

**Choice.** Skip the profile or select a built-in avatar, a 180-character introduction and interests. Initials and the existing handle are the default board identity. Each extra field is private by default. The same projection drives the live preview and the attributed question. Opting in affects existing and future questions on every joined board. Any active member can join, so treat shared details as widely visible. The database operator can read stored data. No file upload, profile directory, contact discovery or alternate identity is introduced.

**Return.** The guided flow accepts a known fictional circle ID and builds the destination internally. Skipping or saving returns the member there without joining automatically. Explore shows the earliest unspent turn in an open account workshop plus links to private saves and joined groups. Cards prioritize saved and joined circles, fill vacancies from matching starter topics and then use the original example order. No behaviour tracking or popularity scores. The home view does not request drafts, ballot choices or contribution text.

**Control.** Open the handle at top right or choose Edit my profile. Clearing removes the optional values and sharing choices while retaining a version marker, handle and questions. Stale tabs must reload before overwriting later privacy changes. Changes take effect on subsequent reads. Previously viewed or copied content cannot be recalled. This remains a local experiment with no proof of unique humanity.

**Checks.** The [isolated cases](../tests/circles.test.ts) exercise simultaneous activation and saves, profile projection, invalid settings, revoked and expired sessions, and personal turn selection. The [mobile browser walkthrough](../scripts/test-profile-browser.mjs) covers the passkey flow, skipping, sharing, a workshop handoff, recovery and clearing. The [sealed cohort exercise](../scripts/test-cohort-browser.mjs) checks that witnesses cannot self-activate. Use isolated fictional data only.

## V2-03 · Circle stewardship and workshop invitations

**Authority.** Active members can read the current rules and previous versions. Only the joined creator can publish changes or permanently archive a member circle. The server checks the version at edit and join time. New creators see a notice before their handle is displayed as steward. Creators of older circles remain unnamed until they opt in. A creator can hide the handle. A volunteer shows their handle to the steward, and appointment shows it to joined members. A moderator may step down. Leaving clears the role. Example circles have no creator.

**Reports.** Each current board question can have one report. A report alone never hides it. The first eligible appointed moderator, then the joined steward, then the earliest eligible joined peer reviews it. Author and reporter are excluded. The affected author may appeal a hide decision. The original reviewer is also excluded from appeal. Blocked relationships are filtered when selecting reviewers. A case waits if nobody is eligible. A hidden question stays out of the board, templates and Following. Its author and assigned appeal reviewer can read it for review. Reasons use fixed categories. Replacement or removal ends the case. An author must remove a hidden question or win an appeal before replacing it. Archive keeps review and removal available. Review requests use the separate review budget but still share overall ingress limits.

**Limits.** This separates accounts, without proving independence of the people behind them. Assignment can change as members join, leave or block. A small group can lack an eligible reviewer. Members can remove and repost content. This is a local review experiment. Independent oversight, retention policy, abuse evaluation, protection for sensitive content, full accessibility testing and service outage procedures remain open. No workshop access, extra turns or voting authority accompany a Circle role.

**Invitations.** A facilitator can invite an active fictional handle during the opening round, once per workshop and recipient, up to 30 invitations per sender in a rolling day. The invitation discloses the facilitator handle and title. A pending invitation gives no workshop access. Acceptance checks the target session and handle, current facilitator, both active memberships, blocks, expiry and opening eligibility under the workshop lock. The first contribution, end of the opening round or 48 hours closes the opportunity. The recipient can decline privately or block the sender. The facilitator can withdraw a pending invitation by handle. The response intentionally does not disclose whether a handle is active, has blocked the sender or has declined. A poll already open keeps its original electorate.

**Private controls.** Blocking hides each other’s questions and cancels pending invitations between the accounts. Unblocking does not restore invitations. It cannot erase previous copies or remove participants from existing workshops. Muting ends following and suppresses home suggestions for the circle. Leaving also clears the question. Separate private saves remain accessible in the Saved filter. Archive closes joins and prompts. Workshop copies are independent.

### Local review

Use a fictional creator, author, reporter and volunteer in separate browser profiles. Join the same member circle. Have the volunteer offer to moderate and the creator appoint them. Have the reporter follow the circle and report the author’s question. Hide it as moderator. Check Explore and try the author’s appeal with the keyboard. The creator can now review independently. Verify that restoring the question returns it to Following. A separate workshop invitation should allow only the intended account to join. The automated local Chrome walkthrough uses four fictional passkeys and an isolated database.

## V2-04 · Following and inbox

The [Inbox](../app/inbox/page.tsx) is an active member’s private workspace. Explore shows an unread count, shortcuts, the next available turn and up to ten recent items from Following. Reload or navigate to refresh.

- **Subscriptions** are explicit. Profile interests only suggest circles. A followed topic surfaces unjoined circles from the directory. Only circles created since following trigger topic alerts. Questions require joining a circle and separately following its board. Muting a topic or finding pauses updates. Resuming starts at the current time or published version. Muting a circle stops its board follow.
- **Following** orders current shared questions, topic discoveries and followed public records by date. A replacement question has a fresh identifier. A new approved correction or follow-up creates one notice per subscribed membership per version. A reopened latest version shows an under-review label. Finding alerts contain the public title and version, with a link to the record. Unpublished drafts and ballots never enter the query.
- **Updates** lists open, unspent turns by deadline and groups pending invitations into one reminder. Invitations show the earliest expiry. Changes to the invitation set or a turn deadline create a fresh reminder. Read, unread and clear change only the current member’s notices. Clearing leaves the original item in place.
- **Reading list** brings together saved circles and saved public findings. Saving a record does not follow it. Unfollowing preserves the save. Only the current membership can see these preferences in the app.

[Server queries](../lib/inbox.ts) rebuild activity in one database snapshot. Opening the destination runs that page’s own permission checks. Read and clear actions validate the session, expected handle and current visibility. Marks contain a membership reference, an opaque event key and a cleared flag. The app stores no notification body. Hidden or removed questions disappear on the next request. Already rendered pages cannot be recalled. The local operator can inspect the database.

**Limits for review.** This small fictional lab reads the eligible set on demand. Production work would need pagination, load measurements, mark retention and deletion rules, accessibility review and independent privacy testing. No background delivery, contact import, real enrollment or new voting authority. Passkeys establish account control. Human uniqueness remains unproven.

## V2-05 · Find a useful contribution

[Explore](../app/contribute/paths.tsx) offers three questions a reader can work on. The [selection rules](../lib/contribution-paths.ts) are explicit. A member may encounter the same statement in a path and in Sources & objections. Repetition and acknowledgements are never sorting inputs.

| Path | What qualifies | Reader’s next step |
| --- | --- | --- |
| Needs evidence | Evidence claim or causal hypothesis with no source URL attached to that original | Identify the observation or document that would help. Other replies may already contain evidence. |
| Question an assumption | Author labelled the statement an assumption | Ask whose circumstances were overlooked. |
| Ready for a test | Author labelled the statement a proposal | Suggest a measurable trial. This label grants no approval to act. |
| Sources & objections | Attached source, counterargument or explicitly disputing source | Open the original and optionally acknowledge the source or the objection separately. |

**Practice and private work.** Six fixed exercises are visibly fictional and require no membership. Choosing a linked Circle grants no access to its questions. [Private discovery](../lib/useful-contributions.ts) requires an active demo membership and participation in the account-backed workshop. It selects revealed initial contributions and shared responses, newest first with a stable ID tie-breaker. The viewer’s own unrevealed contributions are excluded. Blocked or revoked authors and restricted contributions are excluded, including for reviewers. Public records, votes, draft text, edit history and private moderation notes have no place in these cards. Server reads use a consistent snapshot. Opening an original rechecks workshop access. A loaded page cannot be recalled.

**Acknowledging a contribution.** The server checks the session, expected handle, current workshop, shared state, eligibility and correction count. Readers can undo a mark. Authors cannot mark their own work. A correction retires the previous signal until the reader reviews and acknowledges again. The [database constraint](../prisma/migrations/20261223000035_useful_contributions/migration.sql) permits one row per contribution, membership and kind. A reader sees only their own selection. The author sees a yes/no indication for each kind without counts or names. Small groups and timing can reveal who responded. The database operator can inspect membership links. Revocation and blocking suppress display, without erasing historical rows.

**Comparison.** The [reasoning map](../app/components/reasoning-map.tsx) lets a reader choose two visible originals within one phase and cycle. Even identical words with different source relationships remain separately selectable. List view presents all accessible originals in discussion order, including objections and author corrections. Wording hints flag possible differences in numbers, negation and direction. They do not evaluate truth. Changing the view writes nothing.

**Review boundaries.** [Tests](../tests/account-workshop-lab.test.ts) repeat one acknowledgement 1,000 times below the HTTP layer, checking stored records, ordering, turn use, ballots and a finding. Separate tests exercise request ceilings. This does not measure network capacity or establish human uniqueness. The lab loads matching items on demand. Production needs pagination, deletion policy, independent accessibility testing and review of inference risks in small groups. No notification, reward, external transaction or real enrollment is involved.

## V2-06 · Institution projects

**Start with evidence.** [Projects](../app/projects/page.tsx) offers a fictional water access trial that works without an account. Changing the slider writes nothing. One versioned project can follow each account-backed workshop with a published finding. A Circle role, saved finding or invitation alone grants no project access. The latest finding supplies the source version and the original disagreement. No private turns, votes or moderation records are imported.

**Make a falsifiable proposal.** The facilitator enters the institution, authority, proposed rule change, evidence reference, safeguards, experiment, metric with units, direction, numeric threshold and calendar review date. At least and at most both include equality. A result records an observation and explanation against the previous approved baseline. A correction can change the plan or fix an observation but must explain the change and retain a result if already reported. Each edition links back to its source and the previous edition. A source change requires a reviewed correction to an existing published project. Reopening a phase pauses publication. Earlier editions remain visible as history.

**Renew consent.** [The server](../lib/institution-projects.ts) checks the current account, workshop, latest finding, published version and draft identity. Workshop writes serialize against the existing workshop lock. Only the facilitator can prepare, replace, discard or publish. A new preview starts with all decisions pending. Every participant can approve, decline or change their decision until publication. The server checks unanimous approval from the current roster and active memberships at publication. A revoked reviewer can stall publication. There is no bypass or automatic approval on the review date.

**Visibility.** Each member sees their own decision and whether everyone approved. The public directory and history select published editions only. The public finding export and digest do not cover the project. Publication creates no external record or notification. After publication each active participant can volunteer for the project, independently of consent. Unblocked workshop peers can see a volunteer’s handle across editions until withdrawal. Withdrawal remains available during a source pause. A revoked membership hides the offer. The local operator can inspect database rows, including decisions. Already loaded pages cannot be recalled.

**Limits.** Evidence is a human-reviewed text reference. Participants must check proposed text for private details. Review dates are displayed without scheduling. The preview does not validate evidence, authorize institutions, contact volunteers, handle money or establish human uniqueness. Production work would need pagination, a policy for unavailable reviewers, independent accessibility and privacy evaluation and a retention policy.

## V2-07 · Optional collaboration

**Decision for the local evaluation.** Limit collaboration to two active volunteers on the same approved project version. Every volunteer must separately choose to be available. The [guest exercise](../app/projects/practice.tsx) explains the choices without a database write. The [workshop controls](../app/projects/introductions.tsx) let either party stop. A facilitator, steward or other workshop member has no special reading privilege.

| Stage | What the application permits |
| --- | --- |
| Opt in | An active workshop member with a volunteer offer enables introductions for this published version. Only other opted-in, unblocked volunteers see availability. |
| Request | One text-free invitation. A crossed request cannot accept it. The recipient can accept, quietly decline, block, or report and block without joining. The sender may cancel. |
| Decline | The sender sees the same sent state until expiry. There is no decline notice, read receipt or retry through another project during the seven-day waiting period. Other changes such as blocking may be inferable in a small workshop. |
| Conversation | Either participant may go first. Then alternate up to ten turns total, with 280 characters per plain-text note. The two volunteers can read the notes from their private workspace. Inbox entries display the project title and an action without a name or excerpt. |
| Close | Ending, disabling introductions, withdrawing, blocking, membership revocation, a new published edition or a changed or reopened source ends affected conversations and erases their notes. Unblocking cannot restore them. A new edition requires new opt-in. |

**Abuse controls.** [Server checks](../lib/project-collaboration.ts) bind writes to the active session, expected handle, current workshop roster, edition, opt-in keys, exact pair, conversation and turn. A request expires seven days after creation even when accepted later. The rolling 24-hour limits are three requests sent and five received per membership across workshops. The next request between a pair must wait seven days even after an early cancellation or decline. The server serializes competing requests and rechecks blocks. Safety actions share the review request budget, so spending conversation turns cannot by itself prevent a report. Local rate limits cannot guarantee availability or stop an operator with many accounts.

**Review and deletion.** Report and block records a category, the subject membership reference, timestamps and an optional single note explicitly selected from the other volunteer. No reporter field, transcript, workshop title or vote is copied to the queue. The block itself is linked to both accounts. The local operator can infer relationships and inspect database rows. While the demo runs, use `npm run projects:reports` in a private terminal to view open reports, then `npm run projects:reports -- resolve REPORT_ID` after review to erase one entry. Review never unblocks a peer, changes workshop rights or triggers an automatic account penalty. No outside recipient is contacted.

The [retention routine](../lib/project-retention.mjs) removes expired exchanges and reports on demo startup, committed collaboration actions or `npm run projects:reports -- purge`. Reads enforce expiry independently. Closed pair metadata persists until the seven-day expiry to enforce limits. Reports and selected excerpts expire after 14 days or on earlier resolution. The opt-in itself lasts until disabled or invalidated. Blocks stay until the blocker removes them in Circles. Inbox marks contain opaque keys. Database downtime can delay physical deletion. Existing browser pages, operator terminal output and backups cannot be recalled.

**Evaluation boundary.** This is a local prototype. No end-to-end encryption, independent operator oversight, content filtering guarantee or claim of unique humans. A real pilot needs independently evaluated response procedures, retention including restores, accessibility and abuse testing, and an explicit decision about opening enrollment. No general-purpose messages, public profiles, external delivery or new voting authority.

## Delivery order after V2-02

| Milestone | Visible experience | Acceptance check |
| --- | --- | --- |
| V2-03 · Group stewardship | Version the purpose, explain rules before joining, archive circles, name a steward and provide mute, block, report and independent appeal. Allow a workshop facilitator to issue an explicit invitation with recipient consent. | A founder cannot read another member's workshop. Leaving or blocking withdraws future suggestions. Appeals remain available when speaking turns are spent. Test revocation, outage recovery and keyboard use. |
| V2-04 · Following and inbox | Follow topics, groups and approved findings. Offer chronological “Following”, upcoming turns and a private reading list. Bundle reminders and corrections. Add read, mute, unfollow and clear controls. | A correction generates one notice per subscriber. Recheck access at read time. Removed content leaves no preview. No email, phone, contact import or automatic subscription. |
| V2-05 · Find a useful contribution | Browse “Needs evidence”, “Question an assumption” and “Ready for a test”. Let members acknowledge a source or a clarifying objection. Compare two arguments in the reasoning map. | A thousand repeated acknowledgements change no ballot, placement, turn budget or finding. Include an accessible list alternative and preserve minority reasoning. |
| V2-06 · Institution projects | Turn a consented finding into a proposal naming the responsible body, its authority, a rule to change, safeguards, experiment, measurable outcome, volunteer and review date. Show an action history and compare expected and observed results. | A reader can trace a decision to evidence, see what failed and locate a correction. Volunteering is opt-in. Publication requires new review. No fundraising or external actions. |
| V2-07 · Optional collaboration | Evaluate mutual-consent introductions and small project conversations after blocking, reporting, retention and abuse budgets are proven. | Decline quietly, revoke access and report without joining. No unsolicited direct messages. Defer the feature if those protections cannot be supported. |

## How to evaluate progress

Use seeded scenarios before seeking independent review. Ask a new reader to find a question, explain its audience, frame a workshop, challenge an assumption, find the dissent and identify the next decision-maker. Record failures at each step. Measure whether a reader can tell what changed after follow-up. Avoid follower totals, time on site and page views as success criteria.

For each slice, test guest, pending, active, revoked, expired and switched sessions, cross-circle links, concurrent writes, mobile layout, keyboard navigation, failure and retry. Check all public outputs for private text and vote markers. Keep ranking rules inspectable and provide a chronological path. Before any real pilot require a separate owner decision, independent restore, accessible appeals, operating and moderation plans, privacy review and clear admission limits. No enrollment, deployment, external transaction or outreach is authorized by this plan.
