import { useMemo, useState } from "react";
import { discussionOverview } from "@/lib/discussion-overview";
import type { IdeaInput } from "@/lib/idea-map";
import styles from "./discussion-overview.module.css";

const sections = {
  unanswered: ["No replies", "Which idea could use a different perspective?"],
  sources: ["With sources", "Check what the source actually supports."],
  challenges: ["Challenges", "What evidence could settle the disagreement?"],
  assumptions: ["Assumptions & hypotheses", "What observation would change your mind?"]
};
type Section = keyof typeof sections;

export function DiscussionOverview({items,phase,cycleKey}: {
  items: IdeaInput[]; phase: string; cycleKey: string;
}) {
  const [selected, select] = useState<Section | null>(null);
  const [limit, setLimit] = useState(4);
  const {total, lanes} = useMemo(() => discussionOverview(items, phase, cycleKey), [items, phase, cycleKey]);
  if (!total) return null;
  const active = selected && lanes[selected].length ? selected : null;
  return <section className={styles.overview} aria-label="This round at a glance">
    <strong>This round at a glance</strong>
    <div className={styles.grid}>
      {(Object.keys(sections) as Section[]).map(key => {
        const count = lanes[key].length;
        return <button key={key} type="button" disabled={!count} aria-expanded={active === key}
          onClick={() => { select(active === key ? null : key); setLimit(4); }}>
          <b>{count}</b> {sections[key][0]}
          <span aria-hidden="true" style={{width: (100 * count / total) + "%"}} />
        </button>;
      })}
    </div>
    {active && <div className={styles.detail}>
      <strong>{sections[active][1]}</strong>
      <p>Counts group matching ideas and replies. Categories can overlap. Labels and links are unverified.</p>
      <ul>{lanes[active].slice(0, limit).map(c => <li key={c.id}>
        <a href={"#contribution-" + c.id}>{c.body.length > 100 ? c.body.slice(0, 100) + "…" : c.body}
          {c.revisions.some(r => r.kind === "CORRECTION") && " (corrected)"}</a>
      </li>)}</ul>
      {lanes[active].length > limit && <button type="button" onClick={() => setLimit(limit + 4)}>Show more ideas</button>}
    </div>}
  </section>;
}
