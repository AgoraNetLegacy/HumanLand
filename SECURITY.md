# Reporting a security concern

Please report concerns about the [public Explore preview](https://humanland.org/) or the current `main` branch. Include the affected URL and time or the local commit you tested. The public site serves a static reader. The full application and its demo accounts are for local use only. Older snapshots have no separate maintenance stream.

## Contact maintainers privately

1. Open [HumanLand security advisories](https://github.com/AgoraNetLegacy/HumanLand/security/advisories). If **Report a vulnerability** is available, use the private form.
2. If the form is unavailable, [request a private reporting channel](https://github.com/AgoraNetLegacy/HumanLand/issues/new) using only the words “Please enable private vulnerability reporting for HumanLand.” This request is public. Wait for a verified maintainer to establish a private channel before sharing details.
3. Keep vulnerability details out of public issues, pull requests, commits and workflow logs. Avoid sending information to an unverified address.

## What to include privately

Describe the affected feature, expected and observed behaviour, potential impact and minimal steps using fictional accounts in your own isolated local copy. Include the branch, commit and relevant software versions. Remove identifiers and personal paths. Never send credentials, passkey data, session cookies, private drafts, votes, raw logs or database copies.

Stop if you encounter someone else's data. If you exposed a credential, revoke or rotate it promptly and describe the credential type without sharing its value.

## Maintainer review

Acknowledge the report privately, assess affected branches and reproduce with fictional data. Agree on disclosure timing with the reporter. Verify the fix with a regression test and review the public change for sensitive information before publication.

Before security sign-off, review [Dependabot](https://github.com/AgoraNetLegacy/HumanLand/security/dependabot), [code scanning](https://github.com/AgoraNetLegacy/HumanLand/security/code-scanning) and [secret scanning](https://github.com/AgoraNetLegacy/HumanLand/security/secret-scanning) with authorized access. Record the review date, branch coverage, outstanding counts and remediation decisions privately. Record inaccessible results as unknown. Confirm the private reporting form is available to contributors.
