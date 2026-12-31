import { useMemo } from "react";
import { summarizeFindings } from "@/lib/finding-summary";
import type { Workshop } from "./panel";
import styles from "./finding-summary.module.css";

export function FindingSummary({current}: {current: Workshop}) {
  const {rows, approved, pending, open, preserved} = useMemo(
    () => summarizeFindings(current.reviews, current.contributions),
    [current.reviews, current.contributions]
  );
  if (!current.reviews.length) return null;
  const reopened = current.reopenings.at(-1);
  const revisit = reopened && !rows.some(r => r.review.phase === reopened.phase) ? reopened : null;
  const followUp = rows.find(r => r.checks.length);
  const objection = open[0] ?? preserved[0];
  return <section className={styles.card} aria-label="Workshop findings">
    <h3>Workshop findings</h3>
    <p>Approval means another participant reviewed the finding. People may still disagree.</p>
    <dl>
      <div>
        <dt>Approved findings · {approved.length}</dt>
        <dd>{approved.length ? <><strong>{approved[0].phase}</strong> · {approved[0].summary}</> : "No current finding has been approved."}</dd>
      </div>
      <div>
        <dt>Disagreement · {open.length} open · {preserved.length} preserved</dt>
        <dd>{objection ? <>{open.length ? "Open" : "Preserved"} objection · {objection.body}</> :
          rows.length ? <>Latest review note · {rows[0].review.dissent}</> : "No current objections."}</dd>
      </div>
      <div>
        <dt>What to investigate</dt>
        <dd>{revisit ? <>Revisit {revisit.phase} · {revisit.reason}</> :
          followUp ? <>{followUp.review.phase} · {followUp.checks[0]}</> :
          pending ? "Compare the proposed finding with its references before approval." :
          "Check the evidence and uncertainties in each phase before relying on a finding."}</dd>
      </div>
    </dl>
    {pending && <p className={styles.pending}><a href="#pending-review">Awaiting review</a> · {pending.summary}</p>}
    {rows.length > 0 && <details>
      <summary>Explore findings by phase</summary>
      {rows.map(({review:r,checks}) => <div key={r.id} className={styles.phase}>
        <strong>{r.phase} · {r.status === "APPROVED" ? "Approved" : "Proposed"}</strong>
        <p>{r.summary}</p>
        <p><b>Disagreement or uncertainty</b> · {r.dissent}</p>
        {r.challenges.map(c => <p key={c.id}><b>{c.status === "OPEN" ? "Open" : c.status === "PRESERVED" ? "Preserved" : "Answered"} objection</b> · {c.body}
          {c.resolution && <><br/>Response recorded · {c.resolution}</>}</p>)}
        {checks.length > 0 && <ul>{checks.map(check => <li key={check}>{check}</li>)}</ul>}
        <a href={r.status === "PENDING" ? "#pending-review" : "#phase-record-"+r.id}>View review and references</a>
      </div>)}
    </details>}
  </section>;
}
