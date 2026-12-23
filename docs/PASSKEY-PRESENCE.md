# Fresh passkey checks for participation

**Decision, 22 December 2026.** For the no-KYC lab, ask the existing account authenticator to confirm a fresh, scoped challenge when a participant is about to use a consequential action. Keep ordinary actions unchanged. The server verifies the signature and requires the WebAuthn user presence (UP) and user verification (UV) flags. The most HumanLand should display is **Passkey confirmed for this action**.

This is evidence from a credential. It cannot establish physical liveness, unique enrollment, human authorship, independent judgment, or freedom from coercion. A software credential can produce a valid assertion in automated tests. Someone who controls multiple accounts may confirm each. Sync, shared devices and credential recovery complicate the relationship between credentials and people.

## Try it on localhost

1. Run `npm run demo` from the updated development branch. It generates the client and applies the database migration to the local demo. Open [Passkey Lab](http://localhost:3000/passkeys), use a fictional account with a demo membership and open the account-backed workshops.
2. Under the default configuration, create a new workshop with random checks **off**. In **Create a demo poll**, enter a question and two options. Select **Require passkey confirmation from every voter**. This alone makes it a major poll. The facilitator cannot replace the method after opening it.
3. As an eligible voter select **Start or renew check**, then **Confirm with passkey**. Approve the browser request using your registered passkey. Cancellation leaves the vote available. Refreshing resumes a pending check in the same session. A different session needs its own confirmation.
4. Select an option and **Cast demo vote** separately before expiry. The check does not sign or submit the selected option. It authorizes one opportunity to vote in that poll. The operator can see individual votes in the existing demo database.

To try randomly selected speaking turns, start with `HUMANLAND_CHECKPOINT_PROVIDER=PASSKEY npm run demo`. Create a new workshop with random checks enabled. The existing stable selection applies to roughly one quarter of member-rounds. Major polls inherit the workshop provider. Where no workshop policy is enabled, a major poll uses the configured provider. The extra poll checkbox is available only with the default puzzle setting and no frozen workshop provider. No external service, wallet, document, email, phone, camera or microphone is required by the app.

## What the implementation enforces

| Stage | Server behavior |
| --- | --- |
| Start | Recheck session, account, membership, workshop, live poll or round, eligibility and unused action. Issue a random challenge for that scope and allow only the current account credential. |
| Verify | Match the session, challenge and scope. Use SimpleWebAuthn to check the credential assertion, configured localhost origin, RP ID, challenge, signature, UP, UV and credential counter. Invalid assertions against a matching pending check consume that nonce. |
| Approval | Save only the expiry alongside the challenge state. The five minutes start at issuance and end sooner if the session expires. Replaying an assertion cannot extend approval. The app does not retain the raw assertion. |
| Submit | Recheck eligibility and consume approval in the vote or contribution transaction. A failed transaction rolls back consumption. An idempotent retry returns the existing action. |
| End | Successful use deletes the passkey checkpoint. Deleting a session on logout or recovery cascades to remaining linked checks. Expiry blocks use immediately. An unused expired row can remain until replacement or session cleanup. |

Only one challenge or approval can be active for a member and action. Starting the same check from a second valid session replaces the first one, which may inconvenience users who switch devices. The server still trusts an active session after confirmation until the approval is spent or expires. Anyone controlling that session during that interval might use it. The authenticator does not display or sign a human-readable ballot. Ordinary sign-in, recovery, membership rules and budget enforcement remain separate.

## What each party learns

- **Device and passkey manager.** A PIN, device unlock or biometric may be used locally. The WebAuthn response sent to HumanLand excludes the PIN and biometric sample. HumanLand cannot determine which local method was used or require a new fingerprint scan on every request.
- **HumanLand.** The service sees the pseudonymous account, credential identifier, assertion, origin, membership, action scope and timing. The temporary checkpoint references the existing session digest. The service can link participation to the account. Request and backup metadata require separate retention review.
- **Sentinel.** Existing aggregate success, failure, retry and expiry counters apply. The new check sends no credential, answer, ballot or identifier to Qwen. No model decides eligibility.
- **Other services.** The passkey provider path makes no application call to Turnstile or Midnight. A device or password manager may independently use synchronization services.

## Comparing approaches

| Method | Useful claim | Main unresolved issue |
| --- | --- | --- |
| WebAuthn with UP and UV | Fresh assertion from the registered credential for an eligible action | Trust in the authenticator and client. A passing software fixture illustrates the limit. |
| Puzzles and traffic checks | Additional friction or service-health evidence | Accessibility, automation and false exclusion. Keep a separate research track. |
| Privacy Pass | An issuer can attest to a property and support unlinkable redemption under specified trust assumptions | The attester must still establish the property. A token alone cannot establish a unique human. Using it inside a logged-in vote would still reveal the account. |
| Independent witnessed admission | A human observer might attest to a defined encounter | Coverage, collusion, duplicate enrollment, privacy and appeals. No witness group is required for today's lab. |
| Private membership proof | Potentially show membership and one-use eligibility without publishing identity | The issuer's enrollment quality remains decisive. This change issues no Midnight credential. |

**Next experiment.** Before adding an issuer, compare the software fixture with a consenting tester using a device passkey, a PIN-capable external key and keyboard-only navigation. Use fictional accounts. Record only aggregate completion, cancellations, retry success and elapsed time. Include a lost-device recovery rehearsal and a shared-device scenario. Confirm a second account can still pass and publish that limitation. Do not infer an applicant is a bot from cancellation. Any real voting pilot needs accessible equivalents, independent review, recovery, appeals and a deadline policy.

## Reproduction and references

- [Presence verifier](../lib/passkey-presence.ts), [checkpoint lifecycle](../lib/participation-checkpoints.ts) and [workshop integration](../lib/account-workshop-lab.ts).
- [Functional WebAuthn tests](../tests/passkey-presence.test.ts) exercise a locally generated software credential with the actual verifier. [Database tests](../tests/account-workshop-lab.test.ts) cover concurrent replay, session isolation, expiry, receipt consumption, rollback and deletion. [Chrome test](../scripts/test-passkey-browser.mjs) uses a virtual authenticator. None measures behavior of a real human or device.
- [W3C WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/) defines presence, verification, assertion validation and biometric privacy.
- [RFC 9576, Privacy Pass Architecture](https://www.rfc-editor.org/rfc/rfc9576.html) describes attestation trust and unlinkability assumptions.
- [W3C, Inaccessibility of CAPTCHA](https://www.w3.org/TR/turingtest/) surveys barriers and alternative approaches.

## Extra time for a speaking round

An active workshop member with an unused turn can choose **Need more time to participate?** and **Add 24 hours for everyone**. Use it before the initial or response round expires. It adds exactly one day to the scheduled deadline. The facilitator does not need to be online. This is a local policy experiment chosen to limit the delay from repeated requests. Participants do not need to explain an access barrier or convince a provider to let them ask for help.

- The request body contains the action and workshop and round IDs. The server authenticates the session and rechecks membership, round state and turn use under the workshop lock. It stores the original deadline and grant time on the round. No requester field, check answer, draft or vote accompanies that record. Operators may see requests and timing can identify a participant in a small group.
- Duplicate and concurrent requests share one extension. No checkpoint is granted, renewed or consumed. No contribution, pass or extra turn is created. The current draft remains in the browser subject to local storage availability.
- For both this extension and the existing facilitator extension, the server blocks revealing initial contributions, proposing a finding and reopening an earlier phase while active members have unused turns and the deadline has not passed. Revoked memberships do not hold up the transition. Normal phase requirements still apply. Refresh the page to see changes made elsewhere.
- If a transition wins the lock first, the request cannot reopen the old round. A facilitator can still grant a documented seven-day extension after expiry while the round is open. That manual extension cannot be topped up with another participant-triggered day.

A full application outage can prevent requests. This feature does not detect provider incidents, establish human uniqueness or guarantee participation. It adds a bounded opportunity to retry.

## Extra time for a major poll

A voter with an unused vote can select **Having trouble completing the check?** and **Request more voting time**. No successful checkpoint, contribution, ballot selection or personal explanation is required. Once recorded, the request blocks early closure even from a stale browser. It does not automatically add time. Continue trying to complete the check if possible.

The server authenticates the membership and groups requests into one flag on the poll. The flag contains no author, voter count, request timestamp or choice. The facilitator sees it on the next page load, including in **Your next actions** after they have voted. Other participants do not see pending requests. Operators can see backend activity and a small group might infer who asked.

For an access problem that affects a major poll, the facilitator can select **Extend voting after a problem with checks** before the deadline, even if a participant cannot reach the request form. This adds 24 hours to the original deadline once. Every participant can see the extension time and both deadlines. The server prevents early closure afterward. No votes, eligibility records, passkey grants or other challenge expiry times change. The original checks still apply.

This manual local policy does not detect an outage or guarantee relief. It cannot reopen a poll with visible results. Requests share the ordinary workshop budget, separate from the checkpoint budget. If the whole application is unavailable, the request cannot reach the server.
