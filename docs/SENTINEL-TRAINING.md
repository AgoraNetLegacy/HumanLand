# Sentinel training and evaluation plan

**Question for an operator** — During a busy discussion, are participants completing actions, is the verification provider down, or is a sustained problem likely to continue? Preserve access while the operator investigates. A burst of successful activity alone cannot distinguish people from automation.

## Work sequence and decision gates

1. **Keep the reference decision visible.** Use the five existing outcome windows for service triage. Keep admission, turns, voting and appeals independent of both model availability and model output. Never request identity documents or include discussion text, vote choices, network addresses or account IDs.
2. **Build a reproducible offline exercise.** Generate 100,000 labeled minute observations in 100 scenarios with ten disjoint fictional populations of 1,000. Include lookalike pairs with different causes and identical evidence. Retain the current minute and four older minutes as features. Keep the next two minutes separate for scoring.
3. **Try a small predictor first.** Fit logistic regression on six populations, choose an alert threshold on two others and evaluate on the last two. Compare it with current triage, carrying forward the last observed condition and predicting no alerts. Count missed disruptions, false alarms, coverage and performance by scenario. Withhold forecasts during measurement gaps. Keep the predictor offline even if it wins.
4. **Give Qwen a bounded assignment.** Compare policy instructions with and without worked examples on the same blinded fictional windows. Keep model errors, missed outages, excess reviews and regressions visible. Never silently replace a bad answer with the reference answer. Record the runtime, prompt version and elapsed times. Keep live inference opt-in.
5. **Make the evidence reviewable.** Publish instructions, results, limitations, regression tests and a local operator report. Add the repeatable offline exercise to CI. Check the wider application and isolated labs for regressions.
6. **Validate outside the generator before deployment.** Freeze the candidate, collect independent, consented, minimized service-health labels and review false alarms, accidental exclusion and recovery with affected participants. Compare against simple rules on unseen communities and dates. Check accessibility and low-volume communities separately. Do not retain real account histories to train an identity classifier.

## When to train Qwen

Start with instructions and examples. An operator can check an outage, review invitation availability or inspect a stale client without a model. Keep that path available. Consider fine-tuning a licensed base checkpoint only if independent tests show a recurring error that examples and explicit rules cannot resolve, and only after reviewing the data rights, privacy controls and cost. Reserve a fresh evaluation set before tuning. Compare the adapter against its unchanged base, then test the exact runtime and quantization planned for use. Keep a rollback path.

A synthetic improvement supports another experiment. It cannot justify changing anyone's privileges. If a simple approach is as effective, retain it. If a new prompt misses an outage or adds an unjustified review, examine the case before considering any rollout. A model that reproduces a written rule has demonstrated policy agreement alone.

## Run the study

From a development checkout with dependencies installed and Prisma generated, run the first command for the offline study. Choose the second to include a loaded local Qwen on port 8085. No running web app or database is needed.

```sh
npm run sentinel:study
HUMANLAND_LLAMA_PORT=8085 npm run sentinel:study -- --qwen
```

Open the printed local file address in a browser. Each run creates a fresh directory under the ignored `.data/` folder with a script-free HTML report and a JSON record containing scores, model coefficients, exclusions and any paired answers. The HTML fetches no resources. To emit JSON to stdout without writing files, use `npm --silent run sentinel:study -- --json`. The exercise uses no real user data. It does not load a checkpoint or perform inference unless explicitly requested. Local model aliases may contain personal information. Review saved reports before sharing.

### What the two models do

| Component | Evidence | Task | Authority |
|---|---|---|---|
| Fixed Sentinel rules | Recent counts and budgets | Report outcomes, capacity and operator checks | Read-only |
| Logistic regression | Five generated minute windows | Forecast disruption in both following minutes | Offline study only |
| Optional Qwen | Five fictional windows per case | Match one of five service labels using three prompts | Local comparison only |

The live fictional scanner now includes a fixed operator guide. An outage takes priority even if Qwen disagrees. A limit refusal, repeated expirations or cooldowns can add checks for accessibility, connectivity and deadlines. Nothing executes those steps automatically.

## Evidence from the first study

The [generator](../sentinel-trial/populations.mjs) creates ten fictional pools of 1,000 profiles. Profiles vary in connection quality, client age and primary activity. Attempts sample profiles with replacement. They represent demand, without registered accounts, real user histories or enforcement of application quotas. Each pool experiences ten 1,000-minute scenarios with varying intensity and duration. Each series starts afresh. Four history minutes and two future minutes supply context for the 1,000 predictions. This is approximately 69 days of scored and unscored minute positions across separate series, not one continuous deployment.

Two intentionally indistinguishable pairs test a hard measurement limit. A script completing valid actions looks like a community meeting. Uninvited requests look like broken invitation links. Both members of each pair have the same observable data and future outcomes. The extra copies are excluded before fitting or scoring. No model receives a participant index, scenario name, planted cause, split, future count or time index.

**Forecast target.** In each of the next two minutes, at least eight attempts must fail and failures must equal or exceed completions. Each attempt has one primary outcome. Registrations, successful actions and accepted proofs count as completions. Expirations, refusals, stale or mismatched actions, provider failures and cooldowns count as failures. Retries and registration starts are auxiliary counts. The generator retains the hidden result for scoring even when the measurement is dropped. This target measures sustained friction. It does not claim the request was eligible or that anyone acted maliciously.

The [predictor](../sentinel-trial/forecast.mjs) uses log-scaled counts, failure shares and their change. It fits a regularized logistic regression in memory with 120 full-batch steps. The validation split selects the threshold with the highest F1 on a grid from 0.01 to 0.99, breaking ties toward fewer alerts. Only the last two pools contribute to the main comparison. The gap column includes any input affected by missing data. Exact five-window repeats from earlier splits are excluded. Adjacent minutes within a scenario are correlated, and all populations share a simulator.

| Split | Generated | Paired copies | Gaps | Earlier split repeats | Usable |
|---|---:|---:|---:|---:|---:|
| Training | 60,000 | 12,000 | 2,342 | 0 | 45,658 |
| Threshold selection | 20,000 | 4,000 | 852 | 0 | 15,148 |
| Test | 20,000 | 4,000 | 765 | 7 | 15,228 |

The test had 2,477 positive windows among those scored. Another 37 positives occurred during gaps. The table excludes these abstentions for all methods. Treating absent warnings as missed opportunities matters for a pilot. Seed 20261222 selected a 0.49 threshold. The regression test pins the SHA-256 fingerprint of the ordered counts and labels.

| Predict both coming minutes | Caught | Missed | False alarms | Precision | Recall |
|---|---:|---:|---:|---:|---:|
| Never warn | 0 | 2,477 | 0 | — | 0% |
| Treat a current review or provider alert as predictive | 1,646 | 831 | 825 | 66.6% | 66.5% |
| Repeat the last minute's condition | 2,075 | 402 | 1,053 | 66.3% | 83.8% |
| Logistic regression | 1,973 | 504 | 802 | 71.1% | 79.7% |

**Decision — keep the forecast offline.** It reduced false alarms at the cost of additional misses compared with repeating the latest condition. Only 69 of 402 positives with a currently subthreshold minute were forecast. The slow-connection family accounted for 189 misses out of 207 positives. Mixed demand had 24 misses out of 24 positives. The model also raised three false alarms during 1,990 ordinary meeting minutes. Three additional seeds (9001, 31337 and 77777) reproduced the tradeoff. The F1 advantage changed sign. These results give little reason to prefer a trained predictor in live operations.

### Follow-up on accessibility

We tried a fallback after examining errors. Warn as well when the current minute meets the disruption definition with at least eight expirations. Four new series generated counts directly, with 2,000 scored minutes each. No refitting occurred.

| Series | Model misses | Fallback misses | Model false alarms | Fallback false alarms |
|---|---:|---:|---:|---:|
| Gradually increasing deadline pressure | 198 | 54 | 39 | 145 |
| Brief bursts of expirations | 321 | 321 | 64 | 661 |
| Intermittent provider | 258 | 258 | 515 | 515 |
| Mixed recovery | 170 | 74 | 39 | 137 |

The fallback failed to help with rapid bursts. Keep the existing explicit expiry check visible and avoid attaching a predictive penalty. These are exploratory stress cases designed after inspection. Independent evaluation remains open.

## Local Qwen evidence

The first host-reported llama.cpp run on a 35B Qwen GGUF returned 19 valid answers and matched 12 of 19 reference decisions. It missed both outages and one review and added three unnecessary reviews. Median latency was 905 ms and p95 was 1,347 ms. This is a single host report with no independent verification of the model file. It measures instruction following on fictional examples.

The extended comparison rotates the original prompt, ordered numerical rules and the same rules with seven worked examples. It keeps the 19 original cases, eight boundary checks and 15 additional hand-written cases separate. The latter were developed after seeing earlier mistakes. They are regression cases, not independent evidence. Only numeric windows reach the local server as the question. Each response must contain one permitted label. Errors remain in the denominator. After three consecutive invalid or unavailable responses the rest are counted as skipped. Only attempted requests enter the latency calculation. The command exits nonzero on missing answers or an unavailable server. A complete run can still contain mistakes.

### Three prompts compared on the model host

The host-reported run at `e538cb4` used a 35B Qwen GGUF through llama.cpp. All 126 calls returned a permitted answer. The same 42 cases were shown once with each prompt. The reference decisions include seven provider incidents and nine reviews. Each column below counts cases, so an outage misclassified as a review can contribute to both error columns.

| Instructions | Original | Boundary | Transfer | Total agreement | Missed outages | Missed reviews | Extra reviews |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original | 12/19 | 3/8 | 4/15 | 19/42 (45.2%) | 6/7 | 2/9 | 9 |
| Explicit rules | 9/19 | 4/8 | 8/15 | 21/42 (50.0%) | 1/7 | 8/9 | 2 |
| Rules and examples | 17/19 | 4/8 | 9/15 | 30/42 (71.4%) | 2/7 | 2/9 | 4 |

**Decision.** Keep the deterministic service assessment and operator guidance authoritative. Worked examples yielded 11 more matches than the original instructions and five fewer extra reviews. They still missed two of the three transfer outages. Explicit rules caught six of seven outages but only one of nine required reviews. No prompt qualifies for autonomous decisions. No weights or live prompts changed.

These figures measure agreement with a written service policy on synthetic cases. They cannot measure bot detection or unique humanity. The saved-run review supplied the missing case details and extra outage counts. The original prompt raised two extra outage flags. Neither of the other prompts raised one. Keep the first run's latency figures separate from this comparison.

### What the mistakes reveal

Run `npm run sentinel:replay` without a model or database. The [recorded answer table](../sentinel-trial/qwen-v1.mjs) transcribes the 33 disagreement rows from the host report. Nine rows where all three prompts matched were reconstructed from the fixture labels and the report's zero missing count. There is no private runtime path or raw transcript in the table. Tests check the totals against the host summary.

| Expected service outcome | Matches with worked examples |
|---|---:|
| Insufficient evidence | 9/9 |
| Successful surge | 6/7 |
| Ambiguous | 3/10 |
| Provider incident | 5/7 |
| Review repeated failures | 7/9 |

Seven of the twelve errors were ambiguous situations. Of those seven, the model returned insufficient evidence three times, review three times and a successful surge once. For example, a single burst straddling two adjacent minutes triggered three incorrect review answers. In the outage during registration, repeated refusals competed with a recent provider error. All three prompts chose the lower-priority review.

The three prompts missed the same eight cases, including four in which all three agreed on a wrong answer. There were 14 unanimous decisions overall. Counting majority votes would yield 26 correct decisions, 14 wrong decisions and two ties. Repeating a question with different prompts to one model does not supply independent reviewers.

| Offline comparison on the same 42 cases | Matches | Missed outages | Missed reviews | Extra reviews |
|---|---:|---:|---:|---:|
| Worked examples alone | 30 | 2 | 2 | 4 |
| Majority vote, ties abstain | 26 | 2 | 3 | 3 |
| Rules for outages and sustained failures, examples elsewhere | 34 | 0 | 0 | 3 |
| Existing deterministic rules alone | 42 | 0 | 0 | 0 |

The 34 is a retrospective combination, never a new Qwen score. The 42 is a consistency check against the policy the fixtures were written to represent. These numbers support keeping deterministic triage authoritative. Leave enforcement, proof of humanity and voting entirely outside this experiment.

### Test interpretation after the arithmetic is done

With the same local llama.cpp service, run the following optional paired comparison.

```sh
HUMANLAND_LLAMA_PORT=8085 npm run sentinel:llama -- --brief
```

Fifteen new hand-written inputs cover three cases per outcome, including adjacent windows, a recovery, competing signals, equality at a threshold and a failure split across channels. These are targeted regression cases developed after the first study. Both arms see the same underlying data, alternating which goes first. One receives the original five windows with the worked examples. The other receives seven computed fields and instructions for interpreting them. Sentinel calculates recent totals, data loss or saturation and the channels that meet the nonadjacent failure rule. Neither arm receives the expected answer or a case name. This compares two complete ways of presenting evidence, so any difference cannot be attributed to wording alone.

The 30-call test reports each mismatch and counts missing answers even if three consecutive failures stop requests. The first host-reported run on `c3ed2c1` had no missing answers. Run `npm run sentinel:replay` to reproduce the totals from the seven reported disagreements and eight unanimous matches. Median latencies are host-reported. No individual timing samples were available.

| Input and instructions | Agreement | Missed / extra outages | Missed / extra reviews | Median |
|---|---:|---:|---:|---:|
| Five windows with worked examples | 8/15 (53.3%) | 0 / 0 | 2 / 3 | 804 ms |
| Computed evidence with shorter instructions | 14/15 (93.3%) | 0 / 0 | 0 / 0 | 392 ms |

The second approach corrected six disagreements and introduced none. Both prompts missed `paired-retries`. There were 35 accepted actions, five completed registrations and four retries in each of the two recent minutes. Even with 40 completions, exactly eight retries trigger AMBIGUOUS. The model returned SUCCESSFUL_SURGE. The rules and the operator guide retain the warning. The comparison does not establish why the model missed this condition.

**Decision for the local lab.** The opt-in `scan --qwen` uses the tested computed input and instructions. It reports the model answer, rule answer and whether they agree. The scanner selects operator guidance before requesting model advice. A disagreement remains visible and never changes a limit, vote or permission. The same guidance is available if the model is offline. No inference is enabled by default. The earlier benchmarks still use their original inputs.

This small, targeted comparison measures agreement on synthetic service conditions. It includes only three provider incidents and three required reviews. The same written rules match all 15 fixtures directly. The run does not demonstrate generalization to real traffic, bot detection, unique membership or an operational benefit from model inference. No model weights changed.

The demo launcher, Docker demo, checks workflow and isolated trial set `CHECKPOINT_DISABLE=1` for the pinned Prisma CLI. This disables Prisma Checkpoint requests in those paths. It does not restrict networking by other tools, direct CLI invocations or dependency installation outside those environments.

### Review a saved run offline

For an existing report in `.data/sentinel-study-ABC123/`, substitute its six-character suffix in the following command.

```sh
npm run sentinel:review -- ABC123
```

This reads only the local results file and makes no model calls. It checks the study version, case names, order and expected labels against the v1 fixtures, then recomputes all totals from the saved answers. It prints the mismatches side by side and omits model paths and raw responses. It can spot incompatible files but cannot authenticate the machine or the model. Missing or invalid answers count against agreement. New studies also show totals in the browser and terminal.

Before considering any live prompt change, inspect missed and spurious outage reports, measure variation across repeated runs and reserve new scenarios before tuning. Record the runtime revision, model digest if available, quantization, context and hardware locally for reproducibility.

## Blinded comparison on 400 scenarios

From `work/passkey-lab`, run the first command for rules only or the second for both rules and an already loaded local Qwen. No web app, database, wallet or participant data is required. Keep cloud forwarding disabled on the local model server.

```sh
npm run sentinel:blind
HUMANLAND_LLAMA_PORT=8085 npm run sentinel:blind -- --qwen
```

Each run prints a summary and creates a new directory under `.data/sentinel-blind-*`. Open its `index.html` locally for a comparison by scenario and a list of errors. The adjacent `results.json` contains aggregate scores, confusion matrices, paired answers and timings. Neither file includes the model path, raw server text or account details. Record the actual model version, digest and runtime settings separately if comparing hosts.

### What the model sees

The [frozen generator](../sentinel-trial/blind-cases.mjs) defines 20 families with 20 variations each. The five service labels each appear 80 times. Cases are assigned written expectations independently of the classifier, then shuffled reproducibly. The fixture fingerprint is pinned by the tests. The 320 distinct evidence inputs exclude every seven-field input in the earlier 19, 8, 15 and 15 case sets. The labels remain in the repository for audit. Blinding here means withholding them and any information about the planted cause from the inference request. This is an internal synthetic evaluation.

The model sees the same computed evidence and instructions as the opt-in scanner. It receives neither the case name nor the reference or rule assessment. The comparison makes up to 400 sequential local calls and stops sending after three consecutive failures. A missing answer reduces agreement and counts as a missed positive where applicable. Direct comparisons between the model and rules use only valid answers. A nonzero exit code indicates an incomplete run, a control regression or a setup problem. A completed model run may include disagreements.

### How to read the results

- **Policy agreement.** The fixed rules matched 400/400 expectations and 320/320 distinct inputs. This checks consistency with their written policy. With this baseline, there is no remaining policy error for Qwen to correct on these cases. The model can expose disagreements. Demonstrating additional operational value requires a separate outcome such as time to identify a service failure or participants restored to access.
- **Duplicate weighting.** The distinct score keeps the first shuffled occurrence of each seven-field input. Report this alongside the 400-case total. The distinct set has a different class balance.
- **Lookalikes.** Eighty pairs share both their full windows and computed evidence. The pairs represent viral demand and coordinated completions, a small meeting and quiet automation, broken invitations and coordinated refusals, or a reconnect burst and a scripted burst. Different answers on identical inputs measure inconsistency. Agreement cannot distinguish the cause. The exercise produces no bot accuracy, human verification or individual risk score.
- **Capacity.** Twenty additional comparisons hold the admitted stream fixed at the workshop cap of 120 and add one through 20 refused requests, respectively. All 20 overloaded streams still look like successful surges to the outcome classifier. The independent budget indicator exposed all 20 refusals and gave zero warnings of actual refusal in 20 exact-cap controls. The synthetic generator knows the total of 210 refused requests. The scanner can tell only whether a refusal was observed in a bucket. Its guide now puts confirmed refusals before a healthy surge message. A provider incident still takes precedence. This is an isolated budget model, separate from the real database trial and the 400 model cases.

### Host result and decision

The operator reported one complete `blind-service-v1` run with `Qwen4-35B-A3B-Uncensored-Q4_K_M.gguf` on local llama.cpp. All 400 calls returned valid labels. Median latency was 378 ms and p95 was 411 ms. The figures below come from the terminal summary. The individual answers remain on the host.

| Expected service condition | Qwen matched | Rules matched |
| --- | ---: | ---: |
| Successful surge | 80/80 | 80/80 |
| Insufficient evidence | 79/80 | 80/80 |
| Ambiguous | 64/80 | 80/80 |
| Review failures | 80/80 | 80/80 |
| Provider incident | 80/80 | 80/80 |
| **All cases** | **383/400 (95.75%)** | **400/400** |
| **Distinct inputs** | **303/320 (94.69%)** | **320/320** |

Qwen missed no outages or required reviews. It raised one extra review and no extra outage. It returned the same label for both members of all 80 identical pairs. Replacing the rules with the model would have introduced 17 errors and corrected zero in this run.

**What to check first.** The model matched only 4 of 20 cases in `split-retries-or-expiries`. All 20 had 40–59 completions and zero failures in the four monitored channels. Ten had exactly eight retries and ten had exactly eight expirations. Either count independently triggers an ambiguous assessment. The model already received the summed counts. The data cannot establish why it missed the boundary. The other error came from `lost-samples`, where incomplete measurements take precedence over persistent admission failures. The summary does not identify which case produced the extra review.

**Decision.** Keep the deterministic rules and capacity warnings in charge of operator guidance. Leave Qwen optional and advisory. Keep this set frozen and avoid tuning to these answers. The next useful comparison is whether an operator with model assistance restores access faster than an operator with the fixed guide alone. Measure incorrect escalations and missed refusals alongside time to recovery. No identity decisions follow from these results.

### Inspect a saved blinded run

Replace `ABC123` with the suffix from the local `.data/sentinel-blind-ABC123/` directory.

```sh
npm run sentinel:review -- --blind ABC123
```

This offline command checks the fixture fingerprint, version, row order and allowed labels. It recomputes scores from saved answers and reconstructs evidence from the frozen cases. Each disagreement shows the expected label, saved rule label, model answer and relevant counts. Missing and skipped answers remain visible and cause a nonzero exit. Compatibility checks cannot authenticate a saved run. The command needs no model, database or network connection.
