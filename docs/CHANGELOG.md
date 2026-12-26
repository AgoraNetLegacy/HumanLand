# Development history

## Unreleased

- Replaced the temporary star brand mark with an original mint-green Flower of Life symbol and favicon, retaining the existing visual palette.

- Added author-selected claim types and source relationships in the account-backed workshop, persisted in browser drafts and enforced by replay validation. These are not fact-checking badges.

- Added a versioned fictional Midnight scope mapping, ledger scope comparison in the network harness, canonical public evidence consistency check, and devnet CI artifact. These do not establish a production scope authority or real human verification.

- Added authenticated in-app reminders for available turns, phase review, objections, overdue rounds, pending votes and publication decisions. External delivery is not implemented.

- Added a separate public-record reader and restricted unpublished account-backed workshops to the authenticated lab. Added a synthetic backup/restore drill to CI.
- Added a Verify page that checks a public export locally in the browser, with an optional independent reference checksum, using the same schema and canonicalization as the offline verifier.

- Gated new passkey registration on an available slot in sealed mode. Verified registration, membership and code consumption commit atomically.
- Added an optional sealed fictional cohort: fixed numbered slots, one-time organizer issuance, cancellation, closure, aggregate reconciliation and server-side enforcement. Self-issued codes remain only in the default fixture mode.
- Added database concurrency checks and a separate bounded browser exercise. A finite cohort is not proof of unique humanity.

## 0.4.0

- Added a versioned public export with a deterministic SHA-256 checksum and a standalone offline verification command.
- Added checks for modified content, replaced records, invalid schemas and independently supplied checksum mismatches.
- A checksum included in a file can be replaced with the file. A trustworthy comparison requires a reference kept independently. This does not prove authorship, truth, real consent or which code a remote server runs.
- The identity selector remains a local fixture. Midnight and proof of humanity are not connected.

## 0.3.0

- Added a 24-hour challenge period and a clearly identified local-demo control for ending it early. A changed finding starts another challenge period.
- Added reopening of approved phases with a reason, preservation of superseded decisions and historical public warnings.
- Added publication previews and version-specific approval from every fictional workshop participant. A revised preview resets previous decisions.
- Added database and browser checks for review timing, concurrent changes, reopening, consent and private-data-free public exports.
- The participant selector remains a local fixture. Real authentication, proof of humanity, Midnight and independently verifiable records are not connected.

## 0.2.0

- Added all seven first-principles phases to the local demonstration. Each phase has a primary round, a response round and a proposed finding.
- Added objections, facilitator responses, preserved disagreement, a second demo participant's review and the ability to revise a pending finding while retaining previous wording.
- Added approved phase history and a separately written public finding. Visitors can download a JSON record and read previous public versions.
- Added PostgreSQL integration tests for phase transitions, concurrent approvals, objections, review and publication. The browser flow was exercised through all seven phases.
- Kept this as a fictional local demonstration. The demo identity selector is not authentication. Midnight, proof of humanity, timed challenge windows, reopening an approved phase and comprehensive publication consent are not implemented. Public finding changes are entered by the facilitator without a separate publication reviewer.
- The JSON download is a readable public export. It does not yet have a manifest, independent integrity verification or an importer.
