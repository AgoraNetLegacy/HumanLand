# Building a HumanLand simulation

A simulation gives a discussion a testable question. Change a rule, keep the outside conditions the same for both plans, then look at the people or cases behind the total. The exercises are fictional. Results depend on the assumptions in the code.

## Try it without a server

From a trusted checkout with Node 24 and dependencies installed via `npm ci`, run

```sh
npm run simulations:offline -- HumanLand-Simulations.html
```

Choose a new filename each time. Open the file in a browser that runs JavaScript. It contains both exercises and requires no database, account or network. Switching exercises or reloading clears the controls. Download a Markdown proposal first if you want to keep a comparison. Only the source code link opens an external site.

The local app also offers the exercises under [Projects](http://localhost:3000/projects). Explore and World challenges link to them from the corresponding topic starting at the edition that inspired the model. A simulation can never change that edition.

## Private discussion handoff

[Try the workshop flow](DEMO-GUIDE.md#discuss-a-simulation) with a local fictional membership. Both simulations run inside the workshop without navigating away from an unsent draft. The prompt follows the current phase. Appending is separate from submitting. Initial contributions retain the workshop’s reveal rules, responses require a target, and publication requires its own review.

From a standalone app page, the link carries an issue ID, edition and a fragment containing versioned public choices. Browser history can retain those choices. The fragment contains no account, workshop, draft, ballot, source or participant text. Choosing an existing private workshop uses its normal private URL. Avoid sharing a workshop URL. The offline file has no route to an account.

The [decoder](../lib/simulations/replay.ts) matches only known plan keys and delays. It recalculates the result. The [workshop controls](../app/account-workshops/trials.tsx) offer replay for unchanged generated blocks in visible, unrestricted contributions. Edits to surrounding text are allowed. This is a consistency check, never a signature, source endorsement or proof that a member performed the exercise.

A new model needs a stable plan key, a plain-language limitation, a decoder, a workshop component and [round-trip tests](../tests/trial-replay.test.ts). Keep the meaning of v1 stable. If the rules or result text change, retain the original rendering for old blocks or retire their replay controls. Never reinterpret an old comparison under new rules.

## What the totals leave out

[The Last Bus](DEMO-GUIDE.md#the-last-bus) asks which neighbourhoods a change in night service would leave behind. The same number of workers can get home under different plans while six lose access and six gain it.

[Seven Days](DEMO-GUIDE.md#seven-days) starts from the fictional Governance edition 3 result. Eight of ten overdue repairs had a complete update by day seven. Each needs an office, a reason and a review date. The groups, schedule and policy effects below are invented for the exercise.

| Rule | On schedule | 1 day late | 2 days late | 3 days late |
| --- | ---: | ---: | ---: | ---: |
| Wait for both offices | 8 | 8 | 6 | 6 |
| Hold a joint meeting | 10 | 9 | 6 | 6 |
| Allow a provisional date | 10 | 10 | 8 | 7 |

Roads (3), lighting (3) and drains (2) have updates on days 2, 4 and 6 respectively. The footbridge and crossing have details on days 4 and 5 but the offices agree on days 8 and 9. A delay shifts both sets of dates. The meeting moves joint agreement two days earlier, never ahead of the details. The fallback lets the clerk set a check-in from day 5 once the details arrive if the offices still disagree at the deadline. Day 7 counts.

On schedule, the meeting and the fallback both yield ten updates. Two dates are provisional under the fallback. A complete entry tells us neither how useful the explanation was nor whether the repair was completed. Ask what residents could check next.

## Add an exercise

1. Choose one public, fictional trial with a measurable target. Define disjoint groups, one outcome per group and a finite set of common conditions. Explain which assumptions would need testing. This version supports a single binary outcome with a fixed population. It cannot model changes in population or infer cause and effect from observations.
2. Add a listing with a unique slug and issue ID to [the catalogue](../lib/simulations/catalogue.ts). Pin the source edition. Leave historical editions intact.
3. Follow [Seven Days](../lib/simulations/seven-days.ts) to implement a pure `Model` and a `Proposal`. Each control must select exactly one option per plan. Use a flat plan with primitive fields and a numeric condition. Keep stable group IDs and positive integer weights. Supply a readable calculation, a result and any caveats for each run.
4. Use the [shared comparison functions](../lib/simulations/model.ts). `score` validates totals, `compare` aligns groups by ID and rejects changes in membership or weight, and `sweep` checks every delay. The Markdown export should include limitations and a question to test. Only use fixed public labels. Never read sessions, drafts, votes or account data.
5. Add the local route under `app/projects/<slug>` and pass the model, wording and illustration to [Simulation](../app/projects/simulations/view.tsx). Register the same component in [the offline picker](../scripts/offline-simulations.tsx). Keep it self-contained with the shared stylesheet and inline artwork.
6. Extend [the scenario tests](../tests/simulations.test.ts) to check the source edition, baseline, boundary cases, all plan pairs, common conditions and exported text. For every pair, the current total must equal the previous total plus gains minus losses. Cover a misleading tie. Add keyboard, narrow-screen, reload and download checks like [the Governance walkthrough](../scripts/check-register-browser.mjs). Run the same controls [offline](../scripts/check-offline-simulations.mjs).

Run `npm run typecheck`, `npm run test:isolated` and `npm run build`. The isolated passkey browser walkthrough also checks the simulations, including the offline file. Use only a disposable fictional demo for that walkthrough. Check comprehension with readers before relying on what the model teaches.
