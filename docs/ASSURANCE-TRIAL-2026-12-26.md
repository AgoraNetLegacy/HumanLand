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

## Test 6 · Local operator observation

The operator reported using a localhost Turnstile widget and a passkey to open a fictional poll. The two supplied Sentinel readouts showed the following aggregate counts.

| Signal | Before | After |
| --- | ---: | ---: |
| Combined successful verifications | 0 | 1 |
| Scheduled Turnstile follow-ups | 0 | 0 |
| Rejected proofs | 0 | 0 |
| Provider unavailable | 0 | 0 |
| Incomplete flag | false | false |
| Traffic assessment | INSUFFICIENT | INSUFFICIENT |

The change is consistent with one successful combined verification. The readout cannot attribute it to an individual or prove that a write committed. There was no independent provider log review. The result says nothing about the rate at which Turnstile detects automation. Poll creation does not exercise the random contribution schedule.

## Test 7 · Ordinary discussion follow-ups

**Automated browser result.** Two isolated runs used the normal random schedule and a virtual passkey, one with the default passkey follow-up and one with a simulated Turnstile widget and simulated Siteverify. In both runs the first follow-up happened on the seventh subsequent contribution, the eighth turn overall. Each run used four workshops. The server rejected the unchecked attempt, the draft and prompt survived reload, and the verified submission succeeded. The simulated provider run also created a poll. Sentinel counted one scheduled Turnstile check and one combined verification. Neither run estimates a distribution or measures live provider effectiveness.

**Guided workshop retest.** A 390-pixel browser session with a virtual passkey lost its session cookie while the editor held a memory-only draft. Signing in on the same page preserved the text without submitting it. Cancelling the contribution prompt also preserved the text. The passkey-only run reached a scheduled check on follow-up three. A simulated Cloudflare run initially read an empty field after reload on follow-up six. The revised test checks tab storage before reload and waits for the editor to be enabled before reading it. On a fresh run, also on follow-up six, both assertions passed. Sentinel counted one scheduled and one combined check, with insufficient traffic for classification. This does not establish the cause of the earlier empty field or guarantee recovery after every reload. Memory-only drafts were never reloaded.

**Live operator result pending.** Use the procedure below with a fictional single-member workshop. The membership allowance carries across workshops. A poll, draft edit, page refresh or passed turn does not use it.

1. Start a fresh signed-in session with Turnstile configured. Take a Sentinel baseline. Submit a fictional initial contribution after the first passkey check. Start the 15-minute observation period when the submission succeeds.
2. Select **Open responses**, select the initial contribution under **Respond to** and enter a fictional reply. Select **Submit contribution**. A check appears only when due. For another pair of turns, create another fictional workshop using the same account and session. Stop at the first scheduled Cloudflare check. At most four workshops are needed, including the first, if there are no intervening time or pressure checks.
3. On the due turn select **Back to draft**. Confirm the text remains and no submission was acknowledged. On a private test device with tab storage enabled, reload and verify the draft remains. Do not reload a memory-only draft.
4. Select **Submit contribution** again. Expect another prompt. Choose **Load Cloudflare check**, complete the widget and select **Verify and submit**. Compare the immediate Sentinel readout with baseline. Record the subsequent turn number, draft retention, accepted contribution and counter change. Exclude names and text.
5. If an inactivity or request-pressure passkey check intervenes, record that separately and restart the count from the next passkey-confirmed contribution. If no follow-up appears by the seventh subsequent turn under normal conditions, stop and investigate.

One run confirms the observed sequence only. The [browser regression](../scripts/test-assurance-browser.mjs) uses a virtual authenticator in an isolated database. Its default CI run tests the passkey path without a live provider.

## Reproducible application checks

Run `npm ci`, `npm run db:generate`, `npm run test:isolated` and `npm run sentinel:trial` on the development checkout. The isolated suites use disposable databases and synthetic accounts. They do not need live credentials.

- [Participation tests](../tests/participation-assurance.test.ts) exercise changed choices, wrong sessions, duplicate submissions, time and account pressure, and the normal contribution write path. A 16-turn trial creates separate fictional workshops for the same membership, allowing one primary contribution in each. It uses the actual random allowance of zero through six unchecked contributions. It checks the persisted allowance, challenges when due, rejects premature submissions, repeats the challenge request and compares Sentinel totals with completed actions. The first check uses a software passkey. Follow-ups use simulated Siteverify responses. The trial calls application functions directly, so it does not measure HTTP rate limiting or a natural discussion’s timing.
- The combined decision case checks wrong sessions, missing tokens, an outage, mismatched provider data, successful verification and single consumption. The [Sentinel trial](SENTINEL-TESTING.md) separately covers 12 fictional scenarios, including a simulated provider outage, a legitimate surge and request pressure. The traffic trial uses legacy fixtures. It does not contact Cloudflare.
- A software authenticator can complete WebAuthn in automated tests. The local browser observations and simulated provider tests cannot establish that every successful assertion came from a person. The Test 6 readings were supplied separately from the original voting screenshots.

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
