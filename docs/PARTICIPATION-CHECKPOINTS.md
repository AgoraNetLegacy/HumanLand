# HumanLand: layered participation checks (local experiment)

22 December 2026. This is a development experiment, not a proof-of-humanity
credential, a human-authorship detector, a production vote system or a Sybil-proof
network. No KYC, identity documents, biometric database, microphone or camera
are required. Read [admission research](ADMISSION-RESEARCH.md) for the separate
unique-person problem.

## Try it

1. Run the local demo, create a fictional passkey and activate a fictional
   membership. Open My workshops. Create a **new** fictional workshop and select
   "Experiment with random participation checks". Existing workshops stay
   unchanged. Each member-round has a roughly 25% chance of being selected.
2. In a selected round, start the check, answer the local arithmetic puzzle and
   submit the contribution within five minutes. Refreshing the page does not
   change selection. The puzzle is deliberately easy (including for a bot):
   its purpose is to exercise the workflow, not challenge AI. An unselected
   member can submit normally. Passing a round is always permitted without a
   check; it forfeits the turn rather than adding substantive content.
3. For **any** account-backed workshop, create a demo poll and mark it as a major
   decision. Every eligible voter must complete a fresh check for that poll.
   Get it before casting the vote; failed/expired checks do not spend votes.
   Ordinary demo polls behave as before. The facilitator's classification is
   only a fixture; binding real governance decisions must have mandatory
   classification rules rather than facilitator discretion.

## Optional passkey confirmation

The [fresh passkey experiment](PASSKEY-PRESENCE.md) adds an opt-in method for major votes and selected turns. Existing workshop checks retain their original provider. The session-bound passkey approval lasts only until the earlier of the original challenge deadline or session expiry. The five minutes after verification described below apply to puzzle and Turnstile checks.

## Scoped participation freshness

A persisted, randomly generated secret per enabled workshop and a keyed digest
of the member and round pick one in four member-rounds (a fixed pseudorandom
assignment, not re-randomization on requests). Neither the seed nor other
participants' check status is exposed in the UI. Polls marked major require
every voter, independent of random sampling. Scope includes workshop,
membership, action kind and round/poll ID. Each issued challenge has a random
nonce and five-minute expiration. Accepted checks grant a five-minute window
within that scope; the existing one-turn or one-vote database constraint still
applies. A fresh scope needs its own check. Idempotent action replay after
expiry returns the original action, never an additional turn or vote.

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

Leave the provider unset for the fully local puzzle. To experiment with
Turnstile, a developer must obtain a real site and secret key from Cloudflare,
configured for the local test hostname, place them in a private local environment
or untracked .env, and restart:

    HUMANLAND_CHECKPOINT_PROVIDER=TURNSTILE
    HUMANLAND_TURNSTILE_SITE_KEY=<real site key>
    HUMANLAND_TURNSTILE_SECRET_KEY=<real secret key>

Never commit secrets. Provider policy is frozen on new enabled workshops and
new major polls (which inherit an enabled workshop's provider). A real provider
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
receipt freshness; puzzle operands are fictional. The operator can still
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
