# V3-04 · Would a second checkpoint catch a replaced archive?

The experiment compares two views of the same fictional directory. First retain an Ed25519 signed release. Then ask a separate reader to compare the signed history with the head of a known Midnight contract. The existing [one-use credential experiment](../midnight-demo/README.md) is independent of this test.

## A · Trust and disclosure

The operator signs two incompatible successors to the same initial release. One reports 71 homes and one reports 70. Both are deliberately invented corrections. Neither changes the bundled Water history. A reader with only the first signed chain can validate both. A reader with the intended second chain can detect the conflict without a blockchain.

The extra question is whether a reader who missed the second release can detect the substitution through a separately obtained contract reference. The reader must authenticate the network instance, deployment address, contract code, authority and archive public key through a trusted channel. The address supplied by the party presenting a suspect copy is insufficient. The disposable runner passes these values directly to the second process. Both processes share one indexer and host.

## B · Contract

[archive.compact](../midnight-demo/contracts/archive.compact) stores a fictional publisher commitment, a sequence and the SHA-256 digest of the current canonical archive manifest. The deployment sets release one. The advance circuit requires the publisher witness, expected sequence, previous digest and a different next digest. It increments the sequence up to the reader's 1,024-release limit. The signed manifest itself binds the prior digest and sorted issue heads.

The contract does not validate Ed25519 signatures, interpret the archive, check editorial approval or keep a searchable list of all past releases. The client checks the signed chain and content. An authorized operator can still checkpoint a bad digest, withhold a release or stop updating. The experiment has no publisher rotation circuit. Loss of the archive signing key prevents further trusted publications under it. Loss of the separate witness blocks advances under this circuit. Before replacing either, preserve the last independently witnessed release and obtain explicit approval for a successor key or deployment. Never silently accept a new address.

Public information includes deployment and operation identifiers, timing, heights, fee information and the values disclosed to the circuit. Digests can correlate copies with known archives. No contribution, user identifier, vote, unpublished material, credential, private hash or per-user transaction is needed. A withdrawal suppresses content during recovery but cannot erase old public digests.

## C and D · Run and verify

From the repository root with Node 24, run the comparison tests without installing the wallet or starting a network.

```sh
node --experimental-strip-types --test midnight-demo/network/archive.test.mjs
```

For the isolated network use the [devnet workflow](../.github/workflows/midnight-devnet.yml). It installs the pinned compiler and SDK, runs the original fictional turns and uses the local-only archive harness. The latter generates fresh keys, deploys the initial checkpoint and submits one update. It checks the indexed state and invokes a second Node process with no wallet or signing inputs. Only public fictional files are written. The workflow removes the devnet on exit.

While the same disposable network is running, a separate terminal with compiled artifacts and dependencies can repeat the check. Supply the evidence folder, deployment address, publisher commitment and Ed25519 public key in hexadecimal from the trusted operator.

```sh
node --experimental-strip-types midnight-demo/network/archive-reader.mjs "$DIR" "$ADDRESS" "$PUBLISHER" "$PUBLIC_KEY"
```

The reader checks release.json and library.json, then queries the fixed loopback indexer. A later offline copy of report.json is a test record only. It cannot reestablish network finality or freshness. For offline use keep [signed chains](SIGNED-RELEASES.md) and [separate mirrors](OFFLINE-RESTORE.md).

## E · Failure cases

| Case | Required response |
| --- | --- |
| Earlier chain against a newer indexed head | Warn about a newer checkpoint. The head alone cannot prove the candidate is an ancestor. |
| Different signed successor at the same height | Preserve the conflict for review. |
| Candidate ahead of the matching indexed prefix | Pending. Do not claim confirmation or automatically pay for a retry. |
| Missing state, failed lookup or unrelated deployment | Do not confirm. Continue ordinary signed checks separately. |
| Wrong witness, repeated or competing advance with a stale predecessor | Reject before balancing and check the head remains unchanged. |
| Missing content, substituted edition or wrong signature | Refuse even if a digest is available on chain. Recover from a permitted mirror. |

This is a sequential retry test. Simultaneous publishers, independent node verification, indexer censorship, governance of maintenance keys and migration to a successor remain separate work.

## F · Results and recommendation

The [first isolated run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51818193875) confirmed deployment at block 50 and an update at 53. Both returned SucceedEntirely. Deployment took 19.80 seconds and the update took 18.64 seconds. The second process checked signatures and content in 21.5 ms, then queried the local indexer in 44.6 ms. These are single observations excluding wallet startup, initial synchronization and DUST accrual. The initial fee estimator returned no values.

The [repeat run](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51819164542) reproduced the comparison. The [public test record](../midnight-demo/evidence/archive-devnet-2026-12-25.json) includes declared fees summed from balanced transaction spends in deployment and update order. These values describe the disposable network only. They do not estimate production fees or infrastructure costs.

| Operation | Confirmed block | Elapsed | Declared SPECK |
| --- | --- | --- | --- |
| Deploy | 51 | 17.48 s | 1,132,769,791,157,002 |
| Advance | 55 | 23.96 s | 200,660,914,024,105 |

The second reader spent 27.3 ms checking the signed copy and 66.3 ms querying the loopback indexer. Both runs yielded the following decisions.

| Candidate | Saved first release | Saved intended second release | Indexed second release |
| --- | --- | --- | --- |
| Original first release | Matches | Newer release known | Newer checkpoint known |
| Intended successor | Extends | Matches | Matches |
| Competing signed successor | Extends | Conflict | Conflict |

**Decision.** Retain the signed archive as the primary mechanism. The extra witness can flag conflicting histories when readers missed an update. A separately retained current signature chain already provided the same warning in this drill. Someone controlling the host and its only indexer could present a misleading view. The local experiment does not establish the value of an independently operated network. Before considering deployment, repeat with separately authenticated references and independent infrastructure, test governance of replacement keys and record recurring operator costs. Keep the archive readable during any lookup outage.

**Research follow-up.** Evaluate sponsored fees only for operator releases. Never require readers to hold tokens. Keep private eligibility, selective credentials and directed disclosure in separate research tracks with human review. Revisit proof-system migration as new versions mature. Nothing in this test establishes unique humanity, authenticates a vote or provides post-quantum protection.
