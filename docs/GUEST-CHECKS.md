# Guest and workshop regression checks

**Before the guest update · 27 December 2026.** The product baseline is [e52d3e6](https://github.com/AgoraNetLegacy/HumanLand/tree/e52d3e6e2882558a142df3809398e0272994524c) on work/passkey-lab. Use Node 24, the locked dependencies and an isolated, seeded database. Leave the operator’s database untouched.

| Surface | Behavior to preserve |
| --- | --- |
| Signed-out Explore | Passkey sign-in and account creation have distinct destinations. The one-minute Water exercise opens by keyboard. The three pinned cases remain available. |
| World challenges | Water starts at edition 6. Compare the mapped 81 with the audited 72 and the unchanged target of 90. Keep the dissent and edition 5 link. |
| Returning member | Private home, next turn, saved preferences and bookmark remain account-specific. A guest cannot see another person’s bookmark. |
| Workshop | Check draft restoration after a reload, sign-in recovery, cancellation and a fresh vote confirmation. A question or import cannot cast a vote. |
| Storage | All existing migrations must still apply. Upgrade a temporary fixture from the original schema and reseed without replacing old work. |
| Production | The build must block demo sessions and local tools even with the demo flag on. |

On the original UI, Chromium opened the Water exercise by keyboard at 390 and 1350 pixels with no horizontal overflow. TypeScript and the isolated upgrade rehearsal passed. The latter preserved the original workshop, members, roles, round, turn and contribution. This rehearsal does not cover every historical database.

Run `npm run typecheck`, `npm run test:isolated`, `node scripts/test-upgrade.mjs`, `npm run test:water-note`, `npm run test:research` and `npm run test:assurance`. Use the [CI workflow](../.github/workflows/ci.yml) to exercise guest, passkey and member paths with fictional fixtures. Stop the dev server before `npm run build` and `node scripts/test-production-guard.mjs`.

For a rollback, stop the test server, check out the previous revision in a separate worktree and run against a disposable copy. Reopen the original Water link and verify the correction trail and a saved fictional turn. Never reset a live operator database. Independent restore and fresh-reader checks remain open.

Set `HUMANLAND_GUEST_EXAMPLE=off` on the local demo process and restart it to restore the original guest welcome. This setting selects the welcome only. It does not grant a permission or change a publication state.

## Rent exercise review

Start the local demo with fictional material. Open Explore signed out. If you are already a member, use **World challenges** or open [the example](http://localhost:3000/investigations/metro-vancouver-rent/1) directly. No separate account is needed.

| Action | Expected result |
| --- | --- |
| Choose **Read the sources** | The edition explains the invented inputs, their origin, missing observations and a possible disagreement. |
| Choose **Check the numbers** and open **Show the calculation** | The sample household earns $83,200 gross per year. Monthly rent of $2,450 is $370 above the chosen 30% benchmark. Rent uses 35.3% of gross pay. |
| Set rent to 2,080 and then 1,980 without a thousands separator | The result first matches the benchmark and then falls $100 below it. |
| Set pay to zero, then clear the field | With no income the share is undefined. With a missing value the tool identifies the field and withholds the comparison. |
| Reset, enter a different rent and keep a fictional question | A downloaded text file contains the edition and the reader’s question only. The reader chooses whether to save a local copy. |
| Reload the example and follow its link in another tab | The original values return. The question and edits do not travel in the address or enter a workshop. |
| Reopen the Water tour and member home | The original Water comparison and private next turn remain reachable. |

### Fresh-reader protocol

Hold until approved. Use fictional values on a test device. Explain what will be recorded and allow a participant to stop without giving a reason. Do not capture screens, participant identifiers, free-form questions or entered values. Provide access accommodations. Record whether anyone needed navigation help.

Give each reader the same prompt. “Use HumanLand to decide what this rent example shows. Find where the numbers came from, try a change and tell me what you can and cannot conclude.” Start on signed-out Explore. Give the reader up to ten minutes without coaching.

Record a count for each task and for completing all four together. Credit identifying the invented source, making one valid edit, explaining the change against the selected benchmark and identifying one limitation. Confusing a fictional figure with local market evidence requires a copy review. Any unintended disclosure stops the exercise. With fewer than four complete independent walkthroughs in five, revise the interface and repeat before expanding. Do not infer population-wide usability from this small exercise.
