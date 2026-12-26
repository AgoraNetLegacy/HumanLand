# Check a signed library release

Use Node 24 and fictional downloads only. Run `npm run test:checkpoints` for a self-contained rehearsal with temporary keys and two mirrors. No database or network is needed.

## Publish a local checkpoint

Save **Download snapshot (JSON)** from World challenges as `a.json` outside the checkout. In this example the shell variable points to an existing private working folder containing the downloads. Run commands from the repository root.

```sh
D="$HOME/humanland-drill"
npm run issues:checkpoint -- keys "$D/keys"
npm run issues:checkpoint -- sign "$D/keys/private.json" "$D/a.json" new "$D/one.json"
npm run issues:checkpoint -- check "$D/keys/public.json" "$D/a.json" "$D/one.json"
```

The private file is an unencrypted demo signing key. Keep it out of the browser, repository, shared directories and backups intended for readers. Give readers the public key through a separate authenticated channel. Retain the signed chain independently and record the release number and digest. A public key supplied only by the mirror cannot establish its identity.

After publishing a correction locally, save the new library as `b.json`. Use one release operator and the latest retained chain. Use `new` only once. Concurrent signers can create competing successors.

```sh
npm run issues:checkpoint -- sign "$D/keys/private.json" "$D/b.json" "$D/one.json" "$D/two.json"
npm run issues:checkpoint -- check "$D/keys/public.json" "$D/b.json" "$D/two.json" "$D/one.json"
npm run issues:preserve -- "$D/b.json" "$D/copies"
```

Under **Verify → Check World challenges**, select the full snapshot, leave the saved snapshot empty and expand **Check a signed release**. Choose the trusted public key, release chain and separately saved chain. Compare the result with the CLI. Try the original snapshot and original chain against the second chain. Expect a rollback warning. Preserve competing chains for review. If the browser lacks Ed25519 support, use the CLI.

## Rehearse loss and withholding

The second operator should work offline on a separate clean checkout with only permitted mirror data, the trusted public key, a candidate chain and a recent chain obtained independently. For the example, save that recent chain as `saved.json`. Reusing the same local file exercises mechanics only.

```sh
npm run issues:restore-signed -- "$D/two.json" "$D/restored" "$D/keys/public.json" "$D/saved.json" "$D/copies/mirror-b"
```

Open the resulting index.html offline. Compare every permitted history, source and objection. Record recovery time, missing files, last known sequence and where the key and checkpoint came from. Stop if any allowed case is missing. For a hold, the signer can issue a new release using the same local snapshot.

```sh
npm run issues:checkpoint -- sign "$D/keys/private.json" "$D/b.json" "$D/two.json" "$D/three.json" HL-WATER-0001
npm run issues:restore-signed -- "$D/three.json" "$D/limited" "$D/keys/public.json" "$D/two.json" "$D/copies/mirror-b"
```

Expect no Water history and no full library.json. Signed holds carry forward permanently in this prototype. Additional local --withhold=ID options only narrow recovery. Prior receipts retain historical public digests. A hold cannot erase previous copies. Do not distribute old snapshots after a hold. The unsigned recovery command remains a separate rehearsal and does not enforce signed policy.

## What the check establishes

Each explicit release signs a canonical manifest with Ed25519. It includes the fixed registry, format, fictional flag, sequence, previous manifest SHA-256, count and sorted issue heads or withheld IDs. The first predecessor is null. Only public identifiers, status, versions and digests enter the entries. The verifier checks each signature and checks published heads against the available edition histories. Each chain is limited to 1,024 releases and each file to 4 MiB.

The chain orders manual releases across cases. Ordinary downloads and individual editorial approvals do not advance it. A retained checkpoint establishes a minimum known release. A reader with two stale copies can still miss a correction or hold. Independent custody, current distribution, witness policy, key rotation, project links and a live pilot remain open. A signature alone establishes neither factual accuracy nor editorial consent.

## Maintain one mirror per operator

Use separate storage under separate administration. Each operator needs a trusted reader checkout, a public key authenticated outside the mirror, a separately retained signed chain and the proposed chain. Never pass a signing key to a mirror. Check for newer holds with the custodian before transferring any content. If you cannot establish the current withdrawal policy, pause distribution.

For this rehearsal, use the paths from the steps above. Keep release two as the saved reference after checking it. The first command builds a standalone directory from the permitted histories. The second checks that exact directory without writing to it.

```sh
npm run issues:mirror -- build "$D/keys/public.json" "$D/one.json" "$D/two.json" "$D/operator-b-2" "$D/copies/mirror-b"
npm run issues:mirror -- audit "$D/keys/public.json" "$D/two.json" "$D/two.json" "$D/operator-b-2"
```

For the first release, authenticate its chain independently before using it for both chain arguments. On subsequent releases, retain the last accepted chain separately and compare it with the proposed release. Never replace a trusted reference with one found on a mirror.

- **Audit regularly and after transfer.** Record the release number, checkpoint digest, recovery index digest, edition count, bytes, elapsed time and which IDs failed. Compare the index digest with the other operator at the same release. A failing audit excludes the copy from distribution. Do not store audit logs inside the mirror.
- **Repair or advance.** Build into a new sibling folder. Append one optional second source to the build command to supply missing histories. Only complete histories matching every signed head qualify. Inspect all reported conflicts and preserve evidence privately for review. A successful repair does not certify either input. Reaudit the destination before switching readers to it.
- **Apply a withdrawal.** Stop distributing the earlier copy immediately. For the example hold, build with two.json as the saved chain, three.json as the proposed chain and operator-b-2 as the source. Only permitted cases enter the new directory. Audit against three.json. Quarantine affected older folders, snapshots, reading copies and backups under the agreed retention policy. The tool never deletes older copies.
- **Rehearse a loss.** Disconnect the publisher and the other mirror. Run issues:restore-signed with the surviving operator folder as the only mirror. Inspect dissent, sources and status in index.html and compare the recovery index with reference.json. Record unavailable material and the time to restore service.

The audit expects a dedicated, stable local directory containing only permitted history files. It rejects extra entries, links and missing cases. Use a trusted parent directory and pause concurrent changes during inspection. Checkpoints and keys travel separately. The mirror contains no signing credentials, database or user accounts. Matching results on one machine demonstrate local reproducibility only.
