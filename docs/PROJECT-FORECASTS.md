# Forecasts before a project begins

A library wants at least 100 Monday visits. You expect at least 120 and give that prediction a 70% chance. The first published result reports 110 visits. The library achieved its target. Your prediction missed.

A later recount finds 123 visits. HumanLand shows the recount beside the original outcome. You can explain why you dispute the original comparison without erasing it.

## Try it in the fictional passkey lab

Start the updated demo with `npm run demo`. Use fictional data. Open [Projects](http://localhost:3000/projects) as a member of a workshop with a published finding.

1. Have the facilitator prepare the first project plan. Include units in the metric and choose a future review date. Keep the draft open for review.
2. Open **Make a private forecast**. Choose **At least**, enter **120** visits, set confidence to **70** and explain your reasoning. Confidence describes the chance you assign to that comparison holding.
3. Choose **Lock private forecast**. A retry with identical values is safe. The saved prediction cannot be edited. Any participant can skip forecasting and still take part in project decisions.
4. Approve the project separately. Once all members approve, the facilitator can publish it. Publication closes forecasting. A result draft stays outside the comparison until the normal review and publication process finishes.
5. Publish a result of **110** before the deadline. Look for **Missed** in the private workspace. Publish a correction of **123**. Check that the original comparison remains visible. Use **Dispute this outcome** to record one private explanation.

## How comparison works

The exact initial plan supplies the measurement, units, target and deadline. Scores use the participant's own comparison with the observed number. **At least** and **At most** include equality. **Exactly** compares numeric values, so 0 and 0.000 agree.

| Situation | What the reader sees |
| --- | --- |
| Unpublished initial plan | Awaiting publication until the deadline |
| Plan published, no published result yet | Awaiting result until the deadline |
| Version 2 reports a comparable result on time | Matched or Missed |
| Result absent at the deadline, published late or preceded by a plan correction | Inconclusive |
| Subsequent correction or result | Additional history alongside the original outcome |
| Participant disputes a comparison | The original outcome, dispute marker and reason |

The cutoff is the earlier of plan publication and the end of its review date in UTC. The same date is the last day for publishing a result. The app compares publication timestamps. It cannot verify when a real experiment began or when somebody learned the outcome. Refresh after a deadline to see the updated status.

## Privacy and limitations

- The forecast belongs to the member and the exact draft. Replacing or discarding that unpublished draft removes its forecasts. A replacement needs a fresh prediction. Published plans retain the prediction and any dispute across later revisions.
- The project workspace shows only your forecast. Public history, other members' views and approval records exclude it. The local database operator can read the stored values. Forecasts grant no rewards, influence or additional votes.
- If the source finding changes, the workspace warns you. A qualifying [private project correction review](CORRECTION-REVIEWS.md) links back to your forecast when it used that exact finding. This adds no subscription or extra notification.
- A dispute is a private explanation. It does not change the project, start a public appeal or automatically reopen discussion. [Institutional responses](INSTITUTIONAL-RESPONSES.md) use a separate approval process after publication of the result.

[Comparison code](../lib/project-forecast.ts) · [Database and comparison tests](../tests/project-forecast.test.ts) · [Browser exercise](../scripts/test-passkey-browser.mjs)
