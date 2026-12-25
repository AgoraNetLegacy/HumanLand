# V3-08 · Review evidence before drafting a research note

A proposal can sound persuasive even when it uses yesterday’s numbers. In Alder Bay, the route map counted 81 homes. A walking audit found that nine routes passed through a locked gate. A reader who keeps only the map still needs to see the correction, the limitations of the audit and the unresolved objection about accessibility.

## Try it with AI off

1. Run the [local demo](../README.md#quick-start). Open [Water, edition 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6#sources) and choose **Build a research note** under Evidence. No account is needed.
2. Keep **First route count**. Read the audit, the method and the remaining disagreement. Mark the review confirmation only after checking the evidence. The preview shows the earlier source alongside the edition context.
3. Download the plain-text draft. Look for the original map, the current edition’s finding, its limit, the unresolved disagreement and the edition fingerprint. Changing a decision clears confirmation. **Reset to manual review** clears the selections. The file you downloaded stays on your device.

A review is local to the displayed edition. There is no automatic posting, permission change or approval. The existing publication workflow remains separate and does not depend on a model. Historical notes use only the edition being read. Check the latest edition before sharing an older interpretation.

## Try it with local Qwen

The optional command uses an existing local llama.cpp server. With a server listening on port 8085, run this in a second terminal at the repository root on the same machine.

```sh
HUMANLAND_LLAMA_PORT=8085 npm --silent run research:local -- HL-WATER-0001 6
```

The default port is 8080. The adapter looks for a single loaded 35B Qwen model. If needed, set `HUMANLAND_RESEARCH_MODEL` to the exact loaded Qwen name without its directory. The adapter sends no API key. Check which service is listening and its logging and forwarding settings before use. A loopback address alone cannot establish how the service handles a prompt.

Open **Optional · Review local Qwen suggestions** and paste only the resulting JSON object. Load it to begin a fresh review. Decide whether to keep or reject each marked source and the proposed question. You can keep additional unmarked sources. At least one finding and a fresh human confirmation are required for download. If the model is missing, the results are invalid or the edition has changed, use manual review.

## Who decides what?

| Step | Responsibility |
| --- | --- |
| Select the material | The command checks the bundled fictional catalogue against the repository’s release fingerprints. It accepts an issue ID and exact edition number. It cannot read a workshop, an arbitrary file, a custom URL or a private draft as research input. |
| Suggest a focus | The local model sees the question, assumption, disagreement, change reason, source notes with methods and limits, and three predefined review questions. It can select up to three source numbers and one question key. |
| Check the selection | The browser checks the packet format, issue, edition, fingerprint, source numbers and question key. Extra claims, invented references, repeated selections and mismatched editions are refused. A malformed import leaves prior decisions untouched. |
| Review the evidence | The reader checks the method, uncertainty, attribution, omissions and fairness. Rejecting a suggestion removes it from the optional selections. The edition’s latest finding and unresolved disagreement remain visible as context. |
| Assemble the draft | HumanLand copies the selected findings verbatim from the edition. It labels AI-selected items, includes limitations and dissent and links back to the edition. The output is an unpublished text file. |

The digest binds the selection to an edition. It cannot prove that a model created the packet, that a claim is true or that the reviewer is independent. Anyone can construct a correctly shaped selection. The AI label records the import route. Release pins protect against accidental changes within this checkout. They do not establish external approval or withdrawal status. The command uses only the shipped fictional material and does not query a live registry.

## Verification and remaining work

Run `npm run test:research` on Node 24. The tests cover all twelve bundled editions, isolation of historical evidence, unsupported references, omitted human decisions, mandatory dissent and a simulated llama.cpp HTTP exchange. The [Chrome walkthrough](../scripts/check-research-browser.mjs) uses a constructed suggestion packet and checks manual review, rejection, revision, mobile width, download and reset.

Before judging model quality, compare the same editions with a live local model and a human working without assistance. Record whether the reviewer notices the obsolete count, identifies the untested access assumption and retains the opposing view. Count unusable answers and time spent reviewing. A correctly formatted response alone says nothing about research quality.

[GitHub checks for the implementation](https://github.com/AgoraNetLegacy/HumanLand/actions/runs/51843015681) passed on commit 91cf664, including the production build and Chrome exercises. No live model was available in the build workspace.
