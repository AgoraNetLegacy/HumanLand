import {differences,fields,sections,type Terms} from "@/lib/contract-terms";
import {promptTemplate} from "@/lib/investigations/categories";
import {gamblingTopic} from "@/lib/investigations/gambling";
import {promptValues} from "@/lib/prompt-values";
import {ValueLinks} from "../components/value-links";
import s from "./contracts.module.css";

export function Source({workshopId,version,summary,dissent,nextStep}:{workshopId:string;version:number;summary:string;dissent:string;nextStep:string}){
  return <section className={s.source}>
    <a href={"/public-record/"+encodeURIComponent(workshopId)+"#finding-"+version}>Read workshop finding {version} →</a>
    <p>{summary}</p>
    <p><b>Disagreement and uncertainty</b> · {dissent}</p>
    <p><b>Suggested next step</b> · {nextStep}</p>
  </section>;
}
export function Related({topic}:{topic:string}){
  const question=promptTemplate(topic);
  return <div>
    <a href={"/challenges#"+topic}>{question?.title} →</a>
    {topic===gamblingTopic&&<a href="/challenges/gambling">Check the sources and scenario →</a>}
    <ValueLinks entry={promptValues.get(topic)} why/>
  </div>;
}
export function TermsView({terms}:{terms:Terms}){
  return <div className={s.grid}>
    {sections.map(group=><section className={s.card} key={group.title}>
      <h3>{group.title}</h3>
      <dl>{group.keys.map(key=><div key={key}>
        <dt>{fields[key]}</dt>
        <dd>{key==="reviewOn"?<time dateTime={terms[key]}>{terms[key]}</time>:terms[key]}</dd>
      </div>)}</dl>
    </section>)}
  </div>;
}
export function Compare({before,after,label}:{before:Terms;after:Terms;label:string}){
  const keys=differences(before,after);
  return <details className={s.compare}>
    <summary>{label} · {keys.length} {keys.length===1?"change":"changes"}</summary>
    {!keys.length&&<p>The proposal text is unchanged.</p>}
    {keys.map(k=><section key={k}><h3>{fields[k]}</h3>
      <div className={s.grid}>
        <div className={s.before}><small>Before</small><p>{before[k]}</p></div>
        <div className={s.after}><small>After</small><p>{after[k]}</p></div>
      </div>
    </section>)}
  </details>;
}
