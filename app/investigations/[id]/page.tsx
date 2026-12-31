import {ValueLinks} from "@/app/components/value-links";
import {inquiryValues} from "@/lib/values";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {connections,inquiry} from "@/lib/investigations/topics";
import {sampleCard} from "@/lib/investigations/housing";
import {PHASES} from "@/lib/discussion-steps";
import {WorkspaceFrame} from "../../components/navigation";
import {readerAccount} from "../../components/reader-account";
import {Compare,TraceReports} from "./compare";
import s from "../shared.module.css";

export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}) {
  if(!demoEnabled())notFound();
  const item=inquiry((await params).id);
  if(!item)notFound();
  const prompts=[item.question,"What local evidence could measure this? "+item.measure,item.hypothesis,
    item.challenge,item.proposal+" "+item.alternative,
    "Who could run a small trial? What would make you stop? "+item.tradeoff,
    "Record the result, unresolved objections and a date to check again. Ask permission before sharing."];
  const rent=item.id==="housing"&&sampleCard();
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES" account={await readerAccount()}>
    <main className={"content product-content "+s.reader}>
      <a href="/challenges#topics">← Browse categories</a>
      <header><small>{item.topic} · Fictional investigation</small>
        <h1>{item.question}</h1>
        <ValueLinks entry={inquiryValues[item.id]} why/>
        <p>Start with {item.group.toLowerCase()}. Pick one community in Canada or the US and one period to examine.</p>
        <a href="#links">Explore connections ↓</a> · <a href="#discussion">Work together ↓</a>
      </header>
      <div className={s.split}>
        <div>
          <section className={s.box}>
            <small>Evidence needed</small>
            <h2>What would count as progress?</h2>
            <p>{item.measure}.</p>
            <p><strong>What this misses</strong> · {item.limit}</p>
            <p>No local observations yet. Find an original record, its date and the people it covers. Check whether other reports repeat that record.</p>
            <TraceReports key={item.id} item={item}/>
            {rent&&<a href={rent.href}>Try the separate rent calculator →</a>}
            {item.id==="government"&&<a href="/challenges/HL-GOVERNANCE-0001">Inspect the fictional reporting audit →</a>}
            {item.id==="work"&&<a href="/challenges/HL-HOUSING-0001">Compare late shift connections →</a>}
          </section>
          <section className={s.box}>
            <small>Possible alternatives</small>
            <h2>Which would you test?</h2>
            <ol><li>{item.proposal}</li><li>{item.alternative}</li></ol>
            <p><strong>Trade-off</strong> · {item.tradeoff}</p>
          </section>
        </div>
        <Compare key={item.id} item={item}/>
      </div>
      <section id="links" className={s.index}>
        <small>Connections · Hypotheses to test</small><h2>What else could affect the outcome?</h2>
        <div className={s.grid}>{connections(item).map(edge=>{
          const target=inquiry(edge.related)!;
          const other=edge===item?target:edge;
          return <div className={s.box} key={edge.id}>
            <strong>{edge.topic} → {target.topic}</strong>
            <p>{edge.hypothesis}</p>
            <details><summary>How could we check?</summary><p>{edge.challenge}</p></details>
            <a href={"/investigations/"+other.id}>Explore {other.topic.toLowerCase()} →</a>
          </div>;
        })}</div>
      </section>
      <section className={s.box} id="discussion">
        <small>Find common ground</small>
        <h2>What outcome could you agree on?</h2>
        <p>Write independently before comparing proposals. Identify a benefit and a concern. Leave disagreements visible, even when people want the same outcome.</p>
        <details><summary>Preview the seven workshop steps</summary>
          <ol>{PHASES.map((phase,i)=><li key={phase}><strong>{phase}</strong> · {prompts[i]}</li>)}</ol>
        </details>
        <p>Members can edit a private starting draft. Only the example prompts carry over. Nothing is posted or created until you choose.</p>
        <a className="primary" href={"/account-workshops?topic="+item.id}>Prepare a workshop →</a>
      </section>
    </main>
  </WorkspaceFrame>;
}
