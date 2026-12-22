import { PHASES, PHASE_OBJECTIVES } from "@/lib/discussion-steps";

export function PhasePath({ current, completed=[] }: {current?:string|null; completed?:string[]}) {
  const finished=PHASES.every(p=>completed.includes(p));
  const overview=current===undefined&&!completed.length;
  return <section className="journey-card product-phase-path" aria-label="The discussion path">
    <div className="card-kicker">THE DISCUSSION PATH</div>
    <h3>{finished?"All seven phases reviewed":"Seven steps, one shared problem"}</h3>
    <ol className="product-steps">
      {PHASES.map((phase,index)=>{
        const done=completed.includes(phase),active=current===phase&&!done;
        return <li key={phase} className={active?"current":done?"complete":""} aria-current={active?"step":undefined}>
          <span className="phase-number" aria-hidden="true">{done?"✓":index+1}</span>
          <div><strong>{phase}</strong>{active&&<p>{PHASE_OBJECTIVES[phase]}</p>}{!overview&&<span className="sr-only">{done?"Completed":active?"Current phase":"Not yet completed"}</span>}</div>
        </li>;
      })}
    </ol>
  </section>;
}
