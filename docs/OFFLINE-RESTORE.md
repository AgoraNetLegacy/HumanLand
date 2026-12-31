# HumanLand offline recovery drill

Use a clean computer with Node 24 already installed. This reader needs no npm packages, network, database, account or signing key. It reads fictional public issue histories. Keep the reader, mirror and verification files in separate directories.

## Before running code

Obtain the reader from a trusted source. Ask the custodian for the SHA-256 digest of SHA256SUMS through an authenticated channel separate from the package. From the reader folder on macOS or Linux, run the first command and compare the entire result before running the second.

```sh
shasum -a 256 SHA256SUMS
shasum -a 256 -c SHA256SUMS
```

Stop if the digest differs, any check fails or there are unexpected files or links. The list covers all reader files except SHA256SUMS itself. An attacker who controls both the directory and your digest can replace both.

## Inputs

Arrange these separately in a sibling folder named evidence.

- public.json is the publisher's Ed25519 public key. Authenticate it independently. Never transfer private.json.
- saved.json is the latest signed chain retained by the custodian. Obtain current withholding instructions before presenting a copy to others.
- release.json is the candidate signed chain. Check for a newer release separately. Two stale chains can agree.
- mirror is a dedicated folder of permitted issue histories. Keep other files outside it. Make a fresh, restricted mirror if a hold has changed.

Use a trusted local disk, a fresh output path and stable inputs. Disconnect the original host, database and alternate mirror. Run from the reader directory.

```sh
node scripts/issue-mirror.mjs audit ../evidence/public.json ../evidence/saved.json ../evidence/release.json ../evidence/mirror
node scripts/issue-recovery.mjs signed ../evidence/release.json ../restored ../evidence/public.json ../evidence/saved.json ../evidence/mirror
```

Stop on either failure. A hold suppresses the entire affected history. To narrow the recovery further, append --withhold=HL-WATER-0001 to the signed command. A failed or interrupted run may leave partial output. Use a new directory on retry. Never fall back to an unsigned recovery to resolve a signed check failure.

## Review the result

1. Open restored/index.html offline. Read the latest edition and an earlier one. Find the supporting sources, limitations and unresolved disagreement. A displayed application route is a reference only. This format includes no signed project or finding editions.
2. Compare restoration.json with the signed release and separately saved audit results. Check the sequence, checkpoint digest, edition counts, source counts and dissent indicators. The report summarizes this run and is unsigned. A withheld entry gives only its identifier and status.
3. Compare the recovery index digest with reference.json. A stricter local hold changes this index. With any hold, expect no combined library.json. Check that the held history file and article are absent.
4. Record the reader digest, checkpoint digest, public key source, date, run time, bytes, missing files, conflicting histories and unresolved questions. Keep private paths, handles and keys out of shared reports. Repeat with a missing history and older release in separate disposable copies. Each should fail against the appropriate reference.

A successful drill establishes what the supplied files could restore. It cannot establish freshness, approval, truth or independent custody. The package does not restore membership, private records or a running service.
