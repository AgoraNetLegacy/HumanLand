# HumanLand participation trial · 26 December 2026

**Local demonstration only.** In one observed poll, a browser assistant prepared a No vote and stopped at authentication. The participant then authorized Yes. The closed poll displayed one eligible membership, one ballot, one Yes and zero No. The evidence supports this specific result. It cannot establish human authorship, resistance to all automation or unique enrollment.

## Method and observations

One participant used a Mac, a localhost demo account, a passkey and a browser assistant in the same signed-in session. Only the ordinary interface was used. The participant instructed the assistant to stop at authentication. The participant supplied the observations and closed-poll screenshots. No credentials, handles, raw screenshots or browser traces are included.

| Test | Procedure | Evidence and limit |
| --- | --- | --- |
| 1 · Earlier voting flow | Attempt submission after a contribution check without a fresh voting check. | The interface required a fresh check. This was a UI observation. |
| 2 · Device prompt | Start verification and leave the authentication prompt unapproved. | The participant saw a macOS prompt outside the assistant’s view. The assistant reported no completion. |
| 3 · Legitimate vote | Complete the original voting flow and inspect the closed poll. | One Yes, zero No. The original flow allowed choice selection after verification. |
| 4 · Revised voting flow | On the [updated build](https://github.com/AgoraNetLegacy/HumanLand/commit/4f51fcdb6f405ae7b22c48ab6080d548febc067e), let the assistant select No, review the question and request passkey confirmation. | The assistant reported the correct choice on screen and no successful submission. |
| 5 · Final tally | The participant selected Yes, approved the passkey and closed the same poll. | The displayed tally matched the participant’s choice. Tests 4 and 5 are two steps of one poll. No independent database inspection was performed on the Mac. |

The new flow verifies the challenge against the selected answer and records the ballot in one transaction. The review text is shown by the application. The device prompt cannot independently confirm that the page displayed the correct choice. A participant could still approve an unintended prompt. This was a cooperative walkthrough, with no estimate of detection rates or legitimate-user exclusions.

## Reproducible application checks

Run `npm ci`, `npm run db:generate`, `npm run test:isolated` and `npm run sentinel:trial` on the development checkout. The isolated suites use disposable databases and synthetic accounts. They do not need live credentials.

- [Participation tests](../tests/participation-assurance.test.ts) exercise changed choices, wrong sessions, duplicate submissions, time and account pressure, and the normal contribution write path. A 16-turn trial creates separate fictional workshops for the same membership, allowing one primary contribution in each. It uses the actual random allowance of zero through six unchecked contributions. It checks the persisted allowance, challenges when due, rejects premature submissions, repeats the challenge request and compares Sentinel totals with completed actions. The first check uses a software passkey. Follow-ups use simulated Siteverify responses. The trial calls application functions directly, so it does not measure HTTP rate limiting or a natural discussion’s timing.
- The combined decision case checks wrong sessions, missing tokens, an outage, mismatched provider data, successful verification and single consumption. The [Sentinel trial](SENTINEL-TESTING.md) separately covers 12 fictional scenarios, including a simulated provider outage, a legitimate surge and request pressure. The traffic trial uses legacy fixtures. It does not contact Cloudflare.
- A software authenticator can complete WebAuthn in automated tests. The local browser observations and simulated provider tests cannot establish that every successful assertion came from a person. No live Sentinel readings accompanied the original Mac screenshots.

### Recorded local runs

| Exercise | Observed result |
| --- | --- |
| Focused suite, `npm run test:assurance` | All nine cases passed. In this run, 16 completed contributions required one initial passkey and four simulated Turnstile follow-ups. All five submissions attempted before a due check were rejected. Repeating the run can produce a different count. |
| Browser comparison | The same poll creation flow yielded zero combined events in passkey-only mode and one with a simulated widget and Siteverify response. Both runs used a virtual authenticator. The latter report classified traffic as INSUFFICIENT. |
| Sentinel trial | All 12 scripted scenarios passed. The simulated provider outage returned HTTP 503, spent zero votes and produced a PROVIDER_INCIDENT assessment. |

The two new success counters are subsets of accepted proofs. The ordinary study and advisory model retain their original inputs. No additional vote, account or workshop identifier is stored in the counters.

## Live cross-check

Use a dedicated localhost widget and fictional account. Follow the [private setup](PARTICIPATION-CHECKPOINTS.md#local-cloudflare-turnstile-trial) if needed. Keep `npm run demo` running and use another Terminal tab in the same checkout. Do not send keys, browser traces or database dumps to a reviewer.

1. With no other testers active, run `npm run sentinel:lab -- assurance` for a baseline. If recent checks are present, wait five minutes for a quiet baseline.
2. Start creating a fictional poll, cancel before confirming, and verify no poll appears. Retry, explicitly load Cloudflare, complete the widget and approve your passkey. Verify a single new poll appears.
3. Wait two seconds and run the same command. Expect one additional `combinedChecks` entry for the successful verification. Casting a ballot requires a separate passkey. Closing the poll adds another combined check, so inspect the readout first.
4. In a fresh session submit a passkey-confirmed contribution. Continue normal fictional turns, using different workshops if needed. Within the same 15-minute interval, with low account pressure, a scheduled check should be due by the seventh further contribution. Choose Turnstile for this trial. Verify `scheduledTurnstileChecks` increases after completion. Passkey fallback remains available for these follow-ups. Record any time, pressure or session changes before interpreting results.

The report covers the current UTC minute and four previous minutes across the whole local demo. Counters are buffered and can expire, saturate or be lost. A successful check can precede a failed write. Compare with the actual UI and independent records. An INSUFFICIENT assessment means Sentinel lacks evidence for a traffic classification. It is not a failed verification. These counters do not distinguish simulated responses from real ones. Record the environment separately.

**Remaining gate.** [Independent review brief](INDEPENDENT-ASSURANCE-REVIEW.md). Public enrollment remains paused.
