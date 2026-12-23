# Workshop privacy and performance review

23 December 2026 · fictional development data · work/passkey-lab

## Local upgrade

Stop the local demo, pull the branch with `git pull --ff-only`, then restart with `npm run demo`. The launcher refreshes Prisma and applies the additive index migration. No reset or reseed of user-entered discussion content is required. The index build can briefly block writes on a large database. Plan a maintenance window before applying it to a shared host.

## Drafts and retry behavior

Both editors scope new tab copies to mode, handle, workshop and round. A copy survives ordinary reloads in the same tab. The editor rejects saved copies 24 hours after the last edit. Cleanup runs on loading a draft scope and on the open editor's timer. A suspended browser can delay removal. Text already being edited stays in memory. Successful submissions, passes and confirmed discards clear the active tab copy. Failed submissions preserve it and its retry identifier.

On a shared device, choose **Keep this draft in memory only** before entering text. This removes the current saved tab copy when storage is accessible. Reloading can lose unsaved work. The checkbox applies to the current editor. A browser can duplicate or restore tabs. Neither mode guarantees erasure from browser history, backups or other tabs. The passkey sign-out action clears that account's new tab copies and vote retry IDs in the signing-out tab. It does not remotely erase other tabs. The retry ID contains no vote choice. A local database operator can still see stored votes.

Earlier releases used persistent browser storage. Existing copies stay untouched until the user explicitly chooses **Delete older copy**. Open the matching workshop as the original fictional handle to copy an old draft into an empty editor. Account drafts require the original round. Older guided drafts have no round identifier, so the editor drops their reply target and assigns a fresh request ID. Review the text before submitting. Older copies for completed rounds can remain in the browser profile. Use fictional information only.

## Data access

Workshop queries select the viewer's own contributions, replies and revealed rounds. The final visibility and moderation checks remain in place. Restrictions still rely on trusted server handling. Guided facilitator counts come from database counts, preserving the ability to see how many turns were taken without fetching others' unrevealed text.

The poll view requests the current participant's voting timestamp. It retrieves grouped counts for closed polls in a single additional query. This preserves frozen eligibility, abstentions and zero-count options. Mutation paths still check the exact vote and request ID for idempotency. A database-backed test observes the SQL for a live poll and rejects choice or request-ID reads. A second poll stays private while totals from the first remain available.

## Regression checks

- `npm run test:isolated` uses a disposable loopback database. Run `npm run db:generate` first after a fresh checkout.
- `npm run test:reads` creates a separate temporary database, applies migrations, checks Prisma schema drift and exercises three representative reads on 500 workshops and 50,000 fictional contributions and revisions. It checks result counts and the chosen index on every run. Median execution time excludes the warm-up. CI checks query plans because runner speed varies.
- `npm run facilitator:lab` reproduces the map comparison. Only the open round caches word features. A new set of entries rebuilds the cache. Expanding eight connections at a time preserves the full ordered list. Browser tests exercise expansion, memory-only editing, discard, sign-out and recovery after a reload.
- The Checks workflow audits both lockfiles at moderate severity and above. Its Midnight job verifies the pinned compiler archive, compares generated JavaScript and declarations with the repository and requires the SDK artifact test. The standard local test can still skip that check without a compiler. See the [Midnight guide](../midnight-demo/README.md).

| Representative query | Prior median | Indexed median |
| --- | ---: | ---: |
| 100 workshop contributions | 10.803 ms | 0.080 ms |
| 100 revisions | 11.536 ms | 0.154 ms |
| One member's workshop | 5.560 ms | 0.010 ms |

The two runs used separate disposable databases with the same synthetic distribution. The earlier reads scanned the tables. The migration added a workshop/time index, a contribution/time index and a member/workshop index. Storage and write costs increase with each index. These numbers describe individual SQL statements. They exclude network and page rendering.

For a separate Node comparison, 500 distinct statements repeated the first water example 80 times each followed by a site number. Eleven selected-node comparisons after warm-up took a median 41.61 ms without cached features and 0.67 ms with them. All 499 suggestions stayed available. Cold analysis, full history downloads and rendering still cost time. Test pagination and larger independent datasets before hosting.

## Remaining limits

Automated tests cover scripted behavior. They cannot establish independent human enrollment, real-world bot resistance, secret voting or production readiness. Passkeys establish account control. The Midnight experiment remains separate from the discussion service. No public network receipt or public release follows from compiling it.
