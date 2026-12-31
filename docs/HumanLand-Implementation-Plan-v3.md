# HumanLand V3 · The living library and Living Ledger

24 December 2026 · Development roadmap for `work/passkey-lab` · Local fictional development only

**Recommendation.** Build a useful issue page now. Give each issue a stable identity and a history that readers can check. Prove that another host can recover the library before deciding whether to publish a single fingerprint to Midnight. Keep improving discovery and onboarding while that research proceeds.

**The promise to a reader.** You can see what a community believed, which evidence it relied on, who had the authority to act, which predictions failed and why the conclusion changed. You can challenge today's account without erasing yesterday's disagreement. A future community should be able to continue the work even if the original operator disappears.

This plan extends the [original implementation plan](HumanLand-Implementation-Plan-v1.1.md) and [V2 community plan](HumanLand-Implementation-Plan-v2.md). The [review register](REVIEW-STATUS.md) tracks working features and unresolved evidence. The first implementation covers fictional reading, comparison a local correction workflow and a local recovery rehearsal. Neither this document nor a successful local demonstration authorizes recruitment, public release, external storage, transactions, outreach or a change to AgoraNet or the main branch.

## Current build checkpoint

The [V3/V4 implementation audit](V3-V4-AUDIT.md) records what has been tested and what still requires independent evidence. Unique-human research is paused. Keep existing participation limits and avoid describing membership totals as distinct people.

**V3-08 local research.** [Research notes and workshop handoff](RESEARCH-NOTES.md) support manual review and optional selections from bundled evidence. Live model quality and reader comprehension remain open.

See [the pilot plan](PILOT.md) for the next contributions, required demonstrations and conditions for stopping. All pilot reviews remain open.

V2-07 volunteer introductions remain in place. V3-01 reading, V3-02 local correction review and local parts of V3-03, V3-05 and V3-06 are available in the [local library](http://localhost:3000/challenges). Three fictional cases start with twelve editions. An issue ID resolves to the latest local edition. Add `?edition=5` to cite a particular version or use [the Water comparison](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison). Only the selected edition supplies its evidence, workshop starter and download.

**V3-02 local policy.** Use [the correction workflow](DEMO-GUIDE.md#v3-02--review-a-correction) to add a dated result, reason, new source and next question. A distinct reviewer approves the exact edition. A third demo account publishes it. A revision clears approval. The predecessor, target and earlier dissent cannot change. The [review register](REVIEW-STATUS.md#v3-02--local-correction-review) describes the scope and gaps. This policy is for fictional testing only.

Keep the bundled records in `lib/issues/catalogue.ts` and their checksums in `lib/issues/releases.json` fixed. Local database corrections extend that history. Never append a new bundled edition over an existing local sequence or regenerate earlier checksums to make tests pass. Plan an explicit migration before changing any bundled history. Anyone controlling the database or checkout can still substitute records.

**V3-07 local discovery.** [Explore](http://localhost:3000/) now supports voluntary filters, chronological ordering, action-specific case links, circle suggestions, a private edition bookmark and assigned correction shortcuts. The three regions are fictional examples. Existing profile sharing and follows are independent. See [the review register](REVIEW-STATUS.md#v3-07--discovery-and-participation) for selection rules and privacy checks.

**V3-03 local snapshot.** [The browser and command-line readers](DEMO-GUIDE.md#check-a-saved-issue-edition-locally) compare complete saved directories, including local corrections. This is a fixed registry with on-demand snapshots. The optional [signed release chain](SIGNED-RELEASES.md) orders explicit releases. Independent freshness evidence remains open.

**V3-05 and V3-06 local rehearsal.** [Two local copies and a clean reader](DEMO-GUIDE.md#recover-the-public-library-offline) exercise missing files, rollback, conflicts and manual holds. The script-free HTML includes the public case histories. Operators can [build and audit individual mirrors](SIGNED-RELEASES.md#maintain-one-mirror-per-operator) against signed references and holds. The [standalone reader](OFFLINE-RESTORE.md) restores permitted histories from a mirror without bundled narratives. Independent storage, withdrawal distribution, a second operator and immutable project references remain open.

**Next.** Repeat recovery with an independent operator and separately held verification material. Test the flow with a person on a narrow screen and keyboard. Keep restoration ahead of any Midnight release decision.

**V4 reader test.** The [evidence and accountability exercise](HumanLand-Implementation-Plan-v4.md) explores inquiry versus endorsement, shared sources and corrections that reach dependent decisions. As part of V3-03, check that readers can resolve a citation to one exact approved edition and distinguish it from the latest version. Use the existing Water comparison as the example. Keep personal endorsements, derived dependencies and notifications outside the archive. No new public fields, migration or V4 feature is needed to finish V3-03.

**V3-04 local evaluation.** The [archive comparison](MIDNIGHT-ARCHIVE.md) tests two conflicting, validly signed histories against a known local contract. Signed copies remain the offline baseline. A separate reader process on the same host is only a rehearsal for an independent witness.

## What to build next

Keep the milestone numbers as stable references. The order below reflects dependencies. The social improvements in V3-07 can start as soon as there is one usable issue. The preservation and recovery trials precede a decision about blockchain.

| Order | Milestone | Deliverable | Evidence needed to move on |
| --- | --- | --- | --- |
| 1 | V3-01 · Living library | One complete Water page with a visible entry from Explore, then Housing and Governance | A guest can find the question, inspect a claim, locate dissent, try an action and explain the correction on a phone and with a keyboard. |
| 1 | V3-02 · Issue identifiers and editions | Stable IDs from the first fixture, explicit publication previews, dated versions and change reasons | A rename preserves links. A revised preview loses prior approvals. Two competing publishes cannot both become the next edition. |
| 2 | V3-07 · Discovery and participation | A clearer home, interest choices, optional region, active Circles and ways to contribute | A first-time visitor finds relevant work without signing in. A returning member can resume, change interests and clear preferences. No inferred location or popularity advantage. |
| 2 | V3-03 · Verifiable history | Downloadable editions, linked receipts, a full directory snapshot and offline comparison | Browser and command-line checks agree. A reader with a separately retained reference detects a substituted file, missing issue, incompatible history or stale directory. |
| 3 | V3-05 · Distributed preservation | Two independently maintained copies of the approved public archive, first rehearsed as isolated local copies | A copy survives loss of its peer. An independent reader can identify missing files and reconstruct the index. Measure storage, retrieval, maintenance and removal risks. |
| 3 | V3-06 · Independent restoration | A clean installation reads the public archive with the original host offline | Recover every permitted edition, status, source reference, dissent and project link. No private tables, original credentials or founder service are needed. Repeat with an independent operator before claiming independence. |
| 4 | V3-04 · Midnight evaluation | Compare a local directory receipt on an isolated devnet with independently held signed snapshots | Document the additional protection, public metadata, costs, latency, failure recovery and independent verification. Keep the simpler approach if it meets the same need. Any public-network trial requires separate authorization. |
| Later | V3-08 · AI-assisted research | Test local tools for organizing sources, flagging assumptions and drafting attributed summaries | Human reviewers can trace every proposed claim, reject invented citations, retain minority views and publish with AI disabled. |

The existing [HL-01 through HL-15 obligations](REVIEW-STATUS.md#implementation-plan-traceability) stay open where evidence is missing. Prioritize privacy regressions, accessible appeals and recovery. Retain the existing admission regression tests. Keep the separate Midnight private speaking-turn experiment reproducible. Its public-testnet and application receipt work remains unresolved. Library work can proceed offline.

## First build and content strategy

Start with a single end-to-end example using the existing **Water commons** Circle and the fictional refill exercise in **Projects**. A public issue page introduces the question. It links to a Circle, the guided exercise and any explicitly approved findings or project editions. Opening a link never joins a Circle, enrolls an account, imports a draft or grants workshop access. For an unpublished issue or one with no discussion yet, show that state honestly. Never simulate people, endorsements or discussion activity.

For the first pull request, add a typed, versioned fictional fixture, a searchable **World challenges** entry on Explore, a stable issue route, a source and dissent view, a version comparison and a next action. Begin with static approved examples. Defer new database tables for collaborative editing until the reading flow works. Test old public-record downloads alongside this change. No wallet, chain service or new personal information is needed.

**Content target.** Grow from one complete example to three, then evaluate twelve categories with five well-researched issues each. Five starting questions per issue would yield 60 issue pages and 300 discussion prompts. These are editorial goals. A question is an invitation to investigate. It is never evidence of community agreement.

| Category | Illustrative starting question |
| --- | --- |
| Housing | What prevents households from finding suitable homes near work? |
| Water | Which households still lack practical access to safe drinking water? |
| Healthcare | What keeps preventive care out of reach? |
| Education | How could students reach learning support regardless of family resources? |
| Governance | Who should explain a missed public commitment when several agencies share responsibility? |
| Artificial intelligence | How should institutions distribute the benefits and risks of automation? |
| Environment | How should a community measure ecological costs when choosing an investment? |
| Justice | Which conditions contribute to harm and which interventions reduce it? |
| Food | How can local food systems withstand supply disruptions? |
| Peace | Which institutional incentives make peaceful resolution more likely? |
| Economics | How are gains from higher productivity distributed? |
| Information | How can readers verify the origin and context of a public claim? |

These topics can span multiple Circles. Preserve existing topics such as Energy and existing subscriptions. Map themes explicitly and preserve members' chosen interests. Each issue starts with five prompts.

1. Who is affected?
2. What evidence would change our view?
3. Which alternative explanation fits?
4. Who could change the rule?
5. What outcome would make us revise the intervention?

**Editorial review.** Label fictional examples throughout the page and export. A real issue needs dated source checks, a defined population and geography, limitations, counterevidence and a review date. Distinguish measured observations, testimony, inference and value judgments. Record uncertainty and missing data. A reviewer checks the original source, its relevance and permission to quote or preserve material. Link to third-party material unless rights permit a copy. Mark changed or inaccessible sources visibly. Before using a real issue, agree who maintains it, how affected communities can challenge its framing, and who independently hears an appeal.

## What each issue page contains

The current view is a readable synthesis. Preserve a link to the first framing, the latest approved edition, its review status and a comparison with any earlier edition. Date each change and show what prompted it.

| Section | What readers should find |
| --- | --- |
| The problem | A neutral question, scope, public objective, baseline and definition of success. Preserve the original wording when the framing changes. |
| Human impact | Affected groups, unequal effects, scale, geography, time period and gaps in measurement. Avoid identifying personal details. |
| What we know | Each claim linked to a source, publication date, access date, method, limitations and counterevidence. |
| What we assume | Explicit assumptions, confidence, challenges and observations that could overturn them. |
| Root causes | Competing explanations, causal mechanisms and evidence for and against each. Distinguish symptoms from causes. |
| Existing systems | Institutions, powers, incentives, constraints, current responses, historical changes and people left out. |
| Proposed solutions | Alternatives, responsible body, authority, rule change, safeguards, trade-offs and dissent. Link to approved V2 projects. |
| Experiments | Baseline, target, units, method, review date, observed results, failures and limitations. Keep the expected result visible after the outcome arrives. |
| Unresolved disagreements | Minority reasoning, unanswered objections and evidence that might resolve them. Preserve a dissenting view even when it receives little support. |
| Progress history | A dated sequence of editions, reopenings, follow-ups, corrections and withdrawals, each with a reason, predecessor and receipt status. |

On the home page offer **What matters to you**, **World challenges**, **Near you**, **Needs your perspective**, **Challenge an assumption**, **Help build a solution** and **What we’ve learned**. Start with World challenges and one concrete next step. Allow voluntary interests and broad regional filters, a clear chronological view and an explanation of why each item appeared. Never infer authority from account counts, spending, likes or repetition.

## A worked example

**HL-WATER-0001 · Universal access to clean drinking water** is a fictional record. The small experiment below evaluates walking access to refill points. It cannot establish water quality or universal access.

| Edition | What the reader learns |
| --- | --- |
| 1 | The group asks which of 100 fictional homes lack a usable route to a free refill point. |
| 2 | A route map and a service inventory suggest a gap across the highway. The group records the limits of each source. |
| 3 | A participant challenges the assumption that water supply alone explains the gap. Others question whether the map represents accessible routes. |
| 4 | A fictional water board proposes two temporary sites and keeps existing taps open. The trial aims for at least 90 homes within ten minutes on foot. |
| 5 | A first count suggests 81 homes qualify. The trial misses its target. The report preserves the disagreement over route access. |
| 6 | A walking audit identifies nine routes through a locked gate. The corrected count is 72, a shortfall of 18. The next question asks where a replacement site would help. |

A visitor can compare 81 with 72, inspect the reason, see the original target of 90 and follow the underlying public record. Trying a different slider value never changes an approved edition. The example illustrates the proposed workflow and carries no blockchain confirmation.

## How the Living Ledger works

### Three layers

| Layer | Responsibility | Proposed implementation |
| --- | --- | --- |
| Working application | Private deliberation, seven phases, objections, consent, moderation, optional collaboration and the current reading view | HumanLand and PostgreSQL. Keep ordinary use independent of external networks. |
| Public knowledge archive | The exact approved editions, references, receipt files, directory snapshots and human-readable copies | Versioned JSON plus Markdown and a documented importer. Keep independent copies. Evaluate IPFS only if access, stewardship, licensing and retention requirements can be met. |
| Independent verification | Evidence that a reader's copy corresponds to a previously witnessed release | Begin with separately distributed signed directory receipts and offline comparison. Evaluate Midnight for an additional public checkpoint later. |

**Current foundation.** The [finding exporter](../lib/public-record.mjs) and [schema](../lib/public-record-schema.mjs) already calculate SHA-256 checksums for canonical v2 and v3 finding records. The [browser verifier](../app/verify) and [offline checker](../scripts/verify-record.mjs) can compare them with a separately retained reference. Reopening can change the current finding export. The existing checksum does not cover the separate V2 project history. The [signature lab](../pq-demo) and [Midnight experiment](../midnight-demo/README.md) are separate demonstrations. The local issue catalogue and edition checks are available. Independent directory verification, replicated issue archives and live library anchoring remain open.

### Publication and corrections

1. **Assign an identity.** Pair a registry namespace with a stable issue ID. Keep the ID through title, category and status changes. A split or merge creates explicit links and preserves the older entries. A fork records its parent registry and last shared checkpoint.
2. **Prepare an exact public preview.** Build it from an explicit public field list. Reference each approved finding and project by immutable edition and digest. Capture the approved snapshot at release time so later changes to the source cannot silently change an older edition. Keep existing finding formats readable. Give issue editions and project snapshots their own format versions.
3. **Review publication.** Record the applicable policy version and authority. Retain the existing workshop consent requirement for workshop publications. Require separate approval for newly synthesized issue text. Show what would be archived, mirrored and potentially retained permanently. Any edit resets approval. Block unresolved privacy or authorization objections. Keep individual approval records private.
4. **Append atomically.** Validate the expected previous edition and digest, allocate the next sequence number, store the approved bytes, and queue one export in a single transaction. Retry with a stable publication ID. Reject stale edits, conflicting predecessors and duplicate sequence numbers. A network outage must leave the local publication and prior evidence intact.
5. **Issue a receipt.** Include namespace, issue ID, sequence, event type, predecessor digest, content digest, schema and canonicalization versions, algorithm, release time and policy reference. Keep the receipt separate from the bytes it describes. Use established libraries. Identify the publishing authority and key version for signed releases. Support independently supplied verification keys, rotation, revocation and recovery.
6. **Correct in public.** Append a reasoned event for a correction, follow-up, reopening or supersession. Highlight the latest status wherever a historical edition appears. Never silently retarget an old link or discard a missed prediction. A new review can reject a claim while preserving evidence that it was once published.

### Protect the entire directory

A receipt for one known page cannot tell a reader that another issue has disappeared. At each public archive release, produce a deterministic directory manifest sorted by namespace and issue ID. Include every registered public issue, its current edition number and digest, status, and any successor links. Preserve withdrawn IDs with minimal safe status records when permitted. Include the release sequence, previous manifest digest, format and entry count. Retain prior manifests and distribute independent copies. Start with a single digest of the full manifest. Consider a standard Merkle tree only if partial verification becomes necessary.

**Verification experience.** Show the content check, independently witnessed checkpoint, archive availability and editorial status separately. A reader should see results such as *Matches saved receipt*, *No independent reference*, *Newer release known*, *Conflicting history*, *Archive unavailable* or *Under review*. Show the last successful check and which reference was used. Never display “verified truth” or “unique humans” on the strength of a receipt.

Compare histories against a trusted prior copy and, for freshness, an independent recent checkpoint. Flag unexplained disappearance, rollback or competing releases. Preserve conflicting copies for review. A publisher can still omit an issue before first publication, censor proposals, lie about facts or control the only available copy. A digest alone cannot restore content. A checkpoint cannot certify that all voices were heard.

### Publication authority, privacy and withdrawal

Publish rules for issue creation, competing framings, conflicts of interest, corrections, appeals, key custody and removal. Log public reasons using safe summaries. Separate proposing, independent review and publishing rights. Require a reviewable process for publisher replacement, disputed releases and founder succession. Resolve the reviewer selection process and approval threshold before a real pilot. Allow independent hosts to preserve disagreements and continue a clearly labeled fork.

- **Always private.** Exclude names and personal data, account or membership identifiers, passkeys, private credentials, drafts, turns, unpublished evidence, votes, consent identities, moderation and appeal records, reports, volunteer handles, conversations, inbox state, device data, secrets and individual participation proofs. Exclude hashes of those private values too. Scan free text and URLs for accidental disclosure. Keep private material out of exports, logs, archives, receipts and public transactions.
- **Minimum external footprint.** If authorized later, test one aggregate release fingerprint and the minimum version metadata required to identify it. No issue text, individual records, member wallets or per-person publication timing. Review the submitter, fee payer, submission times and other observable metadata before any public use.
- **Safety exception.** Quarantine suspect material before publication. After an accidental release, stop serving the content where possible, request removal by mirror operators, review the harm, and issue a safe withdrawal or correction with an appeal path. Retain only permitted metadata. Never promise retrieval or deletion of third-party copies or on-chain data. Do not distribute material irreversibly when future removal may be required.

### Recovery drill and Midnight decision

Use fictional data. Turn off the original application, database and one mirror. From another copy and independently held verification material, install a clean reader, verify the directory, walk each edition back to its origin and rebuild the public collection. Confirm that withdrawn material stays suppressed. Re-run with a missing file, modified record, conflicting branch, stale directory and unavailable network. Report exactly what was recoverable. A new host establishes its own membership and permissions.

**V3-04 answers one question.** If the original operator replaces the whole archive and its local checksums, can an independent reader detect that replacement more reliably with a Midnight checkpoint than with independently distributed signed copies? Compare both against the same fixtures. Measure failure detection, verification steps, metadata disclosure, confirmation delay, costs per release, offline behavior, key loss and portability. Rehearse duplicate retries, delayed confirmation, conflicting submissions and a failed chain lookup. A pending or unavailable receipt never counts as confirmed.

Keep the prototype on an isolated devnet. A public testnet step needs separate owner authorization, a reliable test environment, independent reproduction, privacy review and explicit cost and signing responsibility. Keep HumanLand free and open source, with no KYC, paid influence, participant token, wallet requirement or external action needed to read or contribute. If a chain adds no demonstrable benefit, keep the portable archive and independent receipts. The private participation experiment remains a separate research question. A passkey establishes account control. Neither a ledger nor an account proves unique humanity.

## Review checklist

- Compare guest, pending, active, revoked, expired, blocked and switched-account views. Check keyboard navigation, narrow screens and retry after failure. Verify that opening an issue never discloses an unpublished workshop or volunteer activity.
- Insert unique synthetic markers into every excluded field, including votes, draft text and reports. Check rendered HTML, application responses, JSON, Markdown, manifests, logs, simulated transactions and restored copies for leaks.
- Exercise concurrent publication, replacement after consent, stale previews, duplicate retries, failed targets, a later correction, dissent, retirement, merge, fork and appeal. Check that old receipts still describe their original snapshots.
- Give a reader the six water editions and a separately saved directory checkpoint. Can they identify the original assumption, explain the failed trial, find the correction, detect a missing issue and state what remains unknown?
- Evaluate local AI assistance only on approved source material. Attribute every generated suggestion. Require human review of sources, uncertainty, neutrality and attribution. Never let an AI impersonate a participant, manufacture engagement, cast a vote, approve a record or automatically publish.
- Record the results and gaps in [review status](REVIEW-STATUS.md). Keep the [existing release gates](REVIEW-STATUS.md#hard-gates-before-real-use) in force. Assess progress by comprehension, evidence quality, preserved disagreement, corrections, successful restoration and practical follow-up.
