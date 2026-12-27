"use client";

import {useState} from "react";
import {brief, findSources, objections, researchHandoff, prompts, readSuggestions, type Decision, type Material, type Review, type Suggestions} from "@/lib/issues/research";
import s from "./research-review.module.css";

function Choices({label,value,choose}:{label:string;value?:Decision;choose:(d:Decision)=>void}) {
  return <div className={s.choices} role="group" aria-label={label}>
    <button type="button" aria-pressed={value==="keep"} onClick={()=>choose("keep")}>Keep</button>
    <button type="button" aria-pressed={value==="reject"} onClick={()=>choose("reject")}>Reject</button>
  </div>;
}

function Evidence({material:m,n}:{material:Material;n:number}) {
  const source=m.sources[n-1];
  return <>
    <h4>{source.title}</h4>
    <p>{source.finding}</p>
    <p><strong>Method</strong> · {source.method}</p>
    <p><strong>Limit</strong> · {source.limit}</p>
  </>;
}

const empty:Review = {decisions:{},checked:false};

export default function ResearchReview({material:m, bundled, milestones}:{material:Material;bundled:boolean;milestones:{n:number;kind:string}[]}) {
  const [open,setOpen] = useState(false);
  const [input,setInput] = useState("");
  const [error,setError] = useState(false);
  const [suggestion,setSuggestion] = useState<Suggestions|null>(null);
  const [review,setReview] = useState<Review>(empty);
  const [query,setQuery] = useState("");
  const [pair,setPair] = useState<number[]>([]);
  const hits=findSources(m,query);
  const omitted = suggestion ? milestones.filter(({n})=>!suggestion.sources.includes(n)) : [];
  const draft = brief(m,suggestion,review);
  const workshop = draft ? researchHandoff(m,suggestion,review) : null;
  function reset() {
    setQuery(""); setPair([]); setInput(""); setError(false); setSuggestion(null); setReview(empty);
  }
  function load() {
    try {
      const next = readSuggestions(input,m);
      reset();
      setSuggestion(next);
      setPair(next.sources.slice(0,2));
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
        <p>For a closer look, add <code>compare</code> (two sources required) or <code>challenge</code> to the command. To search by question, add <code>access</code>, <code>timing</code> or <code>evidence</code>. Leave out any personal text.</p>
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
        <small>{m.id} · Edition {m.version} · {suggestion.sources.map(n=>"S"+n).join(", ")}</small>
        <p>A suggested source may leave the question unanswered. Check its method and limits. You can reject every suggestion and choose your own evidence.</p>
        {omitted.length>0&&<details>
          <summary>Outside the AI selection · {omitted.map(({n,kind})=>kind+" S"+n).join(", ")}</summary>
          <p>Compare the original target with the results and any corrections. You decide which sources to keep.</p>
          {omitted.map(({n})=><p key={n}><strong>S{n} · {m.sources[n-1].title}</strong> · {m.sources[n-1].finding}</p>)}
        </details>}
        {review.focus!=="reject" && <>
          <p><strong>Possible objection</strong> · {objections[suggestion.focus]}</p>
          <p><strong>Edition dissent</strong> · {m.dissent}</p>
        </>}
        <p>{prompts[suggestion.focus]}</p>
        <Choices label="Review question" value={review.focus} choose={focus=>setReview({...review,focus,checked:false})}/>
      </div>}
      <div className={s.card}>
        <label>Search evidence through edition {m.version}
          <input type="search" maxLength={120} autoComplete="off" spellCheck={false}
            placeholder="Try a title, method or limit" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <p>Search stays in this tab. Select up to two sources to inspect. This leaves your Keep and Reject decisions unchanged.</p>
        {query.trim() && <p aria-live="polite">{hits.length} matching sources</p>}
        <div className={s.choices}>
          {(query.trim()?hits:m.sources.map((_,i)=>i+1)).map(n=>
            <button key={n} type="button" aria-pressed={pair.includes(n)}
              disabled={pair.length===2 && !pair.includes(n)}
              onClick={()=>setPair(pair.includes(n)?pair.filter(id=>id!==n):[...pair,n])}>
              S{n} · {m.sources[n-1].title}
            </button>)}
        </div>
        {!!pair.length && <section aria-label="Evidence comparison">
          <h4>{m.id} · Edition {m.version} · {pair.length===2?"Compare methods and limits":"Inspect evidence"}</h4>
          <div className={s.comparison}>
            {pair.map(n=><div className={s.card} key={n}>
              <small>S{n} · {m.sources[n-1].date}</small>
              <Evidence material={m} n={n}/>
            </div>)}
          </div>
          <button type="button" onClick={()=>setPair([])}>Dismiss comparison</button>
        </section>}
      </div>
      {m.sources.map((source,i)=>{
        const n=i+1;
        const citation=suggestion?.citations?.find(c=>c.number===n);
        return <div key={n} className={s.card}>
          <small>S{n} · {source.date}{suggestion?.sources.includes(n) && " · AI suggestion"}</small>
          {citation && <div>
            <strong>AI suggests {citation.role==="counter"?"counterevidence":citation.role==="direct"?"direct evidence":"context"}</strong>
            <p>From the {citation.field} · “{source[citation.field]}”</p>
            <small>Check whether this passage answers the question.</small>
          </div>}
          <Evidence material={m} n={n}/>
          <Choices label={"Source "+n} value={review.decisions[n]} choose={d=>
            setReview({ ...review,checked:false,decisions:{...review.decisions,[n]:d} })}/>
        </div>;
      })}
      <p><strong>Unresolved disagreement</strong> · {m.dissent}</p>
      <p>Keep at least one finding. The latest finding for this edition, its limits and the disagreement always travel with the note.</p>
      <label className={s.confirm}><input type="checkbox" checked={review.checked}
        onChange={e=>setReview({...review,checked:e.target.checked})}/>
        I checked the sources, uncertainty, fairness and attribution.</label>
      {draft && <div className={s.card}>
        <strong>Workshop space</strong>
        <div role="status">
          {!workshop ? <p>Too many selections for a workshop link. Keep fewer sources or download the full note.</p>
            : workshop.remaining<0 ? <p>Workshop note exceeds the 4,000-character limit by {-workshop.remaining}. Keep fewer sources and confirm again, or download the full note.</p>
            : <p>Workshop note uses {workshop.note.text.length} of 4,000 characters. {workshop.remaining} remaining in an empty turn.</p>}
        </div>
        {workshop?.href && <>
          <a className={s.discuss} href={workshop.href}>Discuss this note →</a>
          <p>Choose a private workshop to check the fit with your draft. Existing text needs two extra line breaks. The link includes your source choices. Nothing is posted.</p>
        </>}
      </div>}
      {draft && <div className={s.preview}><strong>Draft preview</strong><p>{draft}</p></div>}
      <div className={s.choices}>
        <button type="button" disabled={!draft} onClick={save}>Download research note</button>
        <button type="button" onClick={reset}>Reset to manual review</button>
      </div>
    </div>}
  </div>;
}
