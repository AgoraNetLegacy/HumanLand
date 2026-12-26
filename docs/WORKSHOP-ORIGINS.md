# Where did this claim come from?

Twenty articles can all quote the same measurement. If the measurement was wrong, all twenty can repeat the error. The workshop reader lets you test that possibility before deciding how much weight to give the claim.

## Try the Water example

1. Open the [reasoning lab](http://localhost:3000/labs/reasoning) and choose **Challenges**. Under **Explore a statement**, select “Only private operators can deliver clean water.” Open **Examine this claim** and expand **Trace a citation**.
2. One URL appears 26 times with the selected wording and 38 times across the visible round. The 38 include those 26. Across the round, contributors used the URL 31 times for support, three times to challenge and four times for context. Each role refers to the contributor's own statement.
3. Choose **This reports an original observation**, explain your assumption and select **Test this link**. The reader counts one hypothesis. It has no way to verify the website.
4. Give a reason to dispute that link. The path stops there and the original explanation stays visible. Restore the link or reset the exercise.

In a workshop with multiple citations, select another visible publication as the proposed source. Follow the link to inspect its own source. A loop or a disputed step leaves the path unresolved. The summary starts from citations in the selected wording. Other references help you compare paths across the round.

## What the reader can establish

- Identical URLs share a row. Different URLs can still draw on one record. The reader never certifies independence.
- For [research notes](RESEARCH-NOTES.md), the reader rebuilds the entire note from a bundled fictional edition and compares the text. Only explicitly retained excerpts count. An inherited record keeps its issue and source position across editions.
- A match identifies a record in the bundled catalogue. Anyone can paste that text. It proves neither authorship nor the truth of a statement. An altered or unsupported note may remain unmatched or go unrecognized.
- The [claim reader](../lib/claim-examination.ts) filters the round by visibility, phase and cycle before [tracing](../lib/issues/workshop-origins.ts). Reopening with narrower access recomputes the paths. This does not retract information already shown.
- No external sites are contacted by the tracer. Proposals and disputes stay in the open reader and disappear when it closes. They cannot change a contribution, endorsement, vote or decision.

## Review before sharing disputes

Ask a fresh reader to explain why 38 citations can still leave the origin unknown. Repeat with keyboard navigation and a screen reader. Before saving shared disputes, define who can record, resolve and appeal them, how visibility is checked again and when the record expires.

[Workshop regression tests](../tests/workshop-origins.test.ts) · [Source graph tests](../tests/source-provenance.test.ts) · [Review status](REVIEW-STATUS.md)
