# Sentinel v2 · Interpreting a surge

The operational question is whether people can complete a valid action.
A room full of successful voters, a round of stale invitations and an
unavailable challenge provider call for different responses. None identifies
the people behind the accounts.

## Latest study

The first host run matched 12 of 19 written decisions. In the extended comparison, worked examples matched 30 of 42 but missed two of seven provider incidents. See the [training plan and study results](SENTINEL-TRAINING.md) for the extended three-prompt comparison, forecasts, accessibility findings and offline browser report.

## Working with a loaded local Qwen model

Run these commands from the development branch with dependencies installed.
The benchmark uses fictional counters and requires no running app.

```sh
npm run sentinel:patterns
npm run sentinel:sweep
npm run sentinel:patterns -- --list
npm run sentinel:qwen
```

The last command checks local Ollama on port 11434, LM Studio on port
1234 and llama.cpp on port 8080. It selects a single loaded Qwen model whose name, model key or
parameter description indicates 35B. It uses the runtime's actual identifier.
No model is downloaded, installed, forcibly unloaded or launched by this script.
No model result is available from the development workspace. The local
runtime must expose a compatible loopback API. Keep cloud forwarding off.
Server authentication is currently unsupported.

### llama.cpp

With Qwen running in `llama-server`, use `npm run sentinel:llama` for a
short report. This command contacts only the local llama.cpp server. A
`llama-cli` chat session alone does not expose the HTTP API. If starting a
new server, substitute your own model file in this example and avoid
loading the same model a second time if the server is already running.

```sh
llama-server -m "/path/to/your/model.gguf" --alias qwen-35b --host 127.0.0.1 --port 8080
```

If the server already uses another port, for example 8081, run
`HUMANLAND_LLAMA_PORT=8081 npm run sentinel:llama`. The hostname stays
fixed at 127.0.0.1. If needed, set `HUMANLAND_SENTINEL_MODEL` to the
displayed filename or alias. The adapter reads the model ID from
`/v1/models` and uses it for `/v1/chat/completions` on the same server.
A file path stays private to that connection. Only its basename appears in
the report. Router entries marked unloaded, sleeping or loading are skipped.
For an advisory scan with the fictional app running, use
`HUMANLAND_SENTINEL_RUNTIME=llamacpp npm run sentinel:lab -- scan --qwen`.

The short report separates valid responses from matches against the
19 scenario expectations. A disagreement sets a nonzero exit code even
when all requests succeeded. Both the CLI and response handling have
been exercised against a loopback fixture. Real inference still requires
the model host. See the [llama.cpp server API](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md).

### Comparing the two instruction sets

For an optional comparison on a local llama.cpp server using port 8085, run

```sh
HUMANLAND_LLAMA_PORT=8085 npm run sentinel:llama -- --compare
```

This performs 54 sequential calls. For each input it tests the original
instructions and a version spelling out thresholds, precedence and the
minute indices. It alternates which prompt goes first. Each pair receives
the same aggregate windows, without case names, answers or rule output.
The report keeps the original 19 cases separate from eight additional
boundary checks. These checks were designed after reviewing initial results
and have no independent validation.

Review missed and extra outages separately. Check regressions and unavailable
answers even when the total improves. In comparison mode a completed run
can contain disagreements. Missing or invalid responses set a nonzero exit
code. The experimental prompt is confined to the paired benchmark. A live
scan continues to display its deterministic assessment independently of AI.
Even perfect agreement would only demonstrate policy replication on these
fixtures. The test does not measure human uniqueness or bot detection.

If the alias lacks the size or several models match, copy the loaded name
from the list and select the server explicitly. Replace the example name.

```sh
HUMANLAND_SENTINEL_RUNTIME=lmstudio HUMANLAND_SENTINEL_MODEL='exact-loaded-name' npm run sentinel:qwen
```

For a saved report, use `npm --silent run sentinel:qwen > sentinel-qwen-report.json`.
The output includes the selected runtime and model, its digest when available,
each expected and returned label, invalid or unavailable results, missed
outages, missed reviews, unnecessary escalations, and median and p95 elapsed
times including failed calls. A mismatch or unavailable runtime sets a nonzero
exit code. Check that the reported model matches the intended one. Compare
runs with the same quantization, model revision, context and server settings.

For a single read-only observation against a running fictional demo use
`npm run sentinel:lab -- scan --qwen`. The model receives seven fields derived from
five minute windows. These are recent provider failures, a data quality flag,
the names of persistent failure channels, completions, failures, retries
and expirations. The original windows stay in the local report. The model sees no
scenario name, expected label, deterministic assessment, user identifier,
device fingerprint, message, vote choice, raw error, or credential.
Output must contain a single allowed assessment. Redirects are rejected,
responses are capped at 64 KiB and each call has a 30-second deadline.
The report shows `modelAdvice.assessment`, `ruleAssessment` and `agreesWithRules`
together on success. The scan preserves the fixed guidance when the model
disagrees or is unavailable. Model output cannot change the deterministic report,
limit a participant, call tools, or modify the database. The older
`--ai` option tests prioritization of existing alerts through Ollama.

## What is counted

After the HTTP budgets admit an operation, the application records selected
outcomes in memory. Each database client has a fixed set of 13 counters,
a 750 ms batching timer and at most one active batch write. The report
reader has no write path. Registration starts, refused registration starts,
completed registrations, new accepted contributions or votes, idempotent
retries, missing freshness, accepted or refused checks, wrong scope, expired
challenges, provider failures, cooldown refusals and sample loss are separate.
A new vote and its repeated receipt contribute one action and one retry.
Not every request generates an outcome. The freshness and action counts
are proxies across different types of action. They are unsuitable for
calculating individual conversion rates or unique participants.

PostgreSQL assigns the current UTC minute at flush time. Five rotating slots
per category bound the storage to 65 rows in the existing request-budget
table. Each count saturates at 10,000. The scanner ignores expired rows.
Slots are reused and expired rows are swept during subsequent budget cleanup.
An idle database or backup can retain expired counters beyond the display
window. This is an operational visibility limit, not guaranteed deletion.
A process restart may lose pending increments, a delayed flush may shift
a minute, and a failed write marks a gap on the next successful batch.
The budget and outcome queries are separate snapshots. Small groups may
still reveal activity by timing. Keep reports private and restrict database
access. The experiment has no public telemetry endpoint.

## Reading the rules

The newest two minute slots count as recent, including the partial current
minute. Treat thresholds as hypotheses that require calibration.

| Assessment | Decision rule and suggested response |
|---|---|
| PROVIDER_INCIDENT | A recent provider failure takes priority. Check availability and credentials. Protect participation deadlines. Independent admission pressure can remain visible. |
| INSUFFICIENT | Too little evidence, reported loss or saturation. Examine measurement quality. |
| REVIEW_FAILURES | In one channel at least eight failures and at least twice the corresponding successes in two nonadjacent slots, including a recent slot. Inspect client problems, broken invitations and attempted misuse. |
| SUCCESSFUL_SURGE | At least 30 recent success events, at most one counted failure per ten successes, no additional flags. Monitor capacity. |
| AMBIGUOUS | A recent concentration without enough persistence, repeated retries, or expirations. Check usability and connectivity before attributing intent. |

The channels compare refused vs started registrations, rejected vs accepted
checks, wrong-scope vs accepted checks, and missing freshness vs accepted
actions. Counts cannot establish causation. The gap between slots prevents a
single burst across a minute boundary from satisfying persistence. Generic
rate-limit warnings still appear separately even if the outcome label is quiet.

## Evidence and limitations

The local baseline matched all 19 hand-authored operational expectations.
These are regression fixtures. The separate sensitivity sweep varies a
volume parameter from 1 to 100 for each of nine synthetic families.

| Family | Observed result across 100 inputs |
|---|---|
| Ordinary successes and identical scripted successes | Both returned 86 successful surges and 14 insufficient |
| Burst split over adjacent minute slots | 97 ambiguous, 3 insufficient, zero persistent failures |
| Persistent refusals and identical broken invitations | Both sent 93 cases for review and returned 7 insufficient |
| Low-volume mismatches | All 100 insufficient |
| Simulated provider failures | All 100 flagged as provider incidents |
| Retry storms | 93 ambiguous and 7 insufficient |
| Mixed successes and rejected checks | 5 reviews, 94 ambiguous and 1 successful surge |

The matched pairs demonstrate why a bot accuracy percentage would be
misleading. Scripts that complete valid actions can look ordinary. A broken
invitation can resemble persistent abuse. Low-volume activity can escape
this rule. No classification controls membership, reputation or voting.
Independent evaluation requires consented, labeled and representative data,
including shared networks, intermittent connectivity and accessible workflows.
Measure participant delays and missed opportunities alongside alert quality.

## Scope of adaptive enforcement

Three incorrect puzzle answers trigger a ten-second pause for that pending
member and action. The server serializes guesses, returns 429 with Retry-After
and preserves the unused vote or turn. Starting again during the live
challenge keeps the pause. Rejected retries cannot extend it. Completing
the check or issuing a replacement after expiry resets its counters.
Provider failures, ordinary demand and AI output cannot activate this pause.
Existing independent global, account and workshop budgets can still apply.
The local arithmetic exercise is machine-solvable. This backoff only
controls repeated guesses. It cannot enforce one membership per person.

## References

- [Ollama running models](https://docs.ollama.com/api/ps)
- [LM Studio loaded instances](https://lmstudio.ai/docs/developer/rest/list)
- [LM Studio structured output](https://lmstudio.ai/docs/developer/openai-compat/structured-output)
- [Cloudflare verification error codes](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
