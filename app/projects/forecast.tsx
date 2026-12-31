"use client";
import type {ProjectEditor} from "@/lib/institution-projects";
import s from "./projects.module.css";

const comparisons:Record<string,string>={EXACT:"Exactly",AT_LEAST:"At least",AT_MOST:"At most"};
export function Forecast({state,send}:{state:ProjectEditor;send:(action:string,extra:Record<string,unknown>)=>void}){
  const {draft,forecast:f,forecastOpen,source}=state;
  const plan=f?.plan??draft;
  if(!plan||(!f&&!forecastOpen))return null;
  return <section id="forecast" aria-label="Private forecast" className={s.card}>
    <small>Private · Optional · Finding {plan.sourceVersion}</small>
    <h2>{f?"Your original forecast":"What do you expect to happen?"}</h2>
    <p><strong>{plan.metric}</strong> · Project target {plan.direction==="MIN"?"at least":"at most"} {plan.target}</p>
    <p>Compare your prediction with the first published result by the end of {plan.reviewOn} UTC. A change of plan before that result, a missing result or a late result leaves the forecast inconclusive.</p>
    {f?<>
      <p><strong>{comparisons[f.rule]} {f.prediction} · {f.confidence}% confidence</strong></p>
      <p>{f.rationale}</p>
      <p>Recorded {f.createdAt.toISOString().slice(0,16).replace("T"," ")} UTC</p>
      <p className={s.warning}><strong>{f.outcome}</strong>{f.dispute?" · Disputed":""}</p>
      {(!f.plan.publishedAt)&&<p>Discarding or replacing this unpublished plan removes its forecast.</p>}
      {(source.invalidatedAt||plan.sourceVersion!==source.version)&&<p>The source finding changed or reopened. Recheck your assumptions.</p>}
      {f.updates.map((u,i)=><div key={u.version}>
        <h3>Version {u.version} · {u.kind==="RESULT"?"Result":"Correction"}</h3>
        <p>{u.metric} · {u.observed??"No observation"} · Published {u.publishedAt?.toISOString().slice(0,10)}</p>
        {u.changeNote&&<p>{u.changeNote}</p>}
        {i>0&&<small>Later revision · Original outcome preserved</small>}
      </div>)}
      {f.dispute?<p><strong>Your dispute</strong> · {f.dispute}</p>:f.plan.publishedAt&&!source.invalidatedAt&&f.outcome!=="Awaiting result"&&
        <details><summary>Dispute this outcome</summary>
          <p>Your private reason stays alongside the original comparison. You can record one dispute.</p>
          <form onSubmit={e=>{e.preventDefault();send("dispute-forecast",{dispute:new FormData(e.currentTarget).get("dispute")});}}>
            <label>Why is the comparison in doubt?<textarea name="dispute" required maxLength={600} spellCheck={false}/></label>
            <button>Record private dispute</button>
          </form>
        </details>}
    </>:<details>
      <summary>Make a private forecast</summary>
      <p>Use the same units as the project. This prediction locks when saved. It gives no voting advantage and does not approve the plan. Replacing or discarding the unpublished draft removes its forecasts.</p>
      <form autoComplete="off" onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        send("forecast",{prediction:data.get("prediction"),rule:data.get("rule"),
          confidence:Number(data.get("confidence")),rationale:data.get("rationale")});
      }}>
        <label>Resolution rule<select name="rule" required defaultValue="">
          <option value="" disabled>Choose a comparison</option>
          {Object.entries(comparisons).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select></label>
        <label>Predicted value<input name="prediction" type="text" inputMode="decimal" maxLength={14} required/></label>
        <label>Confidence in this prediction (%)<input name="confidence" type="number" min={0} max={100} step={1} required/></label>
        <label>Forecast rationale<textarea name="rationale" rows={3} maxLength={600} required spellCheck={false}/></label>
        <button className={s.primary}>Lock private forecast</button>
      </form>
    </details>}
  </section>;
}
