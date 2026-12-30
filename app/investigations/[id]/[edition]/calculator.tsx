"use client";

import {useEffect, useState} from "react";
import {Figure} from "@/app/components/figure";
import type {RentInputs} from "@/lib/investigations/housing";
import {calculate, fields, startingValues} from "@/lib/investigations/rent-calculation";
import s from "./housing.module.css";

const amount = new Intl.NumberFormat("en-CA", {
  style: "currency", currency: "CAD", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const money = (n: number) => amount.format(n);
function summary(gap: number) {
  if (gap === 0) return "Exactly at the benchmark";
  const magnitude = Math.abs(gap);
  return (magnitude < 0.005 ? "Less than $0.01" : money(magnitude)) + (gap > 0 ? " above" : " below");
}

export function Calculator({initial}: {initial: RentInputs}) {
  const original = startingValues(initial);
  const baseline = calculate(original).result!;
  const [draft, setDraft] = useState(original);
  const {errors, result} = calculate(draft);

  // A browser may restore the previous document without remounting React.
  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setDraft(startingValues(initial));
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [initial]);

  const upper = result && Math.max(result.inputs.rent, result.benchmark, 1);
  return <section className={s.tool} aria-label="Rent calculator" id="calculator" tabIndex={-1}>
    <div className={s.controls}>
      <div className={s.row}>
        <h2>Try a change</h2>
        <button type="button" onClick={() => setDraft(original)}>Reset example</button>
      </div>
      <p id="scope">Both earners work the same schedule. Use fictional values only.</p>
      {result && <a className={s.quickResult} href="#monthly-result">
        {summary(result.gap)}{result.gap !== 0 ? " the benchmark" : ""} · See comparison ↓
      </a>}
      {fields.map(({key, label, unit}) => {
        const inputId = "rent-"+key;
        return <div key={key} className={s.field}>
          <label htmlFor={inputId}>{label}
            <small>Starting value · {original[key]} {unit}</small>
          </label>
          <div>
            <input id={inputId} type="text" inputMode={key==="weeks"?"numeric":"decimal"}
              autoComplete="off" spellCheck={false} maxLength={12}
              value={draft[key]} aria-invalid={!!errors[key]}
              aria-describedby={errors[key]?inputId+"-error":"scope"}
              onChange={event => setDraft({...draft,[key]:event.target.value})}/>
            <span aria-hidden="true">{unit}</span>
          </div>
          {errors[key] && <small className={s.error} id={inputId+"-error"}>{errors[key]}</small>}
        </div>;
      })}
      <p className={s.private}>Changes stay on this page. A shared link opens the original example.</p>
    </div>

    <div className={s.result} id="monthly-result" tabIndex={-1}>
      <span className={s.tag}>Monthly comparison · CAD</span>
      <div role="status" aria-atomic="true">
        {result ? <>
          <h2>{summary(result.gap)}</h2>
          <p>The benchmark is {result.inputs.percent}% of gross household pay.</p>
          <p>{result.share === null ? "With no income, the rent share is undefined." :
            "Rent takes "+result.share.toLocaleString("en-CA",{maximumFractionDigits:1})+"% of gross pay."}</p>
        </> : <h2>Check the highlighted values</h2>}
      </div>
      {result && upper && <>
        <div className={s.bars}>
          <div className={s.row}><strong>Rent</strong><strong>{money(result.inputs.rent)}</strong></div>
          <div className={s.track} aria-hidden="true"><div style={{width:100*result.inputs.rent/upper+"%"}}/></div>
          <div className={s.row}><strong>Benchmark</strong><strong>{money(result.benchmark)}</strong></div>
          <div className={s.track} aria-hidden="true"><div style={{width:100*result.benchmark/upper+"%"}}/></div>
        </div>
        <p className={s.baseline}>Original example · {summary(baseline.gap)} at {initial.percent}%</p>
        <details>
          <summary>Show the calculation</summary>
          <dl className={s.math}>
            <dt>Annual pay before tax</dt>
            <dd>2 × {money(result.inputs.wage)} × {result.inputs.hours} hours × {result.inputs.weeks} weeks = <Figure value={result.annual} unit="CAD"/></dd>
            <dt>Monthly pay</dt>
            <dd>Annual pay ÷ 12 = <Figure value={result.monthly} unit="CAD"/></dd>
            <dt>Monthly benchmark</dt>
            <dd>Monthly pay × {result.inputs.percent}% = <Figure value={result.benchmark} unit="CAD"/></dd>
            <dt>Monthly gap</dt>
            <dd>Rent minus the monthly benchmark = <Figure value={result.gap} unit="CAD"/></dd>
          </dl>
          <p>Only the displayed amounts are rounded. Rent share is rent divided by monthly pay, expressed as a percentage.</p>
        </details>
      </>}
      <p className={s.limit}>This comparison leaves out utilities, transport, taxes and other expenses. The benchmark is adjustable.</p>
    </div>
  </section>;
}

export function PrivateQuestion({edition}: {edition: number}) {
  const [question, setQuestion] = useState("");
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {if (event.persisted) setQuestion("");};
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  function download() {
    if (!question.trim()) return;
    const text = "HumanLand · Fictional rent exercise · Edition "+edition+"\n\nMy question\n"+question.trim()+"\n";
    const url = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "HumanLand-rent-question.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <details className={s.note}>
    <summary>Keep a question for later</summary>
    <label htmlFor="private-question">What would you ask someone reviewing this example?</label>
    <p id="note-privacy">Use fictional details. Nothing is posted. Download saves your words and the edition on this device. Calculator entries are excluded. Leaving this page clears the draft.</p>
    <textarea id="private-question" aria-describedby="note-privacy" maxLength={500} rows={3} value={question}
      autoComplete="off" spellCheck={false} onChange={event=>setQuestion(event.target.value)}
      placeholder="Would a cheaper home still cost less after the commute?"/>
    <div>
      <button type="button" className="primary" onClick={download} disabled={!question.trim()}>Download my question</button>
      <button type="button" onClick={()=>setQuestion("")}>Clear note</button>
    </div>
  </details>;
}
