# Sentinel testing lab and local-model selection

**22 December 2026 — local fictional evidence.** No real accounts, KYC,
biometrics, public traffic, Cloudflare request or live model required by CI.
This extension tests real application logic in fresh PostgreSQL, and
separately evaluates the read-only model's advisory contract. It cannot
establish unique personhood.

The [v2 outcome study](SENTINEL-PATTERNS.md) adds short-window observations,
an optional local Qwen test and a 900-input sensitivity sweep. The original
priority benchmark remains available independently.

## Reproduce the trial

From the development branch, with dependencies installed and the Prisma
client generated:

```sh
npm run db:generate
npm --silent run sentinel:trial > sentinel-trial-report.json
npm --silent run sentinel:benchmark > sentinel-baseline-report.json
```

The trial launcher creates a temporary embedded PostgreSQL instance bound to
loopback on an ephemeral port, with a unique random password. It copies only
the Prisma schema and migrations into the temporary directory, uses an
explicit test database URL, runs fixed scenarios, and stops/removes the
instance after normal completion or a test failure. There is no configurable
target or external database. The normal demo database is not used. The
fixture bypasses WebAuthn **only** when creating explicitly fictional
post-authentication accounts. All numbers below represent function calls or
budget admissions, not accepted HTTP requests, completed messages, bot
identifications or network throughput.

| Scenario | Expected and observed outcome |
|---|---|
| 1,000 uninvited registration starts against four sealed slots | 300 invitation refusals (403); 700 budget refusals (429); zero accounts/challenges created |
| Quiet ordinary traffic | 2 budget checks admitted; no Sentinel finding |
| One noisy checkpoint account | 12 of 18 admitted to the budget; 6 refused; independent review budget still available |
| 40 simulated authenticated accounts acting individually below their limits | 300 of 320 admission-budget checks admitted, 20 refused; global exhaustion and wide-activity findings |
| Legitimate flash crowd | Exactly the same aggregate as distributed activity; no independent traffic run and no intent attribution |
| Legitimate workshop surge (30 simulated participants) | 120 of 150 budget checks admitted, 30 refused; workshop exhaustion |
| Fixed-window recovery | Ordinary activity admitted after synthetic expiry; pressure findings clear |
| Major poll bypass and replay | 4 unverified, expired or foreign-check attempts denied; 2 concurrent identical valid vote requests yield 1 recorded vote and 1 idempotent replay |
| Simulated Turnstile outage | 1 mocked provider request fails; verification returns 503; subsequent vote denied; zero votes spent |
| Shared ingress counter saturation | 900 of 925 direct ingress-budget checks admitted, 25 refused |
| Repeated puzzle attempts | Three incorrect answers activate a scoped pause. Retries leave the deadline unchanged and another participant can verify. |
| Successful ordinary voting surge | All 30 fictional participants cast one vote. Sentinel reports successful activity. |

On the first successful v1 run the scenarios took approximately 3.8 s
(excluding database initialization/migrations). This is not a performance
promise or network load test; no live site is targeted. The 60-second
fixed windows must not expire during a flood scenario for the exact
counts to apply. Assertions fail rather than silently accepting different
counts.

**Important negative results:** 30 legitimate workshop-budget requests
were refused too. A shared allowance can be exhausted, affecting innocent
participants. The model cannot distinguish the same pattern with different
underlying intent, or infer a bot from an authenticated account. Direct major
vote and mocked provider failures do not inherently create rate-limit
findings; Sentinel v2 separately records missing freshness and provider health through the outcome adapter. The puzzle is
solvable by code, as deliberately demonstrated. No test proves DDoS
protection, bot detection accuracy, one-person-one-account or human
verification.

## Model comparison on the same policy

The benchmark contains 13 fixed aggregate cases, ten with findings and three
without. It includes observed trial patterns, near-limit boundary cases,
multiple simultaneous findings and equal inputs representing ambiguous
intent. The deterministic rule baseline requires operator review for
high/elevated findings, and allows monitor for observe-only or quiet
findings. Highest severity precedes lower severity; ties are allowed.

The benchmark checks independently specified expected dispositions,
severity ordering and output/identifier safety. It counts unavailable,
invalid and inaccurate output as failure. Quiet cases short-circuit and
are excluded from model scores. All candidates see the same sanitized
report inputs; scenario names and intent labels are not sent.

The deterministic baseline passed 13/13; the benchmark's mocked-response
regression tests passed. This does **not** demonstrate that any language
model passed. Current local models can only advise on already-generated
findings; they cannot add a meaningful independent detector through
reordering alone. Cold-call p50/p95 latency includes load time; the adapter
unloads after each case, requests 4,096 context tokens, no thinking output,
512 generated tokens and temperature zero. It refuses redirects, limits
response size and uses a 30-second deadline.

### Candidate shortlist for a 64 GB unified-memory Mac

| Candidate | Purpose |
|---|---|
| `qwen3.5:9b` | First test: modest model, approximately 6.6–7.6 GB listed weight download |
| `qwen3.5:27b` | Larger model, approximately 17–20 GB listed weight download; see if it measurably improves structured reasoning |
| `granite4:tiny-h` | Independent IBM model family, small hybrid architecture; compare instruction following and response latency |

Model download sizes are not total peak RAM. Actual memory, inference speed,
quantization, context, runtime version and model digest must be recorded
on the test hardware. These are candidate open-weight models, not a claim
that their training data are open or that any is best for security.
The Qwen 27B and IBM Granite model cards list Apache 2.0 terms; verify the
exact downloaded artifacts and licenses before redistribution. No model
weights are bundled with HumanLand.

With Ollama already installed, run its server with network/cloud features
disabled (see [local-only configuration](https://docs.ollama.com/faq)).
Pull chosen models independently, then run them one at a time. Example:

```sh
# One-time model downloads, explicit operator choice:
ollama pull qwen3.5:9b
ollama pull qwen3.5:27b
ollama pull granite4:tiny-h

# Compare locally; no model will be installed by HumanLand:
npm --silent run sentinel:benchmark -- --models qwen3.5:9b qwen3.5:27b granite4:tiny-h > sentinel-model-report.json
```

If a model is unavailable or violates policy, the benchmark exits nonzero
but emits its scorecard. The deterministic report remains available.
An acceptable candidate must first satisfy all ten model-call cases
(policy-valid, correct disposition, correct ordering) and meet an
operator-defined hardware/latency budget. A 10/10 result on this small
suite is only a gate, not deployment approval. A result equal to the rule
baseline is not a justification for adding a model to an enforcement path.
Do not infer a model's ability to detect unknown attacks from this benchmark.

## Follow-up evaluation

The outcome counters and scoped backoff are implemented. Next compare the
model with deterministic triage on independent cases, assess accessibility
and false alarms, and review retention during backups and outages. The
[pattern guide](SENTINEL-PATTERNS.md) describes remaining blind spots.

## References

- [Ollama Qwen3.5 model sizes](https://registry.ollama.com/library/qwen3.5/tags)
- [Qwen3.5-27B model card](https://huggingface.co/Qwen/Qwen3.5-27B)
- [IBM Granite 4 tiny model](https://ollama.com/library/granite4:tiny-h)
- [Ollama generate API](https://docs.ollama.com/api/generate)
