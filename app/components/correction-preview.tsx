"use client";

import {useState} from "react";
import type {Examination} from "../../lib/claim-examination";
import s from "./claim-examination.module.css";

type Impact=Examination["impact"];
type Row=Impact["checks"][number]["affected"][number];

function Review({row}:{row:Row}){
  const [choice,choose]=useState("");
  const [reason,explain]=useState("");
  const [saved,save]=useState(false);
  // A new projection invalidates any earlier local response, even if another
  // author has exactly the same wording and now occupies the same position.
  const [previous,remember]=useState(row);
  if(previous!==row){remember(row);choose("");explain("");save(false);}
  return <details>
    <summary>{row.selected?"Selected group":"Other contribution"} · Wording {row.wording} · {row.corrections} author corrections</summary>
    {row.reasons.map(reason=><p key={reason}><strong>Depends on this number</strong> · {reason}</p>)}
    <p className={s.words}>{row.text}</p>
    {row.corrections>0&&<p>Check the author's correction history before drawing a conclusion.</p>}
    {saved?<div className={s.traceStatus}>
      <p role="status">{choice} · {reason.trim()}</p>
      <button type="button" onClick={()=>{save(false);choose("");explain("");}}>Clear private review</button>
    </div>:<div className={s.traceForm}>
      <label>Your assessment
        <select value={choice} onChange={e=>choose(e.target.value)}>
          <option value="">Choose a response</option>
          <option>Revisit the conclusion</option>
          <option>Conclusion stands</option>
          <option>Leave disputed</option>
        </select>
      </label>
      <label>Reason for your assessment
        <textarea maxLength={240} rows={2} value={reason} onChange={e=>explain(e.target.value)} spellCheck={false} autoComplete="off"/>
      </label>
      <button type="button" disabled={!choice||!reason.trim()} onClick={()=>save(true)}>Keep in this view</button>
    </div>}
  </details>;
}

export function CorrectionPreview({impact}:{impact:Impact}){
  const {unmatched,checks,background}=impact;
  if(!unmatched&&!checks.length&&!background.length)return null;
  return <section aria-label="Correction impact" className={s.card}>
    <h3>What needs another look?</h3>
    <p>Only explicit dependencies in this visible round are checked against the fictional editions loaded in this view. Your assessment clears when the reader closes. No messages are sent.</p>
    {unmatched&&<p className={s.warning}>Measurement unavailable or citation changed. Check the cited edition and wording.</p>}
    {background.map(title=><p key={title}>Background only · {title}</p>)}
    {checks.map(({measurement:m,affected})=>{
      const path="/challenges/"+m.issue+"?edition=";
      return <div key={m.title} role="group" aria-label={m.title}>
        <p><strong>{m.title}</strong></p>
        {m.correction?<div className={affected.length?s.tracePath:s.traceStatus}>
          <strong>{m.status} · Edition {m.correction.edition}</strong>
          <p>{m.correction.reason}</p>
          {affected.length>0&&<p>{m.value} → {m.correction.measure[m.field]} {m.unit}</p>}
        </div>:<p>No comparable next correction is available in this view.</p>}
        <a href={path+m.edition} target="_blank" rel="noreferrer">Cited edition {m.edition}</a>
        {m.correction&&m.correction.edition!==m.latest&&<> · <a href={path+m.correction.edition} target="_blank" rel="noreferrer">Correction {m.correction.edition}</a></>}
        {" · "}<a href={path+m.latest} target="_blank" rel="noreferrer">Latest loaded edition {m.latest}</a>
        {affected.length>0&&<p><strong>{affected.length} visible {affected.length===1?"revision":"revisions"} to review</strong></p>}
        {affected.map((row,i)=><Review key={i} row={row}/>)}
      </div>;
    })}
  </section>;
}
