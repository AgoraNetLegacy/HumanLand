"use client";

import {useState} from "react";
import {gateResult, waterNote, type WaterEvidence} from "@/lib/issues/water-note";
import s from "./water-tour.module.css";

export default function WaterNote({e}: {e: WaterEvidence}) {
  const [answer, setAnswer] = useState("");
  const [restored, setRestored] = useState(0);
  const [question, setQuestion] = useState("");
  const {reached, short} = gateResult(e, restored);
  const draft = waterNote(e, restored, question);
  function download() {
    if (!draft) return;
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([draft], {type: "text/plain;charset=utf-8"}));
    link.href = url;
    link.download = "Alder-Bay-question.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <details className={s.note} data-water-note="">
    <summary>Draft a question for the water board</summary>
    <div className={s.steps}>
      <label>1. Why did the shortfall grow?
        <select value={answer} onChange={event => setAnswer(event.target.value)}>
          <option value="">Choose an explanation</option>
          <option value="target">The board raised the target</option>
          <option value="gate">A gate blocked mapped routes</option>
          <option value="taps">The board removed two taps</option>
        </select>
      </label>
      <div role="status">{answer && <>
        {answer === "gate" ? "Yes. " : answer === "target" ?
          "The target stayed the same. " : "The audit found a problem with the paths. "}
        The locked gate ruled out {e.lost} routes. The count fell from {e.mapped} to {e.audited},
        leaving {e.target - e.audited} homes short of the target of {e.target}.
      </>}</div>
      <label>2. If the gate reopened, how many routes would qualify again?
        <input type="range" min={0} max={e.lost} step={1} value={restored}
          aria-valuetext={restored+" of "+e.lost+" routes"}
          onChange={event => setRestored(event.target.valueAsNumber)}/>
      </label>
      <div className={s.scenario} aria-live="polite" aria-atomic="true">
        <strong>{restored} of {e.lost} routes restored</strong>
        <div>{reached} homes would qualify · {short} short of {e.target}</div>
        {restored === e.lost ? "Even the best case needs another change." : "Try restoring every route."}
      </div>
      <label htmlFor="water-question">3. What should the board check next?</label>
      <div id="water-limit">{e.limit} Whose experience might change the result?</div>
      <textarea id="water-question" aria-describedby="water-limit water-privacy" rows={3}
        maxLength={400} value={question} onChange={event => setQuestion(event.target.value)}
        placeholder="Would the route still take ten minutes with a full water container?"
        autoComplete="off" spellCheck={false}/>
      <small id="water-privacy">Use fictional details only. Nothing is posted. Download your draft before leaving this page.</small>
      {draft && <details><summary>Preview discussion draft</summary>
        <div className={s.preview}>{draft}</div>
      </details>}
      <div className={s.actions}>
        <button type="button" disabled={!draft} onClick={download}>Download draft (.txt)</button>
        <button type="button" onClick={() => {setAnswer(""); setRestored(0); setQuestion("");}}>Clear exercise</button>
      </div>
    </div>
  </details>;
}
