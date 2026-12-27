"use client";
import {useState} from "react";
import {compareCounts,type Inquiry} from "@/lib/investigations/topics";
import s from "../shared.module.css";

export function Compare({item}:{item:Inquiry}) {
  const [a,b,total]=item.counts;
  const [value,setValue]=useState(b);
  const result=compareCounts(a,value,total);
  if(!result)return null;
  return <section className={s.tool} aria-label="Compare scenarios">
    <small>What if? · Invented counts</small>
    <h2>{item.measure}</h2>
    <p>Compare two scenarios for the same group of {total}. Change the second count to see how much difference it would make.</p>
    {([["Starting point",a],["What if",value]] as const).map(([name,n])=><div key={name}>
      <div className={s.line}><strong>{name}</strong><span>{n} of {total}</span></div>
      <div className={s.track}><div style={{width:n*100/total+"%"}}/></div>
    </div>)}
    <label>Change the second count<input type="range" min={0} max={total} value={value}
      onChange={e=>setValue(e.currentTarget.valueAsNumber)}/></label>
    <p role="status">{result.change===0?"No change":Math.abs(result.change)+(result.change>0?" more":" fewer")+" out of "+total}
      {" · "}{Number(result.percentagePoints.toFixed(1))} percentage points</p>
    <button type="button" onClick={()=>setValue(b)}>Reset comparison</button>
    <details><summary>Check the method</summary>
      <p>Subtract {a} from the second count, divide by {total} and multiply by 100. Only the displayed percentage difference is rounded.</p>
      <p>HumanLand supplied both example counts. No measurements were collected. Moving the slider cannot establish that either proposal works.</p>
    </details>
  </section>;
}

// Keep the assessment private. No automatic source score or group verdict.
export function TraceReports({item}:{item:Inquiry}) {
  const [choice,choose]=useState("");
  return <details>
    <summary>Practice checking two reports</summary>
    <p>Report A counts “{item.measure.toLowerCase()}” from a fictional register. Report B quotes A and adds an interview about that count.</p>
    <label>How many separate counts support the figure?
      <select value={choice} onChange={event=>choose(event.target.value)}>
        <option value="">Choose an answer</option>
        <option value="one">One count</option>
        <option value="two">Two counts</option>
      </select>
    </label>
    <div role="status">{choice&&<p>{choice==="one"?"Yes.":"Check the origin again."} Both reports use the same count. An interview adds context. Look for a separate measurement of the same group and period.</p>}</div>
  </details>;
}
