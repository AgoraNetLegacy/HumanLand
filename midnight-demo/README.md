# HumanLand: Midnight fictional-turn experiment

**Status: local Compact circuit tests and one isolated local devnet exercise pass; no public-testnet deployment or application integration exists yet.** This directory is an isolated experiment, not proof of humanity and not a security-audited system. Do not use it for real people or production decisions.

## What this tests

The Compact contract constructs a fixed tree of three fictional credential commitments and a single, fixed scope when deployed. Each call checks that a private key corresponds to a leaf of that tree, and uses a scope-specific marker to reject reuse. The included tests execute the actual compiled Compact contract in Midnight's JavaScript runtime and check first use, a duplicate, a nonmember, an attempted unrelated membership path, a second member and a fresh round in a separate scoped contract. These are local state-transition tests: they do not generate a network proof, publish a transaction, verify finality, exercise multiple concurrent transactions, or demonstrate privacy against observers.

The constructor commitments and scope, contract state and markers are public ledger data. The three test secrets are public in the tests, intentionally predictable, and only for imaginary participants. Never reuse them. Do not put personal details, discussion text, or real credentials in this experiment. A private proof server can see witness inputs: follow Midnight's recommendation to run it locally.

The contract accepts the fixed cohort selected by its deployer, and neither checks nor claims that an admitted credential belongs to a unique human. It cannot prevent the operator from admitting the same individual more than once. A separate human admission method, transparent governance, accessibility, recovery, revocation, and privacy review remain open. The app does not use this contract and still has no real authentication.

Each scope currently requires a separate contract deployment. A deployment alone cannot establish that it is the one authorized for a particular workshop and round. Reviewers would need an agreed, versioned mapping of workshop, phase, round and turn type to the correct contract address and scope, and independently check that mapping. Two contracts for the same scope could each accept a turn. Neither canonical scope encoding nor the mapping is implemented yet.

## Run the local contract tests

Requires Node 22.12 or later. The compiled JavaScript is included so the test can run without installing the compiler. To rebuild from source, install the official Midnight Compact toolchain **0.37.0** (language 0.29, Compact runtime 0.22.0) as described at https://docs.midnight.network/getting-started/installation, then install that version with `compact update 0.37.0 --no-set-default`.

From this directory:

```sh
npm ci
npm test
# To rebuild from the source after installing the compiler:
npm run compile
npm test
```

Compilation creates `managed/fictional-turn`, including generated keys and code, and refreshes `generated/contract`. The larger managed directory is intentionally not included. Test code is designed for the matching runtime in `package-lock.json`. The local test executes `useTurn` through the generated JavaScript implementation; passing is not equivalent to generating or verifying a zero-knowledge proof.

## Path to the planned testnet showcase

HL-13 and HL-14 are **not complete**. The Midnight.js 6 harness passed one isolated local devnet exercise; it has not yet been validated on a public testnet. It needs a compatible wallet, local proof server, testnet indexer and funded testnet wallet. The public Preprod network is a candidate; use only fictional data and test tokens. Record the exact network, contract source revision, compiler and SDK versions, scope definition, deployment address, transaction IDs, outcomes and confirmation policy. Test duplicate use across independent sessions and verify the results against the network.

Run `npm run preflight` in this directory to check local prerequisites without contacting a public network or printing wallet or provider secrets. It reports the installed compiler version, generated artifacts, whether a local proof-server port is listening, and whether the expected wallet and Blockfrost environment variables are present. Presence does not verify credentials, wallet funding, server protocol or network access. The command intentionally exits with status 1 while a public-testnet run remains unverified, even if every prerequisite is present. The supported artifact combination is Compact 0.37.0, runtime 0.22.0 and Midnight.js 6.0.0; see the [official release notes](https://docs.midnight.network/relnotes/midnight-js/midnight-js-6-0-0). Keep any wallet secret and provider token on the operator's machine and out of chat, source control and logs. Preprod endpoints currently use a Blockfrost project token; see [Midnight's network reference](https://docs.midnight.network/relnotes/network).

The experimental harness is restricted to an isolated local devnet, Preview, or Preprod; it refuses mainnet and always uses a proof server at `127.0.0.1:6300`. After compiling the contract, run `npm run network:check-artifacts` to check the generated SDK artifacts without a network. To try the devnet, start the pinned services with `docker compose up -d --wait`, then run `HUMANLAND_MIDNIGHT_NETWORK=local npm run network:exercise`. Stop the services with `docker compose down -v`. The local genesis wallet and three participant secrets are public fictional fixtures. The harness deploys two contracts and tries first use, repeat, an outsider, a peer and a new round; expected rejections may happen during local execution before a transaction reaches the network. It records only selected public receipt fields, while private state and the contract maintenance key exist only in memory and are lost on exit. It does not connect these receipts to HumanLand posts. It should not be used with real people or real-value funds.

Preview mode uses public Preview endpoints and accepts either a dedicated local seed file or exactly one of `MIDNIGHT_PREVIEW_ALICE_SEED` and `MIDNIGHT_PREVIEW_ALICE_MNEMONIC` for a funded Preview test wallet; it does not require a Blockfrost project token. Set `HUMANLAND_MIDNIGHT_NETWORK=preview` only for a deliberate Preview run. This configuration has not yet been tested against Preview.

For a fresh, dedicated Preview test wallet, from this directory run `HUMANLAND_MIDNIGHT_NETWORK=preview npm run network:create-test-wallet`. It writes an **unencrypted**, owner-only seed file at `../.midnight-state/preview.seed` and prints only the public address. It never overwrites an existing seed. This wallet is only for fictional testnet work and must never hold real-value assets. Anyone with the file can control the test wallet; keep it private, do not paste it into chat or logs, and delete it only when its test funds and access are no longer needed. The folder is excluded from Git.

The address can be shown again with `HUMANLAND_MIDNIGHT_NETWORK=preview npm run network:faucet-address`. This helper supports seed-based test wallets only; if you use a mnemonic, obtain its address from your wallet application. Request free Preview tNIGHT for that address from the [official Preview faucet](https://faucet.preview.midnight.network/) or the [alternate Preview faucet](https://midnight-tmnight-preview.nethermind.dev/); the faucet may require a human CAPTCHA. Start the local proof server with `docker compose up -d --wait proof-server`. After the funds arrive, `HUMANLAND_MIDNIGHT_NETWORK=preview npm run network:exercise` reads the local seed file if no explicit wallet environment variable was supplied. The harness may register test NIGHT to generate test DUST for fees. The public address and transaction metadata can be correlated, so use a dedicated test wallet. Stop the proof server with `docker compose stop proof-server`. These instructions prepare the action; they are not evidence of a completed public-testnet run.

The separate **Midnight Preview fictional exercise** GitHub Actions workflow offers another test-only route. It creates a fresh wallet inside a disposable runner, uploads only its public faucet address, starts a proof server, and waits up to 20 minutes for Preview funding before exercising the contract. Its unencrypted seed remains on that runner and is not an artifact; the wallet and any unused test tokens are lost when the job ends. The address and any Preview transactions are public. The faucet's CAPTCHA still requires a person, and a completed public run must be inspected and recorded before claiming success.

The Preprod mode additionally expects `BLOCKFROST_PROJECT_ID` and exactly one of `MIDNIGHT_PREPROD_ALICE_SEED` or `MIDNIGHT_PREPROD_ALICE_MNEMONIC` in the operator's local environment, with a test wallet funded using Preprod test tokens. Set `HUMANLAND_MIDNIGHT_NETWORK=preprod` only when deliberately running that network. A wallet may need NIGHT registered to generate DUST for transaction fees. The SDK may emit operational logs: use a dedicated fictional-data-only test wallet, protect its secret, and review output before sharing it. Preview and Preprod submission and independent reproduction are still unverified. The local `compose.yml` is adapted from Midnight's Apache-2.0 example-hello-world at commit `23b855ee7204cad70b74e0853f7672ca575732d9`; its license is included under `third-party/`.

Then implement the separate application-to-ledger transaction flow: durable pending submissions and stable request IDs, explicit unknown/confirmed/rejected states, idempotent reconciliation, receipt-to-contribution binding and an independent checker. Interrupt after confirmation and demonstrate recovery without a second charge or contribution. A database write and a ledger transaction cannot be treated as atomic. Pause the affected round on discrepancies, never silently fall back to local-only enforcement, and verify that private inputs and discussion text are not leaked. Privacy and external review are prerequisites to any public claim.

`reconciliation.mjs` is a separate fictional bookkeeping experiment. Its tests detect reused, missing, omitted, unconfirmed and differently scoped fixture receipts, and reject unexpected fields such as discussion text. It does not connect to the network, authenticate receipts, verify a proof or implement the durable transaction flow. A result marked `consistent` means only that the supplied fictional records match one another; `networkVerified` is always false. Use synthetic data only.

On 21 December 2026, [GitHub Actions run 50914607022](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50914607022) compiled the contract and used an isolated local node, indexer and proof server. Two contract deployments and three valid uses reached the local ledger; repeat use and an outsider were rejected before confirmation. The script checked the ledger's spent counts after each accepted use. The local network was destroyed at the end, so those transaction IDs cannot be queried on a public explorer. [The recorded fictional evidence](evidence/devnet-2026-12-21.json) identifies the tested revision and results. This was a devnet test, not a Preprod transaction, proof of human identity, privacy audit, or integration with HumanLand posts.

In this workspace Docker and a local proof server are not available directly. No Preprod wallet or faucet funding was configured, and no Preprod transaction was submitted. A funded testnet wallet, a local proof server, and independent reproduction are still required for the public-testnet showcase; Preprod also requires project configuration.

## Sources and provenance

- The idea of a scope-specific one-use marker was examined in AgoraNet v3's `infra/midnight/contract/nullifier.compact`, revision `a724100ebd9da3d43f14b5986538f5b0b37426ba`. That earlier contract does not verify admitted-group membership. AgoraNet was not modified.
- This contract follows Midnight's documented membership-path and nullifier pattern: https://docs.midnight.network/concepts/how-midnight-works/keeping-data-private
- Network deployment prerequisites: https://docs.midnight.network/guides/deploy-and-operate
- Proof-server privacy: https://docs.midnight.network/guides/run-proof-server
