# Reading competing arguments

**Review question** — Can someone find the strongest objection even if a large group repeats the same sentence?

## Try the water exercise

Start the local demo, then open **Demo & research → Explore the reasoning map** at `/labs/reasoning`. All content, aliases, sources and participation patterns in this exercise are invented. No database setup specific to the exercise is needed.

1. Compare the first two statements about leaking mains. The shared terms show why they are connected. Select **Challenge link**, explore the other idea and restore the suggestion. Both statements remain visible in either direction.
2. Choose **Challenges** and select the third statement under **Explore a statement**, “Only private operators can deliver clean water.” Open **Examine this claim**, then **Read challenging citation**. Reader 015 cites the same fictional report as 25 supporters but disputes the claim. The source is still one document. No membership tally settles the dispute. Choose **Back to selected statement** and try **Consequences**. Press Escape to return to the same statement in the map.
3. Choose the fifth round, then **Questions**. Find the proposal for an elected cooperative phrased as a question. Compare it with the proposals in that round. A reader must decide whether anyone answered it.
4. Inspect the 30 reference pairs below the map. Look at pair 14, which the word matcher misses. Water running off land and waste washing into a well can be related even when they share little vocabulary.

## Try it offline

From the project root after `npm ci`, choose an unused filename and run `npm run claims:offline -- HumanLand-Examine.html`. Open the resulting file in a browser with JavaScript enabled. No database, account or network connection is needed to use the file.

- **Water** shows one report used on both sides of an argument.
- **Seven Days** separates an author correction from a direct counterargument.
- **The Last Bus** asks whose experience might contradict an assumption with no source.

These examples use the same reader with invented data only. The file cannot import a workshop or save your choices.

## What happens inside a workshop

**Examine this claim** works from Map, List view and either side of Compare arguments. It uses the current viewer’s shared, unrestricted statements from one round. Matching statements can have different citation labels. Direct replies to any matching original are shown separately. A reply’s source label applies to that reply alone. If its parent is unavailable, opening a reply cannot recover that parent.

The reader displays author-supplied labels and visible revisions. It neither fetches URLs nor writes to the workshop. A question about incentives is an invitation to investigate. It makes no assertion about the author.

Open responses and choose **Explore reasoning map**. The guided and account workshops use the same client component. The server still controls access. The browser first uses the existing shared, viewable, unrestricted projection and exact grouping, then examines one selected statement against other cards in the same phase and cycle. Direct replies follow their original target, including when it was the second copy in a group. Corrections retain explicit replies and are excluded from suggestions. Replies to different targets receive no inferred link. Neither the selector nor a suggestion can reveal a restricted parent.

Branches come from author-selected labels, a disputing source on any original or a trailing question mark. A question mark cannot establish whether an issue remains unresolved. Every shared card is reachable under **All ideas**. Within the selected branch, items keep their order of first appearance. Select **Show more connections** for each additional set of eight. The open round reuses word features as you explore, with no persistent text index.

For a possible link the matcher needs at least two shared terms and binary cosine similarity of at least 0.45. It normalizes word forms, removes common English words and uses a small hand-written vocabulary. It ignores repetition and popularity. The displayed terms are vocabulary labels. Hints flag some changes of sign, direction, amounts and units. These are fallible reading aids. Names, locations, conditions and time periods can change meaning. The system never infers that two accounts are independent or that a statement is true.

A challenged suggestion loses its suggested status in both directions in the current map. Challenges are local component state. Leaving the round, closing the map or reloading resets them. This is separate from a formal objection or moderation appeal. No original, source, approval, vote, publication, turn allocation or Sentinel decision changes. The browser matcher uses no model, network inference service, local storage or embeddings.

## Reproduce the measurements

Run `npm run facilitator:lab`. The deterministic fixture has 100 aliases across five rounds, one statement per alias per round, with 500 originals on 315 exact cards. There are no live participants. The five rounds cover only the first five discussion phases. The exercise does not execute admission, elections or workshop transitions.

| Check | Result | Interpretation |
| --- | ---: | --- |
| Paraphrases linked | 9/10 | One missed reading opportunity |
| Competing claims linked | 10/10 | Readers can compare them. The matcher does not classify them as disputes. |
| Unrelated controls linked | 0/10 | Small curated set |
| Visibility checks | 15/15 | One campaign group, one disputed source and one lone question per round |
| Same-topic district pairs linked | 1,320/1,320 | Easy templates repeated across twelve locations |
| Cross-topic district pairs linked | 56/4,320 | Shared words can suggest an unhelpful connection |

The district comparison covers all unordered pairs among 48 templated reports in each round. It measures agreement with the template labels. The 30 hand-written reference pairs are a separate slice. Other suggestions around these pairs are reported as ungraded. Most possible pairs in the complete map have no reference label. These results are development checks with shared vocabulary, not a blind estimate of performance. No claim about independent humans follows from them.

## Optional local facilitator comparison

With the local llama.cpp server already running on the Mac, use the port it listens on.

```sh
HUMANLAND_LLAMA_PORT=8085 npm run facilitator:lab -- --qwen
```

The CLI accepts only a fixed exercise. It discovers a loaded Qwen model on loopback, preferring 35B. Only the two fictional sentences from each reference pair go into a comparison prompt. Expected labels, aliases, source roles, workshop records, drafts and votes stay out of the prompt. The adapter permits no redirects and caps response size and time. Use a local server you control. Its own logging and forwarding settings are outside HumanLand.

The lab asks for one of PARAPHRASE, DISPUTE, UNRELATED or UNCERTAIN, validates the response and stops making calls after three consecutive failures. Missing and skipped answers remain in the denominator. Binary comparisons count only definite answers and combine paraphrases and disputes as possible links. This is an evaluation of suggestions, with no model training or enforcement. The workshop runs independently of the model.

Before changing the matcher, reserve a fresh set of hard negatives and paraphrases in a different domain. Include shared place names, ambiguous units, exceptions, negation and minority evidence. Compare the current method, a small local embedding model and Qwen on the same examples. Measure missed challenges, unnecessary links and workload separately. No model should decide whether an objection is resolved.
