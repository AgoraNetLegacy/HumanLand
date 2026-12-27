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
