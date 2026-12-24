# Initial implementation decisions

- A new local repository preserves AgoraNet independently. There is one fictional membership and one handle per participant.
- PostgreSQL is used for local development and integration tests. Embedded PostgreSQL is a local convenience, not a production deployment mechanism.
- Each of the seven phases has a primary round, a response round and a finding reviewed by another demo participant. Open objections must be addressed. A 24-hour challenge window and reopening of approved phases are included in the local demo. A clearly marked demo control may end the window early. Full governance remains a later milestone.
- The demo uses a clearly labeled participant selector. It is unavailable in production and makes no claim about human uniqueness.
- One membership may use one turn per round. Changing a reply target does not create another allowance. The application locks the round, reserves the turn and writes the contribution in one transaction.
- Drafts remain in browser local storage after a rejected request. They are not confidential against someone with access to that browser.
- The seeded round has a distant demo deadline so the example stays usable. Real workshops require an explicit and understandable schedule.
- A public record contains only text manually entered and approved for publication. Earlier public versions remain available. All workshop members consent to the exact preview before publication in the demo. The participant selector is not authenticated, so the demo does not establish real-world consent. Independent record verification remains future work.
- Midnight is planned for a separate testnet milestone. It is not connected in the local prototype.

- The optional bounded admission mode seals one fictional database to a finite set of numbered codes. Admission mutations serialize via a database advisory lock. The cap is an operational constraint, not a claim of human uniqueness; the operator and database remain trusted.
- The independent record checker now runs in the browser as well as offline in Node, using the same schema and canonicalization. The public reader queries only the explicit public record allowlist; private account-backed workshops are excluded from the selector route. A matching checksum requires an independently retained reference to detect whole-file replacement.

## Proposed V3 sequencing · 24 December 2026

[Living library and Living Ledger](HumanLand-Implementation-Plan-v3.md). Build an accessible issue page with stable version references first. Keep the reviewed public history separate from working data. Test independent archives and recovery before deciding whether a public directory fingerprint on Midnight adds value. A chain cannot restore missing files or settle disputed claims. This proposal leaves network use, funding, the approval policy and independent governance open. No external submission is authorized.
