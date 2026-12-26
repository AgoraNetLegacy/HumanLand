# Human Participation Assurance V1

26 December 2026 · Local demonstration with fictional accounts

HumanLand asks for fresh evidence of account control during participation. The first stage covers **new contributions and votes in account-backed workshops**, including workshops created before the upgrade. Reading, the guided fictional demo, passing a turn, editing an earlier contribution, other community features and publication consent are outside this policy. No KYC or one-person-one-account requirement applies.

## Try the default flow

1. Run `npm ci` and `npm run demo` from the development checkout. Leave the existing `.data` in place. The migration starts each session without assurance and invalidates old unbound Turnstile challenges. It preserves contributions, votes and memberships.
2. Create a fictional passkey, activate a demo membership and open **My workshops**. Start a private workshop, enter a draft and try submitting it before confirming. The server should keep the turn available and require a check.
3. Choose **Start or renew check**, then **Confirm with passkey**. Use your registered authenticator. Confirming never submits text. Submit separately within the five-minute window.
4. Create a poll, select an option and confirm a fresh passkey challenge. Cast the vote separately. No workshop setting exempts an ordinary poll.

## Server rules

| Trigger | Required action |
| --- | --- |
| First contribution in a session or 15 minutes since the last passkey-confirmed contribution | Confirm the registered passkey with user verification. |
| Scheduled follow-up | Confirm a passkey or use Turnstile if configured. The initial check and votes always use a passkey. |
| Account at 75% of its current workshop or checkpoint request budget | Require a passkey for the new turn while pressure persists. Sentinel and this rule use the same deterministic budget counters. No model or aggregate traffic spike can suspend a participant. |
| Every workshop vote | A separate passkey approval bound to this session, member, workshop and poll. A vote cannot refresh the contribution schedule. |

After a checked contribution commits, the server draws a uniform allowance from zero to six further unchecked contributions. This averages one check per four turns before time and pressure rules. The allowance belongs to the membership across workshops. Refreshing, switching workshops, passing, failing, rolling back or retrying the same action cannot draw another allowance. A new login always needs a first check. The server locks the session, account and membership, then spends the receipt and updates the schedule in the contribution transaction. Only one pending challenge per member and action is retained. Logout or recovery invalidates linked approvals.

These thresholds are provisional. An accepted passkey can be controlled by software or shared. It cannot establish authorship or physical presence. [Passkey implementation and recovery](PASSKEY-PRESENCE.md) describes what each party learns.

## Accessibility and failure handling

A cancelled or expired check leaves the action unspent. Retry before the deadline, choose **Use my passkey instead** to avoid Cloudflare, or use [Membership](http://localhost:3000/passkeys) for recovery. Participants can request time on new polls or extend a speaking round under the [access rules](PASSKEY-PRESENCE.md#extra-time-for-a-major-poll). A failure alone never changes voting weight or membership. An independent review process for verification disputes and an equivalent path for people unable to use a passkey remain prerequisites for public enrollment.

Challenge issuance and receipt persistence re-authenticate the active
membership, workshop membership, round or poll deadline, the frozen electorate
and unused entitlement. The server enforces checks for direct API requests.
External provider validation is outside workshop/database locks; the final
transaction revalidates the active action and nonce. No pass/fail behavior
changes reputation, voting weight, membership or the available turn allowance.
Fixed-window checkpoint request budgets are distinct from discussion and review:
120/min global, 12/min/account, 60/min/workshop plus shared ingress. These
experimental limits are not protection against distributed attacks.

## Optional Cloudflare Turnstile adapter

Leave the provider unset for local passkey checks. To experiment with
Turnstile, a developer must obtain a real site and secret key from Cloudflare,
configured for the local test hostname, place them in a private local environment
or untracked .env, and restart:

    HUMANLAND_CHECKPOINT_PROVIDER=TURNSTILE
    HUMANLAND_TURNSTILE_SITE_KEY=<real site key>
    HUMANLAND_TURNSTILE_SECRET_KEY=<real secret key>

Never commit secrets. Only scheduled follow-ups can use Turnstile. A real provider
outage or missing keys fails closed; the user cannot bypass the check by switching
to the local puzzle. The widget loads only after someone explicitly starts a
Turnstile check. Server verification goes to the official Siteverify endpoint
with bounded token length, a 3.5-second network timeout and exact success,
localhost hostname, action, challenge nonce (cdata) and timestamp validation.
The provider receives a random scoped nonce rather than the account identifier,
content or vote; Siteverify receives no remoteip field. Cloudflare can still
process browser/network signals and IP addresses when its script runs. No raw
challenge token or response is intentionally stored by HumanLand. The local
database contains membership/scope, provider, challenge nonce, expiry and
receipt freshness. The session records the last passkey-confirmed contribution time. The membership stores the remaining turn allowance. The operator can still
associate a receipt with a membership and its vote. A production retention and
deletion policy and accessible equivalent checks remain necessary.

Cloudflare's official dummy test responses do not include action/cdata and
use an example hostname. The adapter therefore rejects dummy keys rather than
weakening the binding for convenience. Automated tests use a mocked Siteverify
response and test mismatches and outages. **Real Cloudflare integration has
not been exercised with production keys or against live bot traffic.** No
external service is required in the default demo.

Sources (22 Dec 2026):
- [Cloudflare server-side verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Cloudflare official test keys and limitations](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
- [Cloudflare widget parameters](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/)
- [Cloudflare privacy addendum](https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/)
- [W3C accessibility of CAPTCHA discussion](https://www.w3.org/TR/turingtest/)

## Evaluation before a pilot

- Run `npm run test:isolated` and review [the V1 database cases](../tests/participation-assurance.test.ts). CI also runs a [mobile-width browser walkthrough](../scripts/test-assurance-browser.mjs) with a virtual authenticator on a separate database. A successful software assertion is evidence that automation remains possible.
- The original arithmetic puzzle and opt-in UI are retained for regression fixtures only. The server requires an explicit fixture flag and a dedicated local test database. No request parameter can select that mode.
- Have an independent reviewer repeat the first turn and poll with a platform authenticator, external security key, keyboard navigation and assistive technology. Rehearse cancellation, expired challenges, provider failure, shared devices and recovery. Use fictional data and obtain consent.
- Record aggregate attempts, completions, denials, recovery outcomes and elapsed times by method. Separate legitimate participants from controlled automation. Report the denominator and uncertainty for each cohort. Do not retain tokens, account handles or raw credential responses. Review exclusions and appeal outcomes before any hosted trial.

## Research track: privacy-preserving human attention windows

A candidate more distinctive than a CAPTCHA is to make scarce participation
capacity depend on a **fresh, scoped, independently issued human-attention
entitlement**. Study synchronized, independently witnessed sessions; issue
one credential per observed eligible participant, then allow holders to prove
membership and consume only one scope with a private commitment/nullifier
(e.g. the separate Midnight research). Require fresh presence for consequential
decisions and randomly selected participation, not for reading or every click.
This combines human admission, pacing, privacy and transparent scope rules
rather than identifying a person publicly. This is a candidate design, not a
novel cryptographic primitive, and has not been demonstrated. Without an
independent personhood issuer, bots can operate multiple credentials, pay
humans to solve checks, use remote assistance or share credentials. Timing
can unfairly exclude people; accessibility, delay, recovery, coercion, issuer
collusion and multi-device duplicates must be evaluated. Do not use face
matching or hidden behavior scores.

Next milestones: synthetic multi-account admission and challenge-flood trials;
measure check completion time, false denials, automated success, cost per useful
contribution and controls during provider failure; independently reviewed
accessibility and equivalent challenge routes; review external privacy and
signup-side traffic guard; consented independent-no-KYC witness pilot;
bind a reviewed credential to a private Midnight scope on a real testnet.
Do not claim proof of unique humanity or apply these gates to a real vote
until that process is independently evaluated. If a provider fails near a
decision deadline, real governance must pause/extend fairly, provide an
equivalent appeal path, and never silently treat a failed check as a vote
against the participant. AI-assisted writing is a separate policy question.
