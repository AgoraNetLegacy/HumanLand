# HumanLand Sentinel — internal security analyst

**Status: 22 December 2026.** Local fictional monitoring experiment; not a
production SOC, DDoS defence, deployed AI system, human verification service or
autonomous authority. The user's security goal is defense in depth without KYC,
legal-name collection or selling trust to an outside identity provider.

## Acknowledgement traffic · V2-05

The local demo uses separate 60-second acknowledgement budgets of 30 requests per account and 240 globally. The [policy](../lib/lab-budget-policy.mjs) feeds the same aggregate pressure monitor as the other controls. Acknowledgements never spend speaking or voting turns. The monitor receives no source text, workshop title or per-contribution acknowledgement list. Shared host and database capacity remain finite.

## Working architecture

Sentinel v2 reads aggregate budget pressure and five short windows of
operation outcomes. The application batches counters independently of the
read-only scanner. The scanner operates outside request handling. The
checkpoint backoff migration adds two fields on pending challenges.
[Pattern evaluation, privacy limits and Qwen instructions](SENTINEL-PATTERNS.md)
describe exactly which data can reach a local model.

- **Near limit**: one or more active buckets have reached at least 80% of the
  corresponding allowance.
- **Exhausted**: one or more have reached the limit. A counter above its limit
  indicates at least one over-limit request was recorded.
- **Wide activity under pressure**: a global scope is near its limit, at
  least 20 currently active account buckets exist in that scope and none of
  those account buckets are individually near their limit. This is a
  coordination hypothesis, not evidence of malicious intent.

- **Repeated demand across accounts** appears when at least 20 active account buckets in the same broad scope each record four or more requests. Watch mode also checks whether the pattern spans a minute. The [pressure study and operator exercise](SENTINEL-PRESSURE.md) explain the false warnings, missing cases and data boundary.

These thresholds are experimental heuristics, not calibrated by live traffic.
The fixed-window budgets have staggered expirations, count different stages
of a request, saturate at limit + 1, and cannot be summed across layers. An
active account bucket is not a person; there is no guarantee that an alerting
global request is associated with every counted account. A flash crowd,
network incident, accessibility retries or service disruption may explain the
same signals. An isolated bot may also stay below every threshold. No
suspicious-account score or human badge is produced.

The scanner refuses production mode and remote database URLs. It has no web
endpoint, public dashboard, automated actions, credential access, private
discussion inspection or per-account profile output. It is read-only by code;
the local Prisma configuration may use a more powerful database role. A real
deployment must enforce a dedicated read-only database role/view at the
infrastructure level, not merely rely on application intent.

## Run locally

With the fictional demo running, use a second terminal in HumanLand:

```sh
npm run sentinel:lab -- scan
npm run sentinel:lab -- watch
npm run sentinel:lab -- simulate
```

The scan emits one JSON snapshot. Watch updates every 30 seconds until Ctrl+C
(no records are persisted by Sentinel). The command defaults to the same localhost database as the demo launcher when
no environment is configured. To specify the local demo environment explicitly:

```sh
DEMO_MODE=true DATABASE_URL='postgresql://humanland:humanland@127.0.0.1:55432/humanland?schema=public' npm run sentinel:lab -- scan
```

Simulate needs no live database; it generates four synthetic aggregate inputs
(quiet traffic, a single exhausted checkpoint bucket, many accounts under
admission pressure, and a popular workshop). It is a behavior fixture, not a
load test, bot attack or measurement of detection precision. No fake accounts
are created by simulate. The separate [Sentinel testing lab](SENTINEL-TESTING.md)
now exercises real application controls in a disposable database and compares
13 fixed advisory cases against a deterministic baseline. Run
`npm run sentinel:trial` and `npm run sentinel:benchmark`. Unit and database
integration tests check the aggregate boundary, alerts and response validation.

## Optional in-house model

Use `npm run sentinel:qwen` for the 19-case outcome evaluation with an already
loaded Qwen 35B instance in Ollama, LM Studio or llama.cpp. For a short
llama.cpp report, use `npm run sentinel:llama` with `llama-server` running. The instructions below
cover the separate Ollama priority-ordering adapter.

The deterministic findings are usable without AI. A developer may optionally
run an installed local Ollama model. Configure Ollama in local-only mode
(`OLLAMA_NO_CLOUD=1` in its server environment or the equivalent server config),
restart it, and ensure the chosen model is installed locally. HumanLand neither
installs nor downloads a model. Choose the actual installed model name:

```sh
HUMANLAND_SENTINEL_MODEL='your-installed-model:tag' npm run sentinel:lab -- scan --ai
```

The adapter posts only allowlisted aggregate data and public finding labels to
`http://127.0.0.1:11434/api/generate`. It refuses cloud-tagged model names and
redirects, limits output to 64 KiB, times out after 30 seconds, and requests
schema-constrained JSON. The local runtime must actually be configured not to
forward to a cloud service; the adapter cannot independently guarantee the
runtime's behavior. A model can reorder existing finding IDs and choose monitor
or operator review. It cannot suppress a high alert, add a finding, access a
user's credentials, execute commands or enforce a security decision. A failure
or invalid response leaves the deterministic report intact. No model call is
made when there are no findings. Real local inference still needs verification;
mocked responses exercise the boundary; the benchmark supports up to three
explicit local model names and scores failures separately. The model is not an independent
detector of bot activity in this version.

## Authority and future development

1. **Deterministic enforcement remains primary.** Passkey authorization,
   membership and frozen electorate, one-use turn/vote constraints, scoped
   freshness checks, rate limits and eventual ingress defenses operate even if
   Sentinel or its AI is offline.
2. **Validate the bounded signals.** Review aggregated registration/verification success and
   rejection categories, repeated replay/expired nonce patterns, provider
   health, capacity and time-based changes. Never use political alignment,
   opinion, spelling, writing style, disability-associated behaviour, raw
   biometrics, IP fingerprinting or opaque personal reputation as proof of
   bot identity. Avoid logging tokens, message text, votes or incidental
   personal data. Review retention and access first. Add regression tests
   against event flooding and timestamp manipulation.
3. **Extend the synthetic trials.** Continue to distinguish ordinary demand, single
   noisy accounts, coordinated low-volume accounts, legitimate major voting
   bursts, and a provider outage. Measure false alerts, missed anomalies,
   latency and effectiveness of fixed limits without deploying uncontrolled
   traffic. Only then assess whether ML detects useful cross-window patterns.
4. **Constrained response policy:** eventually allow independently enforced,
   narrowly scoped, time-limited, reversible traffic protections following
   published rules (including escalation and recovery/appeal). Operators
   approve policy changes or real membership decisions. The model may advise,
   not silently change vote weight, classify someone as nonhuman, revoke a
   membership, seize funds, invent evidence, delete posts, or implement its
   own policy. Critical voting deadlines must be handled fairly during outages.
5. **Separate the discussion AI and security AI.** Workshop content is not an
   instruction for the security service. For production use separate service
   identities, network permissions, bounded queues, validated fixed-schema
   input/output, audit trails, least privilege, and reviewable policy. Keep
   real personhood admission and the separate Midnight entitlement experiment
   independent of security risk detection. No trustless claim follows from
   using a local model; operators, issuers and actual deployment still matter.

Technical references:
- [OWASP excessive agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)
- [OWASP prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)
- [Ollama structured generation API](https://docs.ollama.com/api/generate)
- [Ollama local-only configuration](https://docs.ollama.com/faq)
