"use client";
import {useState} from "react";
import type {openCorrection} from "@/lib/correction-requests";
import {useControls} from "./controls";
import s from "./inbox.module.css";

const choices:Record<string,string>={REVISIT:"Revisit the conclusion",STANDS:"Conclusion stands",DISPUTED:"Leave disputed"};
type Review=NonNullable<Awaited<ReturnType<typeof openCorrection>>>;
export default function CorrectionCard({review,handle}:{review:Review;handle:string}){
  const [decision,choose]=useState("");
  const [reason,explain]=useState("");
  const {act,disabled,status}=useControls(handle);
  const {before,after,project,answer}=review;
  return <section className={s.wrap} aria-label="Private correction review">
    <div className={s.card}>
      <strong>Private review · {handle}</strong>
      <h2>{review.label}</h2>
      <p>{review.title}</p>
      <p><strong>Reason for correction</strong> · {after.changeNote}</p>
      {[before,after].map(f=><div key={f.version}>
        <h3>Finding {f.version} · {f===before?"Earlier":"Corrected"}</h3>
        <p>{f.summary}</p>
        <p><strong>Dissent</strong> · {f.dissent}</p>
        <p><strong>Next step</strong> · {f.nextStep}</p>
      </div>)}
      {project&&<div className={s.note}>
        <h3>{project.institution} · Project {project.version}</h3>
        <p>This version used finding {before.version}. Check whether its evidence or target needs revision.</p>
        {review.forecastHref&&<a href={review.forecastHref}>Revisit your private forecast</a>}
        <p>{project.ruleChange}</p><p>{project.evidence}</p>
        <p>{project.metric} · Target {project.target}</p>
      </div>}
      <a href={review.href} referrerPolicy="no-referrer">Compare the public findings</a>
      <p>Only you can see your assessment in the Inbox. It cannot change a publication, approve a project or grant consent. Use fictional details only.</p>
      {answer?<div className={s.note}><strong>{choices[answer.decision]}</strong><p>{answer.reason}</p></div>:<>
        <label>Your decision
          <select value={decision} disabled={disabled} onChange={e=>choose(e.target.value)}>
            <option value="">Choose an assessment</option>
            {Object.entries(choices).map(([key,value])=><option key={key} value={key}>{value}</option>)}
          </select>
        </label>
        <label>Why did you decide this?
          <textarea value={reason} maxLength={500} rows={3} disabled={disabled} spellCheck={false}
            autoComplete="off" onChange={e=>explain(e.target.value)}/>
        </label>
        <p>One assessment per revision. You cannot edit it after saving.</p>
        <div className={s.buttons}><button disabled={disabled||!decision||!reason.trim()} onClick={()=>
          act("assess-correction",review.key,"Private assessment recorded.",undefined,{decision,reason})}>Save private assessment</button></div>
      </>}
      {status}
    </div>
  </section>;
}
