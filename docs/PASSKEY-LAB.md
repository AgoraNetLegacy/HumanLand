# Passkey Lab

## What this is

An isolated localhost-only, development-only experiment for registering and signing in with a passkey using a fictional handle. It does not connect to workshop membership, the Humanity Lab, or Midnight. It includes a separate fictional invitation experiment. It is not production authentication, does not verify humanity, prevent multiple registrations, support account recovery, or establish that any operator is trustworthy. No actual people should be enrolled in this lab.

## Run

Follow the main README setup, including migrations. Open `http://localhost:3000/passkeys` (not `127.0.0.1`) and use a fictional handle. Create a demo passkey, sign in and sign out. A compatible browser and authenticator or password manager are needed. The workshop remains accessible via the fictional selector. To use another local port, set `HUMANLAND_PASSKEY_LAB_ORIGIN` to the exact `http://localhost:PORT` origin before starting the server. The lab intentionally rejects other origins, and is disabled whenever `NODE_ENV=production` or `DEMO_MODE` is not `true`.

## Implementation and trust boundaries

The server uses pinned `@simplewebauthn/server` and the browser uses `@simplewebauthn/browser`. A registration or authentication challenge is stored in PostgreSQL for five minutes and linked to a random browser token in an HttpOnly, SameSite=Strict cookie. The token and session secret are stored only as SHA-256 digests. A challenge is consumed once, including on a failed verification. The server passes its fixed expected origin and RP ID to the library and requires user verification. A successful sign-in issues a separate one-hour local lab session; sign-out removes it. Credential material and session records are local development data. The server never receives a private passkey; the authenticator controls it.

## Fictional invitation experiment

After signing in, any local lab account can generate a fictional single-use invitation. This deliberately insecure issuer control exists only to test the mechanics; it is not a real organizer role. The code is shown once and its random value is stored only as a SHA-256 digest, with a 24-hour expiry. A signed-in account may redeem a code into one demo membership. Database locks serialize competing redemption and revocation, and retrying a completed redemption from the same account returns the existing membership. The issuer may revoke an unused code. An account can revoke its own demo membership; its revoked record remains, so a second invitation cannot automatically create a replacement membership. This is not credential recovery or a revocation/appeal policy for real people. An aggregate reconciliation panel classifies demo invitations as available, redeemed, revoked, or expired, and flags missing or inconsistent membership links. It reports local database consistency only; it cannot prove actual attendance or honest issuance. A demo membership is separate from HumanLand workshop membership, carries no participation rights and proves nothing about whether the holder is human. Real issuance, oversight, recovery, expiry policy, revocation and duplicate-person detection require further design and testing.

The lab intentionally has no recovery, credential rotation, session management page, request throttles, automatic cleanup of expired records, real account/member binding, or server-side admission policy. Syncing or losing passkeys depends on the authenticator. A passkey controls an account; one person can create many passkeys and accounts, and another person could use a shared device or credential. Session use does not prove a human is present for each message. Do not infer one-person-one-account or bot resistance from this test.

## Before considering a real pilot

Document and review privacy, origin/RP configuration, TLS, deployment, session lifecycle, CSRF/origin checks, credential management, recovery and revocation, accessibility, rate limits, abuse handling, backups, operational security, and external security review. Admission and account creation must be designed as separate, replaceable systems. Recovery must not allow an old credential and a replacement to bypass the same membership limits. Establish an evidence-backed no-KYC admission method and transparent appeal process; otherwise keep real enrollment disabled.

## Validation

The automated tests check local-only configuration, handle restrictions, challenge consumption, expiration, concurrent replay, invitation reuse, concurrent redemption, invitation and membership revocation, rejected automatic re-enrollment, reconciliation and discrepancy detection, unknown accounts and production lockout. An optional reproducible browser check uses a virtual WebAuthn authenticator. Start a separate local lab server against an isolated fictional-data-only database; the check creates two synthetic accounts and does not delete them. With a locally installed Chrome or Chromium executable, run:

```sh
HUMANLAND_BROWSER_TEST_ALLOW_FIXTURES=1 \
HUMANLAND_BROWSER_TEST_ORIGIN=http://localhost:3000 \
HUMANLAND_BROWSER_TEST_CHROMIUM="/path/to/chromium" \
npm run test:passkey-browser
```

The test checks passkey creation, sign-in, invitation revocation and redemption, membership revocation, reconciliation, cookie settings, and sign-out. `HUMANLAND_BROWSER_TEST_ARGS` may supply a JSON array of extra browser launch arguments when required by an isolated test environment. Passing these tests is not an independent security audit, a real-world recovery test, or a proof-of-humanity evaluation.
