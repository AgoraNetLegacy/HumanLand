# HumanLand

A local demonstration of structured civic discussion. Three fictional participants can frame a question, contribute once per round, review findings through seven phases and create a public record. This project is based on the HumanLand implementation plan and builds on ideas from AgoraNet v3.

**This is an early development prototype.** The participant selector is a demo fixture, not authentication or proof of humanity. It is disabled whenever `NODE_ENV=production` or `DEMO_MODE` is not `true`. Run it locally with fictional data. A separate Midnight contract experiment is included, but the app is not connected to Midnight. Verification, public deployment, actual governance and complete privacy protections are future work.

The entry point at [http://localhost:3000](http://localhost:3000) is the Explore directory. It shows the seeded guided workshop and searchable, separately consented public findings. Unpublished account-backed workshops are not listed. Use **My workshops** for authenticated fictional memberships, **Membership** for the passkey and invitation flow, **Verify a record** for the rules and public-record integrity checker, and **Demo & research** for the original three-person selector and Humanity Lab. The original guided workshop is available at [/workshop](http://localhost:3000/workshop); old links to `/?w=...` still redirect there. No data migration or reset is needed.

For a milestone-by-milestone status and review walkthrough, see [Review checkpoint](docs/REVIEW-STATUS.md).

## Passkey Lab: local account-access experiment

Open http://localhost:3000/passkeys while running the local demo. Create a fictional handle and a passkey, then sign in and out. A signed-in fictional lab account can also create, redeem, or revoke a single-use demo invitation, use one fictional speaking turn per demo membership, and revoke its own demo membership without deleting that record. A fictional account can create a one-use recovery code and replace its passkey while retaining its demo membership record. The experiment is restricted to an explicitly configured `http://localhost` origin and is disabled in production. It authenticates members only in the separate local account-backed workshop; it does not prove humanity or uniqueness, provide production-ready credential recovery, or protect against mass account creation. By default any signed-in lab account can issue fictional invitations; the optional bounded mode below disables that control. Neither mode is real human admission. Do not use it for real users.

### Bounded fictional admission (optional)

Use a **fresh local fictional database** with no previous passkey-lab invitations or memberships. After migrations, run:

```sh
npm run cohort:lab -- create 3
npm run cohort:lab -- status
npm run cohort:lab -- cancel 2
npm run cohort:lab -- close
```

The first command permanently seals this demo database to three numbered, single-use slots and displays their codes once. Give codes only to imaginary test accounts. The optional cancel and close commands invalidate unused slots; they cannot be replaced. At Passkey Lab, supply a code when registering a passkey; successful registration consumes the slot and creates its demo membership in one transaction. Accounts created before sealing can still sign in and redeem unused slots. Self-issued invitations and unauthorised new registrations are refused by the server, including direct API calls. The organizer still chooses who receives each code, codes can be transferred, and one person could consume multiple slots. This limits the number of memberships, not the number of people; no real proof of humanity is claimed. See [Passkey Lab](docs/PASSKEY-LAB.md).

## Account-backed workshop experiment

From Passkey Lab, create a fictional passkey and redeem a demo invitation. Open **account-backed workshop experiment** to create a local workshop. The workshop list shows the signed-in participant's turn status and in-app reminders for available turns, reviews, overdue rounds, polls and publication decisions. Refresh to check for changes; no background or push delivery is configured. A facilitator can add another active fictional lab handle before the first contribution. Participants sign in with their own demo passkeys, can classify a contribution as evidence, an assumption, hypothesis, counterargument or another author-selected type and describe an attached source’s relationship; labels are not fact-checks. A facilitator can link available contributions from the current round cycle to a proposed finding; reviewers can jump back to those contributions. The links are private, revision history preserves earlier links, and restricted or out-of-cycle references cannot be approved. Links are not evidence validation. The local writing coach suggests source gaps, testable assumptions, counterarguments and exact matches among visible contributions without a model or automatic moderation. Phase-specific review criteria guide facilitators and reviewers. Initial contributions remain private until the facilitator opens responses, then each participant gets a separate response turn. Revocation blocks further access. The group can move through seven phases, raise and address objections, revisit earlier findings, and prepare a public record that requires every participant’s consent. Optional fictional polls fix the electorate and hide interim totals; the operator can see individual votes, so they are not secret ballots. A fictional reporting and appeal workflow requires independent participants and can restrict a contribution in the lab; it is not a real-world safety service. Neither self-issued nor bounded fixture invitations establish human verification, a real pilot, or production admission. No KYC is collected.

## Participation check experiment (optional)

When creating a new account-backed workshop, select **Experiment with random participation checks**. Around one in four member-rounds are chosen using a stable server-side selection; refreshes cannot change selection. Mark any new fictional poll as a **Major decision** to require a fresh check for every voter. A successful local puzzle grants five minutes for that specific action; it does not add turns or votes or prove a human is present. Existing workshops and ordinary polls remain unchanged. The optional Cloudflare Turnstile adapter requires real operator-provided keys and external communication only when a Turnstile check starts; the default demo has no external provider. See [Participation checkpoints](docs/PARTICIPATION-CHECKPOINTS.md) for usage, limits, threat model and the further research plan.

## Internal security Sentinel (local experiment)

Run `npm run sentinel:lab -- scan` in a second terminal with the fictional demo running, `watch` for periodic read-only scans, or `simulate` for synthetic patterns without the database. The monitor aggregates current request-budget pressure without reading discussions or exporting account/workshop identifiers. Optional local-model prioritization is advisory only; no cloud model is required. The Sentinel does not identify unique humans, ban accounts or provide live DDoS defense. See [Sentinel design and usage](docs/SENTINEL.md).

## Post-quantum readiness lab

Run `npm run pq:lab` and `npm run test:pq` using a current Node 24 runtime and an available OpenSSL command. The isolated fictional lab exercises native ML-KEM-768, paired Ed25519/ML-DSA-65 record signatures and a real loopback TLS 1.3 X25519MLKEM768 handshake that refuses a classical-only client. It does not change the existing app transport, passkeys, voting or Midnight, nor certify the platform as quantum-resistant. See [Post-quantum readiness and migration](docs/POST-QUANTUM.md) for the cryptographic inventory and production gates.

## Independent record verification

Open [the local Verify page](http://localhost:3000/verify) with a downloaded public record JSON file. The checker runs in your browser without uploading the file. Enter an independently saved checksum, if available, to detect replacement of both the record and the included checksum. Alternatively run `node scripts/verify-record.mjs <record.json> [--expected independently-saved-checksum]` without the app. Neither method verifies authorship, factual accuracy, human identity or actual consent. Published findings also have a separate read-only page that exposes only public record fields. Unpublished account-backed workshops are not displayed through the selector route.

## Humanity Lab: fictional admission simulation

See [the no-KYC admission research and evaluation protocol](docs/ADMISSION-RESEARCH.md) for the differences between bounded admission, account control, credential uniqueness and real human verification.

From **Demo & research**, open **Humanity Lab**. Choose Alice, start a fictional application, then switch to Ben and Casey to record independent demo approvals. An objection puts an application on hold. The fictional applicant can appeal, and a participant who was not involved in the original reviews can decide the appeal. If no independent participant is available, the appeal stays pending. A participant cannot review their own application or review twice. This prototype accepts only the three fictional demo members and is disabled in production. It is a workflow experiment: it does not verify a person, issue a credential, grant workshop access, implement real-world appeals, protect privacy against users of the local machine, or connect to Midnight. Do not enter real personal information.

## Midnight experiment

Open the **Midnight** evidence page from Demo & research or at http://localhost:3000/midnight to inspect the selected recorded outcomes and scope mapping, run the internal consistency check automatically, and download the same fictional JSON. A separate fictional-cohort Compact contract has local circuit tests and has been exercised on an isolated local Midnight devnet with a proof server, including versioned fictional scope mapping, ledger scope comparison and an offline evidence checker. It has not been deployed to a public testnet and does not verify that participants are human. See [midnight-demo/README.md](midnight-demo/README.md) for the results, limitations, and steps to repeat the tests.

## Requirements

Node.js 22.12 or later, or Node.js 24, and npm. A PostgreSQL server is required. For local development, the included `embedded-postgres` package supplies a PostgreSQL server without Docker on supported platforms. It must run as a non-root user. Alternatively, use a PostgreSQL instance of your choice.

## Start the local demonstration

From this directory in a terminal, install dependencies once and start the demo:

```sh
npm ci
npm run demo
```

The launcher starts an embedded PostgreSQL database, applies migrations, seeds fictional data, and waits for the local web app. On macOS it opens the default browser at http://localhost:3000 automatically. Otherwise, open that address yourself. Leave the terminal open; Ctrl+C stops both servers and keeps the fictional database. Subsequent launches need only `npm run demo`. The launcher binds to loopback and uses its own local database settings rather than an external `DATABASE_URL`. It does not modify your `.env` file.

### Alternative: manual local setup

From this directory in a terminal, run:

```sh
npm ci
cp .env.example .env
npm run db:local
```

Leave that terminal open. In a second terminal in the same environment, run:

```sh
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. Select **Try the guided workshop** (or visit http://localhost:3000/workshop). Select Ben to share an initial contribution. Select Alice to open responses and propose a phase finding. Switch to Casey to raise an objection. Alice can address it. Every finding has a 24-hour challenge period, with an explicitly labeled local-demo control to end it early. Once the period ends and objections are addressed, Ben or Casey can approve the phase. Repeat through seven phases. Alice can then prepare a public preview, and Alice, Ben and Casey must each consent to that exact version before Alice publishes it. The editor keeps unsent drafts in that browser's local storage. Alice can also edit the framing or create a separate workshop. New workshops initially include only their creator. Before the first contribution, the creator can add the other fictional demo participants using the Workshop participants panel. Use My workshops to return to a workshop where the selected participant is a member.

To stop, press Ctrl+C in each terminal. The embedded database stores fictional development data in `.data/postgres`. To reset that data, stop both processes and remove that directory. Seed data is created again by the commands above.

If using your own PostgreSQL server, set `DATABASE_URL` in `.env` and omit `npm run db:local`. The default credentials and port in `.env.example` are exclusively for a local demonstration.

### Alternative: run the fictional demo with Docker

With Docker and Docker Compose installed, start from this directory:

```sh
docker compose -f compose.demo.yml up --build
```

Open http://localhost:3000. The database and development app run in separate containers; the app port is bound to localhost. This is still the fictional, unauthenticated development demo, not a production deployment. Never expose it to an untrusted network or enter real personal information. To stop it, press Ctrl+C and run `docker compose -f compose.demo.yml down`. Fictional data remains in a Docker volume. To erase the demo database as well, use `docker compose -f compose.demo.yml down -v`; that permanently removes its data.

## Backup and restore rehearsal

The CI workflow runs a bounded fictional cohort through a separate database, then restores a PostgreSQL custom-format dump into an empty test database and checks all application table contents and admission invariants. This exercises backup/restore on synthetic data only. It does not test encrypted off-site storage, retention, operator access, incident response, or recovery on an independently controlled host.

## Tests

Create a separate empty PostgreSQL database named `humanland_test` on the same local server. Then run:

```sh
DATABASE_URL="postgresql://humanland:humanland@127.0.0.1:55432/humanland_test?schema=public" npx prisma migrate deploy
DATABASE_URL="postgresql://humanland:humanland@127.0.0.1:55432/humanland_test?schema=public" npm test
npm run typecheck
npm run build
```

The integration tests clear data from the database named `humanland_test`. They refuse to run unless that name appears in `DATABASE_URL`. Never use a database containing real data. The tests check concurrent turns, transaction rollback, authorization, retries, source validation, all seven phases, timed review, reopening, version-specific consent, publication and public-record verification.

## Check a public record

After publishing a finding, use **Download public record (JSON)**. The export contains public fields only and includes a SHA-256 checksum. From the project directory, check a downloaded file:

```sh
node scripts/verify-record.mjs /path/to/humanland-public-record.json
```

That command checks whether the file agrees with its included checksum. Anyone able to replace the file can also replace the checksum. To compare against a checksum independently saved by another participant, pass it separately:

```sh
node scripts/verify-record.mjs /path/to/humanland-public-record.json --expected 64-character-lowercase-checksum
```

Keep the checksum somewhere separate from the downloaded file. A successful comparison establishes that the contents match that reference. It does not establish who created the record or whether its claims are true. Reopening a phase marks a previous finding as under review, which changes the current export and its checksum. A newly downloaded export should be compared against a newly witnessed reference.

## Current boundaries

- Public visitors see the workshop question and framing. Only demo members see working contributions.
- Contributions in the initial round appear only to their author until the facilitator opens responses.
- Before the primary round is revealed, an author can revise their contribution and earlier wording is retained. After reveal, the author can append a correction without changing the displayed contribution. Revisions and corrections do not consume a second turn. Each contribution has a combined limit of 20 revisions and corrections.
- A member receives one contribution per round. In the account-backed lab they may pass instead; a pass and a contribution consume the same allowance. A unique database constraint and locked rows enforce the allowance.
- In the account-backed lab, the facilitator can extend an expired round by seven days with a recorded reason. Existing turns remain spent, and participants can see extensions while that round is open. The deadline is shown in the browser’s local time zone, with UTC available in its tooltip. This local recovery control is not a final governance policy.
- The facilitator opens responses and proposes a finding. A different participant approves after a 24-hour challenge period and after open objections are addressed. The facilitator can end the period early in the local demo, and the record marks that it was shortened. Revising the proposed finding starts a new period.
- The facilitator can revise a pending finding, with earlier wording preserved. A facilitator can reopen an approved phase with a reason. Later findings become superseded, the group starts a new round and published findings are marked under review.
- After seven reviews, the facilitator can prepare a separate public preview. In this demonstration all workshop members must explicitly consent to the exact version before it can be published. Preparing a revision resets those decisions. Visitors can download a JSON record including previous public versions. Private contributions are not copied automatically. This is a demonstration consent rule, not a verified real-world identity system.
- Drafts are stored in the browser, not synced across devices. A failed submission leaves the draft in place.
- JSON write requests have a 128 KiB body limit. The local passkey and account-workshop write routes also enforce separate admission, ordinary workshop and objection/moderation fixed-window request budgets, including per-account limits and per-workshop limits for active workshop participants. Arbitrary workshop identifiers do not allocate budget rows. The independent review budget keeps ordinary workshop traffic from directly exhausting its allowance. A shared ingress budget counts malformed requests before parsing, and exhaustion of the ingress limit or the host itself can still affect all writes. These limits can be exhausted by an attacker, can be sidestepped with multiple accounts, and are not DDoS protection, bot detection, or proof of humanity.
- There is no real-user ballot, verified human identity, private credential, blockchain connection, notification delivery or automatic moderation. The account-backed lab has an optional fictional poll; it is not a secret ballot.
- A facilitator can add fictional demo participants before the first contribution. This is not an invitation, authentication, or human-admission system.
- The app has no real authentication. Never expose the development server to untrusted networks.

The ZIP contains source files and excludes the local Git metadata. To start your own repository after extracting it, run `git init -b main` in the project directory.

## Project records

See [docs/DECISIONS.md](docs/DECISIONS.md) and [docs/PROVENANCE.md](docs/PROVENANCE.md). The project is licensed under AGPL-3.0-only. See [LICENSE](LICENSE).
