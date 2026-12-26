# Sentinel · Shared demand and operator practice

**Question.** Can a read-only scanner give a useful early warning when many individually quiet accounts put pressure on a shared service? A popular public meeting can look exactly like coordinated activity. The outcome measured here is a later refusal by a shared request limit. It tells us nothing definitive about who sent the requests.

## How the monitor works

With the fictional demo running, use `npm run sentinel:lab -- watch`. Each 30-second sample shows the following lists of scopes in `pressure`.

| Field | Observation |
| --- | --- |
| `wide` | A global budget is at least 80% used, at least 20 account budgets are active in that scope, and no account budget is at 80%. |
| `repeated` | The wide condition holds and at least 20 active account buckets in the scope each record four or more requests. |
| `sustainedWide` | Wide demand was present at every sample spanning at least 60 seconds. |
| `sustainedRepeat` | Repeated demand was present at every sample spanning at least 60 seconds. |

The scanner tracks admission, workshop, review and checkpoint independently. It retains only a start time for each condition and scope plus the last poll time in process memory. Missing the condition clears its history. A gap over 45 seconds or a clock reversal resets all history. A single `scan` cannot show sustained activity. A restart clears all timing information.

The existing budget query returns an extra yes/no value per account scope. The scanner never receives the account keys. No new event table, participant record, fingerprint, IP address, KYC check, message content or request-path write is needed. No new field enters the existing model adapters. Operators can still infer changes in small groups from repeated snapshots. Keep this local lab output private and avoid retaining terminal logs.

A budget starts with its first request, so real expirations differ. A continuous sequence of samples may reflect different groups of accounts in each minute. The monitor cannot link those groups or establish uninterrupted demand between samples. A confirmed refusal means at least one recorded request exceeded a limit. Counters cannot tell us how many different people were affected.

## Measuring the tradeoff

Run `npm run sentinel:pressure` without a database or model. The [generator](../sentinel-trial/pressure.mjs) uses 10 fixed patterns with 24 volume variations each. It models a shared workshop service budget of 300 across workshops and aligned account budgets. No HTTP requests, users or votes are generated. It omits individual workshop limits, staggered expirations and actual participant outcomes.

At seconds 0 and 30 the scanner sees the first minute's activity. At second 60 the old counters expire and the next minute's activity arrives. A new wave at second 90 is withheld from all four advance signals. Each method gets credit for any earlier warning in that episode. A false warning means the later wave stayed within the allowance. It can still be useful for capacity planning.

| Signal | Advance warnings before refusal | Missed refusals | Warnings without later refusal |
| --- | ---: | ---: | ---: |
| Broad demand | 96 | 24 | 120 |
| Broad repeat requests | 72 | 48 | 72 |
| Sustained broad demand | 72 | 48 | 72 |
| Sustained repeat requests | 48 | 72 | 48 |

There were 120 episodes with refusals and 120 without. This deliberately difficult set includes busy controls and no estimate of normal traffic prevalence. The broad signal warned on every control. Requiring sustained repeats lost 48 true warnings while removing 72 false warnings. On this particular set only half of the sustained repeat warnings preceded a refusal. The separate counter exposed all 120 simulated refusals after they occurred and gave zero false confirmations. That check exercises arithmetic and presentation in the simulation. Real polling can miss a refusal between samples.

**Decision.** Show sustained repeats as context for checking capacity and retry instructions. Retain existing broad findings, confirmed refusals and outage warnings. Prioritize provider failures, then confirmed access loss. No changes to rate limits, votes, permissions or account status. Identical observation histories lead to opposite outcomes in some pairs. A forecast cannot resolve those cases from the available information.

## Timed operator exercise

For the comparison, run the following with a locally loaded Qwen model and cloud forwarding disabled.

```sh
HUMANLAND_LLAMA_PORT=8085 npm run sentinel:pressure -- --qwen
```

Open the printed local HTML file. Use the same device for the whole exercise. Read the first-check order before starting. For each incident choose one check and report whether the request budget refused traffic. A high failure count by itself does not confirm a budget refusal.

- The exercise uses eight pairs of fictional cases. One randomly chosen variant per pair gets a suggestion. The order is shuffled. Both conditions show the fixed operator guide.
- Only fictional numeric counts, a list of predefined channels and status flags go to the local llama.cpp adapter. No expected answer, case identity, user response or timing goes to the model. The only permitted response is one of six fixed check codes. The browser displays local wording.
- Invalid responses leave the guide visible. After three consecutive failures the generator skips remaining calls. The results keep unavailable suggestions in the assigned group. Unavailable models produce guide-only practice and an unsuccessful command status for a requested comparison.
- The results show correct first checks, median decision time, missed refusals, false refusal reports and unnecessary investigations of monitoring cases. Time includes pauses and excludes precomputed model calls. The answers are in page memory only. Record the results before reloading or closing the page.
- Treat one run as a usability pilot. The small sample, visible suggestions, learning and repeated scenarios limit inference. Browser automation verifies scoring and layout. It cannot establish that a human benefits from Qwen.

**Next evidence needed.** Compare errors before considering speed. A suggestion that saves time while hiding access problems is a poor trade. A separate recovery exercise with verified restored access would be needed to claim a service improvement. Nothing here verifies a unique human or identifies an automated account.
