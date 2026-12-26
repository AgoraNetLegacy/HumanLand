# Rehearse admission with two witnesses

This local, fictional experiment tests whether HumanLand can withhold invitations until two assigned passkey accounts each report the expected attendance. One person can run the entire rehearsal. It needs no identity documents, personal details, face capture, wallet or network transaction.

## Start with the isolated tests

From the project directory after installing dependencies, run these commands.

```sh
npm run db:generate
npm run test:isolated
```

The second command uses a temporary PostgreSQL database on loopback, applies migrations and runs the application tests. It accepts no target database. The suite covers ordinary admission, no issuance before review, duplicate submissions, conflicting counts, two simultaneous release requests, expiry, cancellation and closure. The Chrome workflow in CI uses a single virtual authenticator for both witnesses and a participant. The restore drill compares all rows and checks that the participant account differs from both witness accounts.

## Try the workflow by hand

**Use a separate fresh checkout with its own empty demo database.** Keep your existing workshop database. Do not reset it. The organizer commands must connect to the same local demo as the browser. A seal is permanent for that database. An earlier invitation or membership prevents sealing.

1. Start the fresh checkout with `npm run demo`. On **Membership**, register two fictional passkey accounts, for example `oak` and `pine`. Do not generate invitations. Count three imaginary participants, excluding witnesses.
2. In a second terminal in that checkout, run `npm run cohort:lab -- prepare 3 oak pine`. This fixes the expected count and the two roles. Skip the ordinary `create` command. No slots exist yet.
3. Reload **Membership**. Sign in as the first witness. Enter the number of attendees under **Witness attendance**, check it and select **Submit final count**. Sign out. Repeat as the second witness. Reports cannot be changed. A repeat of the same report is harmless.
4. Run `npm run cohort:lab -- status`. While either report is missing it shows `pending`. Two reports of three produce `ready`. Any other pair gives `disputed`, including two matching reports of two. No release is possible on disagreement. Close a disputed rehearsal with `npm run cohort:lab -- close`. There is no override or reopening.
5. When ready, run `npm run cohort:lab -- release` once. Copy codes privately from this terminal. Lost codes cannot be retrieved or replaced. Each expires 24 hours after release. The database stores their digests.
6. Register a new fictional passkey account with one code and sign in. Inspect the admission totals. Cancel an unused slot with `npm run cohort:lab -- cancel 2` or close remaining enrollment with `npm run cohort:lab -- close`. Closing does not revoke existing memberships or freeze voting.

## What the evidence means

The application derives the reporting account from a valid session. There is no second passkey prompt on submission. The form hides the target during review and displays only that account's own report. The operator knows the target and handles. The database stores account references, counts and timestamps. An operator with database access can read or alter them. Do not record real attendance, share terminal transcripts or treat the count as an anonymous public audit.

The admission transaction lock serializes preparation, reports, release, registration, redemption and closure. The database constrains the roster to two different account slots. Each witness account is excluded from redemption. This cannot stop one operator controlling multiple accounts, colluding witnesses, false counts, transferred codes or a person using a separate participant account.

Before any real trial, design an independent appeal and a safe way to pause affected voting, evaluate access barriers and recovery, and agree on retention and oversight. This exercise makes no claim of human uniqueness.
