# HumanLand: post-quantum readiness and migration plan

**Status: 22 December 2026.** Local cryptographic capability experiments only.
No production infrastructure was deployed or changed. The entire HumanLand
platform is **not** claimed to be post-quantum secure. AgoraNet is untouched;
the design introduces no KYC, biometric repository, personal identifiers or
real wallet use.

## Threats and design decisions

A sufficiently capable future quantum computer threatens the public-key
schemes on which many present authentication and key-establishment protocols
depend. Network traffic captured now could reveal sensitive content later
("harvest now, decrypt later"), even if there is no such attacker today.
Long-lived signed records and software provenance have a different risk:
a future attacker could create forged classical signatures.

Use published, standardized cryptography in mature libraries/protocols, not
a HumanLand-designed cipher, key exchange, credential protocol or ZK proof.
NIST finalized FIPS 203 (ML-KEM, key establishment), FIPS 204 (ML-DSA,
digital signatures) and FIPS 205 (SLH-DSA, hash-based signatures) in 2024.
NIST IR 8547 is a migration roadmap, not a guarantee or certificate that a
particular application is secure. Prefer hybrid transport and phased
migration with explicit algorithm policy and audited downgrade controls.
Minimize collection and retention first; future cryptanalysis cannot expose
information which was never collected.

## Inventory: present vs intended

| Surface | Current code / dependence | Priority and migration |
|---|---|---|
| Browser-to-service transport | Local development uses HTTP on loopback; no public TLS deployment. Optional third-party Turnstile HTTPS is separate. | Before real data, protect all public paths using TLS 1.3 hybrid X25519MLKEM768 where supported. Inventory reverse proxies, certificates, terminating parties and permitted fallback. Test, don't assume negotiation. |
| Service-to-origin and internal links | No internet-facing origin. Database is local PostgreSQL; optional Ollama loopback, separate Midnight proof server, external Turnstile and future services. | Before deployment, test every encrypted hop; restrict networks and database roles; apply authentication, certificate validation and hybrid key establishment to sensitive links as supported. No assumption that an edge TLS setting covers the origin or database. |
| Passkeys | SimpleWebAuthn registration, verification, COSE credentials and recovery; conventional authenticator signature algorithms as negotiated. No demonstrated PQ WebAuthn flow. | Keep existing passkeys. Inventory actual algorithms and authenticator/browser support; version credential records and add standardized PQ credential support only when the verification stack and compatible authenticators are reviewed. Plan migration/recovery and fresh sensitive authorization without silently downgrading or requiring KYC. |
| Session, invitation, recovery tokens | Random 32-byte session secrets, 24-byte invitation/recovery secrets, SHA-256 token hashing. | Retain strong randomness and bounded expiry, secure cookies in production and separate secret purpose. Re-evaluate parameters with cryptographic review; no public-key signature is used for these opaque tokens. |
| Checkpoint sampling and nonce | HMAC-SHA-256 with random 32-byte workshop seed; 24-byte challenge nonce and server-side state. | Keep domain/scope binding and rate limits; rotate secrets only with reviewed policy preserving member fairness. Does not prove human presence or unique identity. |
| Public findings | Versioned SHA-256 digest with deterministic JSON and optional independent digest. Not an authenticated signature or trusted timestamp. | Lab demonstrates independent classical and ML-DSA-65 signatures on the same explicit fictional record. Before adoption, use independently governed public keys, signed key registry/rotation/revocation and archival timestamp evidence; review a standardized signature/serialization format and verifier resource limits. Existing format remains unchanged. |
| Database and backups | Fake development database; backups/restore drill with fictional data; no claim that the database or backups are encrypted or independently managed. | Before real data, define confidentiality classes, retention/deletion, access controls and key custody. Use vetted authenticated symmetric encryption (e.g. AES-256-GCM through a reviewed storage/envelope-encryption system with correct nonce management) and review post-quantum exposure of key wrapping, replication and backup transport. Test restores, rotation and lost-key recovery. Encryption at rest does not hide plaintext from the running service or its operator. |
| Midnight | Separate Compact, persistentHash domain-scoped fictional markers, compiled proof system, wallet/network and SDK dependencies. Local devnet only; no app ledger integration. | Inventory the precise commitments, proving system, elliptic-curve assumptions, wallet signatures, node/indexer TLS and upgrade mechanisms with Midnight maintainers. ZK selective disclosure alone does not establish post-quantum soundness or privacy. Keep actual private content, credentials and sensitive linkable data off immutable ledgers. No claim that Midnight is PQ-secure or that switching the app TLS solves ledger crypto. |
| Repository/build artifacts | Git revision history, package integrity, Actions CI. Dependency on hosted Git/service signatures and platform PKI. | Inventory release-signing and verification tools, signing identities, certificate and timestamp trust. Plan signed reproducible releases using independently distributed public keys and reviewed transition formats; no proprietary custom update protocol. |
| Sentinel and AI | Deterministic read-only aggregate counters; optional loopback model interface. No actual model inference yet. | Sentinel may *monitor* independently verified TLS capabilities, certificate expiry, algorithm inventory, missing signatures and rotations. It must not choose cryptographic primitives, see secrets, perform arbitrary network scans, or rotate/revoke keys or change authentication policy itself. |

The current local token and hash use does not rely on factoring or discrete
logarithms. Quantum attacks on symmetric algorithms and hashes have different
assumptions and strengths; review parameters rather than replacing strong
primitives with unreviewed crypto. The inventory is a manual review snapshot,
not an automatic exhaustive cryptographic bill of materials or independent
security audit.

## Cloudflare deployment proposal (not configured)

Cloudflare's official documentation describes hybrid TLS key agreement with
X25519MLKEM768 at its edge and support on the origin connection. Evaluate
Cloudflare as an optional edge defense, alongside direct/self-hosted hybrid TLS;
do not make an outside provider the root of participant identity. If using a CDN
that terminates TLS, it can access plaintext at the termination boundary;
this is not end-to-end application encryption against that provider.
For sensitive paths require a verified compatible group on each relevant hop,
not a silent fallback. Test older clients and an accessible alternative before
enforcement. Track negotiated groups on **both** sides, TLS versions and
certificate trust, distinguish cached responses and unavailable telemetry from
successful PQ handshakes, and plan origin firewall/certificate authentication.
Cloudflare's new origin/client key-exchange group telemetry can inform an
aggregate Sentinel report; it is not independently sufficient proof of
end-to-end quantum protection.

## Local PQ lab (isolated from the running application)

Run from HumanLand with Node 24.8 or later (native ML-DSA since 24.6;
ML-KEM since 24.7, SLH-DSA since 24.8; the local result below used 24.24.0/OpenSSL 3.5.10) and an
`openssl` command for ephemeral certificate generation:

```sh
npm run pq:lab
npm run test:pq
```

No database, third-party API, network service, wallet, credentials or real
data are required. The TLS test listens only on a random loopback port for the
duration of the test and removes its short-lived test certificate/private key
files afterward; do not reuse test keys. A process crash can leave temporary
files. No receipt private keys are exported. Native Node crypto and TLS are
used; these tests do not certify a FIPS-validated implementation.

Demonstrations:

1. **ML-KEM-768**: two parties establish matching 32-byte secret buffers
   from a test encapsulation; a different key or altered encapsulation does
   not produce the same secret. ML-KEM uses implicit rejection; this is
   not authentication, a standalone encryption protocol or a claim that a
   malformed ciphertext must throw. No secrets are printed. Production key
   establishment must use a standardized authenticated protocol.
2. **Versioned fictional record signatures**: Ed25519 and ML-DSA-65 both
   sign the same precisely scoped canonical public record statement. Verification
   requires the two public keys supplied independently rather than trusting
   keys included by the signer. Tests reject record modification even after
   recalculating its existing digest, wrong keys, a missing or corrupt
   signature, algorithm downgrade, mismatched scope and malformed metadata.
   Both signatures are required; there is no classical fallback. This is
   an isolated format experiment, not an adopted hybrid-signature standard,
   timestamp service, release signing, real voting/identity/consent evidence
   or actual application authorization. No signing keys are issued to users;
   no code in the normal web app calls this lab.
3. **Real TLS negotiation**: a TLS 1.3 server restricted to X25519MLKEM768
   and a configured client using a temporary trusted classical ECDSA P-256
   test certificate authenticate and negotiate that exact group. A client
   offering only X25519 is rejected. This verifies the local Node/OpenSSL
   transport capability and basic downgrade control, not a quantum-resistant
   certificate chain or any internet-facing HumanLand connection. Failure
   is explicit if the runtime or system OpenSSL command cannot execute the test.
4. **SLH-DSA-SHA2-192s**: a second standardized signature family (FIPS 205)
   independently signs and verifies synthetic evidence and rejects an altered
   message, altered signature or unrelated key. The observed signature is
   16,224 bytes, versus 3,309 bytes for ML-DSA-65 in the paired receipt lab.
   This is a capability/size comparison, not a production algorithm decision or
   performance benchmark. No application or credential uses this alternative.
5. **AES-256-GCM**: a one-use random 256-bit key and 96-bit IV authenticate
   and encrypt a synthetic in-memory payload with a 128-bit authentication tag
   and versioned associated data. The round trip verifies and an altered
   ciphertext, key, IV, tag or associated metadata is rejected. The test does
   not expose unauthenticated plaintext or persist the key/ciphertext. It is
   not an encrypted database, backup format, production nonce allocator,
   key wrapping, rotation or KMS implementation. A reviewed storage system
   must separately enforce unique key/IV pairs and test key custody and recovery.

The normal application continues to support Node 22 and 24. PQ tests are a
separate Node 24 CI job, so an environment without native PQ support cannot
silently count classical tests as PQ successes.

## Production gates in order

1. Expand the cryptographic inventory by actual software/library versions,
   algorithms, storage, data flow, owner, key lifetime and dependency/vendor
   support; define a privacy-minimized threat model and migration policy.
2. Stage authenticated hybrid TLS at ingress, origin and key sensitive links.
   Verify negotiated groups, record availability/compatibility benchmarks and
   fail-safe rollback, and prevent unauthorized classical fallback. Do not
   publish or accept real sensitive participation yet.
3. Harden storage/backup key management, audited permissions and recovery.
   Test with fictional data before any real user migration.
4. Review interoperable post-quantum signing and credential standards,
   including browser/authenticator support and independently anchored release
   and record signatures. Build rotation/revocation, timestamp/archive
   validation and migration test fixtures before requiring new credentials.
5. Independently assess Midnight's precise cryptographic assumptions and
   migration plans. Prove private scope/receipt handling without placing
   personal information on-chain; do not label zero knowledge "quantum safe"
   without evidence.
6. Extend Sentinel only to report bounded, aggregate crypto health, downgrade
   events and independent audit evidence. Require deterministic approved
   security policies and independent review for enforcement and key changes.
   Continue the Sentinel testing/model evaluation separately.

Sources (22 December 2026):
- [NIST SP 800-38D GCM authenticated encryption](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [NIST FIPS 205 SLH-DSA](https://csrc.nist.gov/pubs/fips/205/final)
- [NIST FIPS 203, 204 and 205 approval](https://csrc.nist.gov/News/2024/postquantum-cryptography-fips-approved)
- [NIST IR 8547 transition roadmap](https://csrc.nist.gov/pubs/ir/8547/final)
- [NIST crypto agility guidance](https://csrc.nist.gov/news/2025/considerations-for-achieving-crypto-agility)
- [NIST PQ migration FAQ and inventory](https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/)
- [Node.js native crypto API](https://nodejs.org/api/crypto.html)
- [Cloudflare PQ origin TLS](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-to-origin/)
- [Cloudflare negotiated origin group telemetry](https://developers.cloudflare.com/changelog/post/2026-12-22-tls-origin-key-exchange-group/)
- [Midnight proof-server and private-state guidance](https://docs.midnight.network/guides/run-proof-server)
