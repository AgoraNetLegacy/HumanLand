"use client";

import {useState} from "react";
import {brief, researchLink, prompts, readSuggestions, type Decision, type Material, type Review, type Suggestions} from "@/lib/issues/research";
import s from "./research-review.module.css";

function Choices({label,value,choose}:{label:string;value?:Decision;choose:(d:Decision)=>void}) {
  return <div className={s.choices} role="group" aria-label={label}>
    <button type="button" aria-pressed={value==="keep"} onClick={()=>choose("keep")}>Keep</button>
    <button type="button" aria-pressed={value==="reject"} onClick={()=>choose("reject")}>Reject</button>
  </div>;
}

const empty:Review = {decisions:{},checked:false};

export default function ResearchReview({material:m, bundled}:{material:Material;bundled:boolean}) {
  const [open,setOpen] = useState(false);
  const [input,setInput] = useState("");
  const [error,setError] = useState(false);
  const [suggestion,setSuggestion] = useState<Suggestions|null>(null);
  const [review,setReview] = useState<Review>(empty);
  const draft = brief(m,suggestion,review);
  const workshop = draft ? researchLink(m,suggestion,review) : "";
  function reset() {
    setInput(""); setError(false); setSuggestion(null); setReview(empty);
  }
  function load() {
    try {
      const next = readSuggestions(input,m);
      reset();
      setSuggestion(next);
    } catch {
      setError(true);
    }
  }
  function save() {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([draft],{type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.download = m.id+"-edition-"+m.version+"-research.txt";
    link.href = url;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className={s.review} data-research="">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>
      {open ? "Close research notes" : "Build a research note"}
    </button>
    {open && <div className={s.body}>
      <h3>Which findings belong in your note?</h3>
      <p>Review edition {m.version} in this tab. Nothing is submitted or published. Download your draft before leaving.</p>
      {bundled && !suggestion && <details>
        <summary>Optional · Review local Qwen suggestions</summary>
        <p>Run this command from the project folder with a local Qwen server. Only the bundled fictional evidence goes to the model. Paste the JSON result below.</p>
        <code>npm --silent run research:local -- {m.id} {m.version}</code>
        <label>Suggestion JSON<textarea autoComplete="off" spellCheck={false} value={input} rows={3}
          onChange={e=>{setInput(e.target.value);setError(false);}}/></label>
        <p>Loading valid suggestions starts a fresh review. The file format cannot authenticate who made them.</p>
        <button type="button" disabled={!input.trim()} onClick={load}>Load suggestions</button>
        {error && <p role="alert">Cannot use these suggestions. Check the edition, source numbers and format. Your review is unchanged.</p>}
      </details>}
      <p role="status">{suggestion ? "AI-assisted review · Decide on every suggested source and question." : "Manual review · AI off"}</p>
      <p><strong>Edition context</strong> · {m.reason}</p>
      <p><strong>Assumption to test</strong> · {m.assumption}</p>
      {suggestion && <div className={s.card}>
        <strong>AI-selected review question</strong>
        <p>{prompts[suggestion.focus]}</p>
        <Choices label="Review question" value={review.focus} choose={focus=>setReview({...review,focus,checked:false})}/>
      </div>}
      {m.sources.map((source,i)=>{
        const n=i+1;
        return <div key={n} className={s.card}>
          <small>S{n} · {source.date}{suggestion?.sources.includes(n) && " · AI suggestion"}</small>
          <h4>{source.title}</h4>
          <p>{source.finding}</p>
          <p><strong>Method</strong> · {source.method}</p>
          <p><strong>Limit</strong> · {source.limit}</p>
          <Choices label={"Source "+n} value={review.decisions[n]} choose={d=>
            setReview({ ...review,checked:false,decisions:{...review.decisions,[n]:d} })}/>
        </div>;
      })}
      <p><strong>Unresolved disagreement</strong> · {m.dissent}</p>
      <p>Keep at least one finding. The latest finding for this edition, its limits and the disagreement always travel with the note.</p>
      <label className={s.confirm}><input type="checkbox" checked={review.checked}
        onChange={e=>setReview({...review,checked:e.target.checked})}/>
        I checked the sources, uncertainty, fairness and attribution.</label>
      {draft && <div className={s.preview}><strong>Draft preview</strong><p>{draft}</p></div>}
      {workshop && <div><a className={s.discuss} href={workshop}>Discuss this note →</a>
        <p>Choose a private workshop and preview the note before adding it. The link includes your source choices. Nothing is posted.</p></div>}
      <div className={s.choices}>
        <button type="button" disabled={!draft} onClick={save}>Download research note</button>
        <button type="button" onClick={reset}>Reset to manual review</button>
      </div>
    </div>}
  </div>;
}
