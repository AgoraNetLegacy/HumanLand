# Human Participation Assurance V1

26 December 2026 · Local demonstration with fictional accounts

HumanLand asks for fresh evidence of account control during participation. The policy covers contributions, votes and selected decisions in account-backed workshops and projects. Reading, the guided fictional demo, passing a turn, editing a contribution, reporting abuse, filing an appeal and withdrawing from collaboration remain outside this check. No KYC or one-person-one-account requirement applies.

## Try the default flow

1. Run `npm ci` and `npm run demo` from the development checkout. Leave the existing `.data` in place. The migration starts each session without assurance and invalidates old unbound Turnstile challenges. It preserves contributions, votes and memberships.
2. Sign in with your demo passkey, activate a fictional membership if needed and open **My workshops**. Choose a workshop with an open turn. Follow **Write now**, enter a draft and select **Submit contribution**.
3. When prompted, choose **Back to draft** to keep editing or **Confirm and submit with passkey** to verify and submit. A scheduled Cloudflare check offers **Load Cloudflare check**, then **Verify and submit**, or a passkey alternative. If no check is due, submitting records the contribution immediately. Look for **Fictional contribution recorded**.
4. Confirm poll creation with your passkey, select an option and click **Review vote**. Read the choice before selecting **Confirm and cast with passkey**. Approving casts that exact vote immediately. No workshop setting exempts an ordinary poll.

If your session ends, keep the tab open and use **Sign in again** in the workshop. Review your draft and submit when ready. Signing in alone sends no contribution. Memory-only drafts disappear on reload or navigation. A contribution check authorizes a turn and the interface then submits the text in a separate request. The check does not sign the exact wording or prove authorship.

## Server rules

| Trigger | Required action |
| --- | --- |
| First contribution in a session or 15 minutes since the last passkey-confirmed contribution | Confirm the registered passkey with user verification. |
| Scheduled follow-up | Confirm a passkey or use Turnstile if configured. The initial check and votes always use a passkey. |
| Account at 75% of its current workshop or checkpoint request budget | Require a passkey for the new turn while pressure persists. Sentinel and this rule use the same deterministic budget counters. No model or aggregate traffic spike can suspend a participant. |
| Every workshop vote | A fresh passkey assertion bound to the session, member, workshop, poll, question, options, choice and request ID. A vote cannot refresh the contribution schedule. |

After a checked contribution commits, the server draws a uniform allowance from zero to six further unchecked contributions. This averages one check per four turns before time and pressure rules. The allowance belongs to the membership across workshops. Refreshing, switching workshops, passing, failing, rolling back or retrying the same action cannot draw another allowance. A new login always needs a first check. The server locks the session, account and membership, then spends the receipt and updates the schedule in the contribution transaction. Only one pending challenge per member and action is retained. Logout or recovery invalidates linked approvals.

These thresholds are provisional. An accepted passkey can be controlled by software or shared. It cannot establish authorship or physical presence. [Passkey implementation and recovery](PASSKEY-PRESENCE.md) describes what each party learns.

## Accessibility and failure handling

A cancelled or expired check leaves the action unspent. Retry before the deadline, for scheduled follow-ups choose **Use my passkey instead** to avoid Cloudflare, or use [Membership](http://localhost:3000/passkeys) for recovery. Participants can request time on new polls or extend a speaking round under the [access rules](PASSKEY-PRESENCE.md#extra-time-for-a-major-poll). A failure alone never changes voting weight or membership. An independent review process for verification disputes and an equivalent path for people unable to use a passkey remain prerequisites for public enrollment.

Challenge issuance and receipt persistence re-authenticate the active
membership, workshop membership, round or poll deadline, the frozen electorate
and unused entitlement. The server enforces checks for direct API requests.
External provider validation is outside workshop/database locks; the final
transaction revalidates the active action and nonce. No pass/fail behavior
changes reputation, voting weight, membership or the available turn allowance.
Fixed-window checkpoint request budgets are distinct from discussion and review:
120/min global, 12/min/account, 60/min/workshop plus shared ingress. These
experimental limits are not protection against distributed attacks.

## Decision confirmation

The server requires a fresh passkey for each of these actions. When Turnstile is configured, it requires **both** checks. This differs from scheduled contribution follow-ups, where participants can choose a local passkey.

- Open, extend or close a poll, approve a phase review or reopen a phase.
- End the demo objection period early or record a response that preserves or answers an objection. Each requires separate confirmation. Filing an objection remains available without this extra step.
- Give or decline publication consent, publish a finding, decide a moderation report or rule on an appeal.
- Approve, decline, discard or publish project and institutional response drafts, reopen a phase from a response or dispute a forecast.

The server binds the receipt to the session, membership, workshop, provider configuration, area and exact submitted JSON. Starting a new decision replaces that session’s previous prompt. Confirmation authorizes one matching write for at most five minutes. The write still checks permissions and consumes the receipt in its transaction. A scope mismatch, failed check or provider outage leaves the decision unchanged. Cancelling the prompt preserves form input. A successful confirmation submits the decision immediately.

## Local Cloudflare Turnstile trial

Create a dedicated Managed widget allowing only localhost. Keep production credentials separate. On a Mac, stop the demo, run `npm run turnstile:setup` in the checkout, enter the two keys privately and restart with `npm run demo`. Setup creates an owner-only, Git-ignored `.env.development.local` and refuses to overwrite existing files. If it already exists, edit it privately using the names below. Leave the provider unset for local passkeys alone.

    HUMANLAND_CHECKPOINT_PROVIDER=TURNSTILE
    HUMANLAND_TURNSTILE_SITE_KEY=<real site key>
    HUMANLAND_TURNSTILE_SECRET_KEY=<real secret key>

For a repeatable live check, use localhost:3000, sign in with a demo passkey and activate a fictional membership. Create an account workshop and open a demo poll. Cancel the first prompt and check that no poll exists. Retry, choose **Load Cloudflare check**, complete the widget, then **Confirm decision with passkey**. Verify that one poll appears and casting a vote still needs a separate passkey. If the Cloudflare button is absent, stop and check the provider settings. Do not count a passkey-only run as a live test.

For independent review, have a second tester use their own demo account and device. Record only the browser, action and outcome. Try cancellation, expiry, provider unavailability and retry. Check that rejected attempts leave the record unchanged. Do not collect tokens, credentials, browser traces or personal data.

Never commit secrets. Server verification goes to the official Siteverify endpoint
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
