# V3-08 · Review evidence before drafting a research note

A proposal can sound persuasive even when it uses yesterday’s numbers. In Alder Bay, the route map counted 81 homes. A walking audit found that nine routes passed through a locked gate. A reader who keeps only the map still needs to see the correction, the limitations of the audit and the unresolved objection about accessibility.

## Try it with AI off

1. Run the [local demo](../README.md#quick-start). Open [Water, edition 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6#sources) and choose **Build a research note** under Evidence. No account is needed.
2. Keep **First route count**. Read the audit, the method and the remaining disagreement. Mark the review confirmation only after checking the evidence. The preview shows the earlier source alongside the edition context.
3. Download the plain-text draft. Look for the original map, the current edition’s finding, its limit, the unresolved disagreement and the edition fingerprint. Changing a decision clears confirmation. **Reset to manual review** clears the selections. The file you downloaded stays on your device.

A review is local to the displayed edition. There is no automatic posting, permission change or approval. The existing publication workflow remains separate and does not depend on a model. Historical notes use only the edition being read. Check the latest edition before sharing an older interpretation.

## Workshop space

After confirmation, check **Workshop space** above the preview. The count uses the exact text that would arrive in an empty turn, including the edition, latest finding, limits, disagreement and attribution. The downloaded file has a different heading, so its size can differ.

A 4,000-character workshop note fits an empty turn exactly. At 4,001 the link disappears and the warning shows the excess. Keep fewer findings and confirm again, or download the complete note. Nothing is automatically cut. In the workshop, the counter checks the current draft plus two separating line breaks whenever the draft is nonempty. If the combined text is too long, the editor preserves your text and withholds the append action. Counts follow the editor’s JavaScript string length, so some emoji use two positions.

Run `node scripts/audit-edition-handoff.mjs` to reproduce the long Water example. The seven-source block uses 5,070 characters. Keeping only the new source uses 3,558. The Chrome walkthrough checks that an oversized Governance selection remains downloadable with dissent and that a shorter selection reaches the workshop.

## Discuss a note in a private workshop

1. After reviewing a note, choose **Discuss this note**. An active fictional membership is required for the workshop. If you need to sign in, use a separate tab and reload the destination afterward.
2. Check the preview. Pick an existing workshop with a turn available to you or use the creation form. Creating a workshop is a separate action. It does not submit the note.
3. In the open turn, choose **Review research before adding it to your turn**. Check the cited edition, any AI attribution and the remaining disagreement. Add your own reasoning in the editor. For example, “The audit covered one weekday. Would these detours still take more than ten minutes on Sunday?”
4. Check your draft storage preference first. Choose **Keep this draft in memory only** if appropriate. Confirm the review for this turn and choose **Append research to draft**. Existing text stays first. A second copy with the same edition fingerprint or a draft exceeding 4,000 characters is refused. Select fewer findings or shorten your own text to make room.
5. Read the complete draft. You can edit or remove it. Use the normal contribution controls to submit when ready. Ordinary turn limits, participation checks, response targets and reveal rules still apply. A reader who can view an unrestricted contribution can use **Check cited edition** to inspect the referenced evidence if the citation line remains intact.

### What travels between pages

The browser link carries the public issue and edition, a fingerprint, kept source numbers, attribution flags and an optional question key. The selections are in the fragment after the hash. They can appear in browser history and copied links. No workshop draft text, raw model response, rejected finding text or confirmation is copied into the link. Treat a shared link as someone’s proposed selection. The workshop checks the fingerprint against published material and reconstructs the note. An invalid link cannot fill the editor. Anyone can change selections or self-reported AI labels, so the recipient reviews them again.

After appending, the note becomes editable contribution text. The fingerprint identifies the source edition. It does not certify the author’s words, prevent edits or prove independent review. The evidence link is a way to check a claim. It confers no extra voting weight.

See [writing disclosures](WRITING-ASSISTANCE.md) for retained suggestion labels, restoring a missing disagreement in a bundled note and removing an unmatched block.

## Try it with local Qwen

The optional command uses an existing local llama.cpp server. With a server listening on port 8085, run this in a second terminal at the repository root on the same machine.

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:local -- HL-WATER-0001 6
```

The default port is 8080. The adapter looks for a single loaded 35B Qwen model. If needed, set `HUMANLAND_RESEARCH_MODEL` to the exact loaded Qwen name without its directory. The adapter sends no API key. Check which service is listening and its logging and forwarding settings before use. A loopback address alone cannot establish how the service handles a prompt.

If the command reports **No recommendation**, continue manually without importing anything. Otherwise open **Optional · Review local Qwen suggestions** and paste only the resulting JSON object. Load it to begin a fresh review. Decide whether to keep or reject each marked source and the proposed question. You can keep additional unmarked sources. At least one finding and a fresh human confirmation are required for download. If the model is missing, the results are invalid or the edition has changed, use manual review.

## V4-08 · Compare sources and test an objection

In Water edition 6, search for `S5`, choose **First route count**, then search for `weekday detours` and choose **Walking audit**. Compare the map with the measured walk. The audit changes 81 to 72, but a weekday walk cannot settle wheelchair access. Try the same search in edition 5. It cannot see the later audit.

Search looks for all words across a source’s title, date, method, finding and limit in the displayed edition. Search text lives in the open tab and stays out of model requests, downloads and workshop links. The full decision list stays visible. Dismiss the comparison to select another pair without changing your review.

For assisted review, append one optional task to the command above. For example, run

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:local -- HL-WATER-0001 6 compare
```

| Task | What to check |
| --- | --- |
| `compare` | Requests two different sources, ideally a claim and its correction. Requires at least two available sources. |
| `challenge` | Requests sources whose limits could undermine the assumption. Check the suggested objection against the edition’s recorded dissent. |
| `access`, `timing` or `evidence` | Searches the pinned edition by a fixed question about missing experiences, observation times or disconfirming evidence. Check relevance yourself. |

Only the first two suggested sources open for comparison. Every suggested source still needs a decision. The model selects a predefined question. The browser pairs it with a possible objection written in advance. The objection is a hypothesis for review and stays out of the draft. Reject the question to dismiss it, or reset to remove all assistance. No task can read participant data, trigger Sentinel or make decisions.

## Who decides what?

| Step | Responsibility |
| --- | --- |
| Select the material | The command checks the bundled fictional catalogue against the repository’s release fingerprints. It accepts an issue ID and exact edition number. It cannot read a workshop, an arbitrary file, a custom URL or a private draft as research input. |
| Suggest a focus | Local Qwen V3 rates one public source at a time. HumanLand ranks the ratings and restores citation numbers. An explicit topic fixes the focus. Otherwise the leading source supplies a predefined question key. |
| Check the selection | The browser checks the packet format, issue, edition, fingerprint, source numbers and question key. Extra claims, invented references, repeated selections and mismatched editions are refused. A malformed import leaves prior decisions untouched. |
| Review the evidence | The reader checks the method, uncertainty, attribution, omissions and fairness. Rejecting a suggestion removes it from the optional selections. The edition’s latest finding and unresolved disagreement remain visible as context. |
| Assemble the draft | HumanLand copies the selected findings verbatim from the edition. It labels AI-selected items, includes limitations and dissent and links back to the edition. The output is an unpublished text file. |

The digest binds the selection to an edition. It cannot prove that a model created the packet, that a claim is true or that the reviewer is independent. Anyone can construct a correctly shaped selection. The AI label records the import route. Release pins protect against accidental changes within this checkout. They do not establish external approval or withdrawal status. The command uses only the shipped fictional material and does not query a live registry.

## Verification and remaining work

Run `npm run test:research` on Node 24. The tests cover all twelve bundled editions, isolation of historical evidence, unsupported references, omitted human decisions, mandatory dissent and a simulated llama.cpp HTTP exchange. The [Chrome walkthrough](../scripts/check-research-browser.mjs) uses a constructed suggestion packet and checks manual review, rejection, revision, mobile width, download and reset.

Before judging model quality, compare the same editions with a live local model and a human working without assistance. Record whether the reviewer notices the obsolete count, identifies the untested access assumption and retains the opposing view. Count unusable answers and time spent reviewing. A correctly formatted response alone says nothing about research quality.

[GitHub checks for the implementation](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51843015681) passed on commit 91cf664, including the production build and Chrome exercises. No live model was available in the build workspace.

[Workshop integration checks](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51846182933) passed on a687b6f. The browser exercise selects Water evidence, opens an existing private turn, preserves the participant’s own reasoning, appends once in memory and clears the draft without submitting. The automated handoff uses a manual note. The AI selection round trip is covered by the research unit tests.

## MR-005 source selection comparison

Run from the repository root with Node 24. The default comparison uses six fixed tasks drawn from the bundled fictional Water, Housing and Governance editions. No running HumanLand demo, account or database is required.

### Independent reader

Before showing the reader any model output or reference answers, run this command.

```sh
npm --silent run research:evaluate -- --manual
```

Read each question and the dated source notes. Enter source numbers in preference order, separated by spaces. Enter two for a comparison and one to three for other tasks. Enter a dash to skip. The terminal shows the reference choices after all six responses. It sends nothing to a model. Use a fresh reader if someone has already seen the answers.

### Local model

With a local llama.cpp server running on the model machine, use its port. For example, for port 8085 run

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:evaluate
```

The command checks the release pins and discovers one loaded Qwen 35B model. Use the exact model alias override described above if needed. By default it issues 26 requests for six tasks through the existing research adapter. It passes only the same public fictional material, fixed task instructions and selection schema as the ordinary research command. It never sends the reader’s choices or reference answers. No suggestions enter a workshop. The command prints a report to the terminal and creates no report file. Check your server’s logging settings separately.

### Expanded comparison

Use this command to run the original six tasks followed by 24 additional questions, eight per case. For the unassisted session use `npm --silent run research:evaluate -- --manual --extended` before the reader sees the reference answers. Use separate readers to avoid showing the six answers twice.

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:evaluate -- --extended
```

Use `--v2` to repeat the earlier procedure. Version 2 asks Qwen to rank sources by their methods and limitations, compare trial criteria with outcomes, check for corrections and retain counterevidence. Each source includes its public edition stage. The extra questions test contested claims such as whether a map establishes accessibility, a timetable proves a worker caught the bus, or a report proves a repair was completed. Only the fixed question for that case and edition is sent. The scoring keys and recorded results stay with the evaluator.

In **Build a research note**, expand **Outside the AI selection** to inspect omitted plans, results and corrections. This prompt uses the displayed edition's history. It does not add sources. Rejecting every suggestion is allowed. To create a note, keep a source of your own choosing and confirm the review. The latest finding, limits, assumption and dissent still accompany the draft. Importing suggestions never casts a vote, approves a finding or publishes a note.

### Read the two reports

Record the Git revision, model version and quantization, server settings and whether the server was already warm. Keep local paths and personal information out of shared results.

- **Usable** counts structurally valid selections. Explicit refusals, invalid selections, unavailable or incomplete requests and manual skips remain separate. A server discovery failure produces no model score.
- **Coverage** counts tasks where the selection includes every editorial reference source. The first-choice count checks whether the first selection is in that set. Both use every task in the reported group as the denominator. Additional sources do not lower coverage. Inspect irrelevant extras and alternative valid choices by hand.
- **Exact sets** counts selections matching the reference with no extras, regardless of order. **With extras** counts tasks with any source outside the reference. An extra source may be valuable counterevidence. Never hide it to improve a score. Compare the original six separately. All 30 tasks reuse three fictional cases, so they are correlated.
- **Time** measures each task including local validation and all initial source requests, excluding the reordered repeat, or the reader’s time from display to selection. Model discovery is excluded. Time the subsequent human review separately.
- **Omissions** deserve individual review. Look for the outdated map count, the correction, the weekday and wheelchair-access limits, late departures from the ward and the difference between naming an office and establishing its authority. Ask the reader to describe the opposing view before and after seeing suggestions. Record any view they dropped or changed and why.

These exercises are a small editorial sample. Valid source numbers do not establish citation relevance. Coverage cannot measure population bias or prove that AI leaves decisions unchanged. Keep MR-005 open until independent reader and live model evidence have been reviewed. A nonzero exit status signals an incomplete run, including a skipped or rejected answer. A complete run can still miss important evidence.

### First live baseline

The [operator-reported run](../scripts/research-baseline.json) on 26 December 2026 used the original six tasks at [c2a5df3](https://github.com/AgoraNetLegacy/HumanLand/commit/c2a5df3cf130acc26583558c4659c7cd4e048f43). All six responses passed validation. Five covered the full reference, four put a reference first and two matched the exact set. Four included additional sources. Water edition 5 omitted the trial protocol. Housing timing ranked the late-departure constraint second.

The first request took 13.920 seconds. The next five averaged 1.430 seconds. The cause of that difference is unknown. The exact model build, quantization and warm state were not recorded. These examples informed the new instructions, so gains on the original six require confirmation on fresh evidence. Independent reader results remain open.


### Second live baseline

The [operator’s 26 December run](../scripts/research-baseline-v2.json) at d13d52c produced 30 valid selections. On the original six, coverage stayed at five and first choices fell from four to three. Across all 30, coverage reached 26, first choices matched 20 and only two sets matched exactly. All four omissions involved Water. Three missed the original trial criterion. The other missed how addresses were counted. Every additional Housing and Governance answer included every available source. Coverage alone rewards that strategy.

### Version 3 local evaluation

As of 27 December 2026, both `research:local` and `research:evaluate` default to V3. The browser starts in manual mode. Review suggestions for relevance, especially when the records may lack the requested measurement.

Qwen sees one source without its number or the reference key. HumanLand ranks primary evidence above direct supporting material. Within a grade, it prioritizes counterevidence, then keyword overlap and title. It keeps a contrasting rating when available. These flags need human scrutiny. Two conflicting ratings do not establish that two sources disagree. Background alone produces no suggestion. Comparisons require two qualifying sources. A failed request invalidates the task.

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:evaluate -- --v3 --extended --check-order
```

A complete paired run uses 236 source assessments. Omit `--check-order` for 124. A fixed shuffle changes request order for each scored task. Compare ordered citation lists, including empty lists, across passes. The comparison excludes focus. A change could also reflect model variability. Incomplete repeats receive no stability credit.

Three separate controls ask for lead concentration, electricity bills and invoice amounts absent from the records. Expect three abstentions. A refusal or error is inconclusive. Abstaining on an answerable task earns no coverage credit. Review all omissions and disagreements with a reader before judging improvements.

Run `npm --silent run research:evaluate -- --keywords --extended` offline for a simple word overlap comparison. It selects one source or two for comparisons. It covered 10/30 reference sets and ranked a reference first on 17/30. Different selection limits affect exact matches. Preserve dissent and compare reader choices on fresh cases before changing models. The [operator-reported V3 run](../scripts/research-baseline-v3.json) covered 24/30 sets with 19 reference-first and five exact matches. All 30 ordered lists repeated. All three missing-evidence questions produced suggestions.


### Version 4 evidence review

V4 is available only as an explicit benchmark. The operator’s run at 2b1ceeb yielded usable suggestions on 4/30 original and 7/48 additional questions. Of 78 answerable tasks, 39 returned invalid responses and 28 had disagreement between passes. All 25 missing-evidence controls returned validation errors. These errors leave abstention ability unresolved. The report did not identify the specific validation failures.

To reproduce the V4 trial, select the version explicitly.

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:evaluate -- --v4 --full --check-order
```

The full comparison makes up to 362 sequential calls. Without the order check it makes 206. For a shorter comparison use `--v4 --extended` for the original 30 questions and three controls. The full set adds 48 questions with editorial references and 22 controls without answers. These are fresh prompts on familiar fictional records. They are public, correlated and unsuitable as a blind generalization test.

1. Qwen sees all sources from the chosen edition. It assesses sufficiency and selects up to three source fields with a proposed role for each. Relevant context cannot qualify by itself.
2. A second prompt asks the same model to check the question afresh. It sees the records in reverse order with new IDs and no first answer. This can catch disagreement. Both passes can share the same mistake.
3. HumanLand restores source numbers and requires agreement on the set of records, fields and roles. The first pass sets the order with context last. A comparison requires two sources including the trial result if present. In the current catalogue the correction revises the trial result. V4 withholds that result if its correction is missing. Revisit this rule before admitting histories with multiple trials.
4. The browser displays the exact finding, method or limit from the pinned record. The model supplies no quotation text. A real passage may still be irrelevant. Check the role and read the full record. Reject any or all suggestions. Imported packets cannot authenticate authorship or prove that two passes ran. Older packets remain readable. Approval, voting and publication stay with people.

The report separates joint insufficiency from disagreements, incomplete pairs and missing historical evidence. Check both missing-evidence totals. A withheld suggestion can reflect disagreement. Only joint insufficiency indicates both prompts explicitly found the evidence missing. Invalid outputs and service errors receive no credit. Reordering rotates the records before repeating both passes on the 78 scored questions. Repeated abstentions count as stable empty lists, so review nonempty rankings separately.

Compare V2 and V3 only with the matched 30. Inspect the new 48 separately. Proposed targets are 95% full reference coverage, 85% reference-first, 95% joint abstention on controls and 95% order stability. Check for any misquoted text and review counterevidence by hand. Treat the targets as development goals. Fresh cases and independent readers are still needed.

The assessment callback in `scripts/research-verify.mjs` accepts fixed instructions, public input and a schema, and returns JSON text. The same validation and scoring can support later adapter comparisons. The only configured model path is local llama.cpp. No cloud fallback is enabled.
