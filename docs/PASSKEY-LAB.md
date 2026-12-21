# Passkey Lab

## What this is

An isolated localhost-only, development-only experiment for registering and signing in with a passkey using a fictional handle. It does not connect to the main workshop, the Humanity Lab, or Midnight. It includes separate fictional invitation, speaking-turn and account-backed workshop experiments. It is not production authentication, does not verify humanity, prevent multiple registrations, provide production-ready account recovery, or establish that any operator is trustworthy. No actual people should be enrolled in this lab.

## Run

Follow the main README setup, including migrations. Open `http://localhost:3000/passkeys` (not `127.0.0.1`) and use a fictional handle. Create a demo passkey, sign in and sign out. A compatible browser and authenticator or password manager are needed. The workshop remains accessible via the fictional selector. To use another local port, set `HUMANLAND_PASSKEY_LAB_ORIGIN` to the exact `http://localhost:PORT` origin before starting the server. The lab intentionally rejects other origins, and is disabled whenever `NODE_ENV=production` or `DEMO_MODE` is not `true`.

## Implementation and trust boundaries

The server uses pinned `@simplewebauthn/server` and the browser uses `@simplewebauthn/browser`. A registration or authentication challenge is stored in PostgreSQL for five minutes and linked to a random browser token in an HttpOnly, SameSite=Strict cookie. The token and session secret are stored only as SHA-256 digests. A challenge is consumed once, including on a failed verification. The server passes its fixed expected origin and RP ID to the library and requires user verification. A successful sign-in issues a separate one-hour local lab session; sign-out removes it. Credential material and session records are local development data. The server never receives a private passkey; the authenticator controls it.

## Fictional invitation experiment

After signing in, any local lab account can generate a fictional single-use invitation. This deliberately insecure issuer control exists only to test the mechanics; it is not a real organizer role. The code is shown once and its random value is stored only as a SHA-256 digest, with a 24-hour expiry. A signed-in account may redeem a code into one demo membership. Database locks serialize competing redemption and revocation, and retrying a completed redemption from the same account returns the existing membership. The issuer may revoke an unused code. An account can revoke its own demo membership; its revoked record remains, so a second invitation cannot automatically create a replacement membership. This is not credential recovery or a revocation/appeal policy for real people. An aggregate reconciliation panel classifies demo invitations as available, redeemed, revoked, or expired, and flags missing or inconsistent membership links. It reports local database consistency only; it cannot prove actual attendance or honest issuance. An active demo membership can submit one fictional contribution in a separate fixed local round. Retries of the same request are idempotent, a second contribution is refused, and revocation blocks further submission. The fixed round has no phase progression, shared discussion, real-user admission, or blockchain proof. A demo membership grants access only within the separate account-backed lab workshop; it carries no real-world participation rights and proves nothing about whether the holder is human. Real issuance, oversight, recovery, expiry policy, revocation and duplicate-person detection require further design and testing.

## Account-backed workshop experiment

An active demo membership can open a separate workshop using the existing framing, contribution and response-round logic. The facilitator may add another active fictional account before the first contribution. Members authenticate using their lab passkeys, and initial contributions remain hidden from others until responses open. Authors can add source URLs, revise their own initial text before reveal, and append visible corrections afterwards while preserving prior wording. Unsent contribution drafts are saved in browser storage when available, scoped by fictional handle, workshop and round; they are readable by anyone with access to that browser profile and are not synced across devices. Each membership receives one turn per round and can explicitly pass instead; if every participant passes, the facilitator can open the response round without a contribution. Session and membership checks are repeated inside the same database transaction as a contribution or response transition, so a revoked membership cannot start another action. Recovery preserves the underlying membership and its prior turns. This isolated experiment uses an internal member record for the same public pseudonym; it does not create a second persona. It is restricted to lab-marked workshops and cannot modify the original demo workshop. The account-backed experiment also supports all seven phase reviews, objections, independent approval, reopening, and a public draft requiring consent from every workshop participant. Real admission and production authorization are not connected.

## Fictional recovery experiment

A signed-in lab account may generate one high-entropy recovery code, displayed once and stored only as a digest. Creating another code invalidates the earlier code. The code expires after 30 days. The handle and code can be used to register a replacement passkey; success consumes the code, invalidates all existing lab sessions, replaces the prior passkey, and retains the same account and demo membership record, including a revocation. A previously verified old-passkey login is rejected if recovery changed the credential before that login could create a session.

Anyone who has both the handle and recovery code can take over the lab account. Code issuance uses an existing session without a fresh passkey confirmation, and there is no independent review, second recovery method, notification, accessible backup process, or automatic restoration of a revoked membership. This is deliberately a local experiment, not an approved policy or production-ready recovery mechanism. Treat its codes as secrets and use only fictional data.

The lab intentionally has no production-ready recovery, multiple-passkey management, session management page, production-ready traffic protection, automatic cleanup of all expired records, real account/member binding, or server-side admission policy. Syncing or losing passkeys depends on the authenticator. A passkey controls an account; one person can create many passkeys and accounts, and another person could use a shared device or credential. Session use does not prove a human is present for each message. Do not infer one-person-one-account or bot resistance from this test.

## Before considering a real pilot

Document and review privacy, origin/RP configuration, TLS, deployment, session lifecycle, CSRF/origin checks, credential management, recovery and revocation, accessibility, rate limits, abuse handling, backups, operational security, and external security review. Admission and account creation must be designed as separate, replaceable systems. Recovery must not allow an old credential and a replacement to bypass the same membership limits. Establish an evidence-backed no-KYC admission method and transparent appeal process; otherwise keep real enrollment disabled.

## Validation

The automated tests check local-only configuration, handle restrictions, challenge consumption, expiration, concurrent replay, invitation reuse, concurrent redemption, invitation and membership revocation, rejected automatic re-enrollment, concurrent and repeated speaking turns, reconciliation and discrepancy detection, recovery code replacement and expiry, session invalidation, retained membership, old-passkey races, unknown accounts and production lockout. An optional reproducible browser check uses a virtual WebAuthn authenticator. Start a separate local lab server against an isolated fictional-data-only database; the check creates two synthetic accounts and does not delete them. With a locally installed Chrome or Chromium executable, run:

```sh
HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES=1 \
HUMANLAND_BROWSER_TEST_ORIGIN=http://localhost:3000 \
HUMANLAND_BROWSER_TEST_CHROMIUM="/path/to/chromium" \
npm run test:passkey-browser
```

The test checks passkey creation, sign-in, invitation redemption, two-account workshop participation, hidden-before-reveal behavior, responses, objections and phase review, a speaking turn, membership revocation, reconciliation, one-use recovery, retained revocation, cookie settings, and sign-out. `HUMANLAND_BROWSER_TEST_ARGS` may supply a JSON array of extra browser launch arguments when required by an isolated test environment. Passing these tests is not an independent security audit, a real-world recovery test, or a proof-of-humanity evaluation.

## Local request budgets

Passkey and account-workshop write requests use separate fixed budgets of 300 per minute each; within each budget, valid lab sessions for the same account share a budget of 60 per minute. Exhausting the admission budget does not by itself exhaust the workshop budget. PostgreSQL applies the limits across app processes using the same database; exceeded limits return HTTP 429 with a retry interval. A shared budget can be exhausted by one attacker, a person can create multiple accounts, and database resources are still used to check requests. These local test controls do not protect a deployment from DDoS or prove that a participant is human. No IP addresses or legal identity details are collected for these budgets. Stale account buckets are pruned after a period of inactivity.
