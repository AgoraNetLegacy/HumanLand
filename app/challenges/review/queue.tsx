"use client";
import {useEffect,useState,type FormEvent} from "react";
import type {EvidenceBoard} from "@/lib/investigations/review";
import {dependencyQuestions} from "@/lib/investigations/dependencies";
import {linksFor} from "@/lib/investigations/links";
import {gamblingTopic} from "@/lib/investigations/gambling";
import {issues,targets,kinds,states,decisions} from "@/lib/investigations/review-targets";
import s from "./review.module.css";

type Card=EvidenceBoard["cards"][number];
const date=(value:string)=>new Date(value).toISOString().slice(0,10);

export default function Queue({board,topic,reference,dependency}:{board:EvidenceBoard;topic?:string;reference?:string;dependency?:boolean}){
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [copy,setCopy]=useState<Card>();
  const [kind,setKind]=useState(dependency?"dependency":reference?"connection":"source");
  const [choice,setChoice]=useState(reference??"");
  const selected=issues.find(issue=>issue.topic===(copy?.topic??topic));
  const options=selected?targets(selected.label):[];
  const questions=selected?dependencyQuestions(selected.label):[];
  const connections=selected?linksFor(selected.label):[];
  const pending=board.cards.filter(card=>!card.mine&&card.status==="pending");
  const own=board.cards.filter(card=>card.mine);
  const history=board.cards.filter(card=>!card.mine&&card.status!=="pending");

  async function submit(e:FormEvent<HTMLFormElement>,action:string,id?:string){
    e.preventDefault();
    if(busy)return;
    const data=new FormData(e.currentTarget);
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/demo/evidence-review",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...Object.fromEntries(data),action,id,handle:board.handle,checked:data.has("checked"),topic:selected?.topic})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||"Could not save your changes.");
      window.history.replaceState(null,"","#item-"+result.id);
      window.location.reload();
    }catch(err){
      setBusy(false);setError(err instanceof Error?err.message:"Unable to reach the local demo.");
    }
  }

  function card(row:Card){
    const issue=issues.find(item=>item.topic===row.topic);
    const open=row.status==="draft"||row.status==="pending";
    return <article key={row.id} id={"item-"+row.id}>
      <small>{states[row.status as keyof typeof states]} · {date(row.closedAt??row.sentAt??row.createdAt)}</small>
      <h3>{issue?.label??row.topic}</h3>
      <p><b>{kinds[row.kind as keyof typeof kinds]}</b> · {row.mine?(row.reviewer?"Sent to "+row.reviewer:"Your proposal"):"From "+row.author}</p>
      {row.target&&<p><b>{row.kind==="dependency"?"Dependency question":row.kind==="connection"?"Proposed connection":row.topic===gamblingTopic?"Original source":"Original figure"}</b><br/>{row.target}</p>}
      <p className={s.text}>{row.description}</p>
      <p>{row.publisher} · {row.area} · {row.period}</p>
      <p><b>Submitted URL</b> (unverified)<br/><code>{row.source}</code></p>
      <p><b>Limitations</b><br/>{row.limitation}</p>
      {!row.current&&<p role="alert">The reference changed. Start again from the current figures.</p>}
      {row.reason&&<p className={s.text}><b>Reviewer’s reasoning</b><br/>{row.reason}</p>}
      {row.mine&&row.status==="draft"&&row.current&&<form method="post" onSubmit={e=>submit(e,"send",row.id)}>
        <label>Reviewer’s demo handle<input required name="reviewer" autoComplete="off" maxLength={24}/></label>
        <p>Sending shares this proposal and your handle with that member. You cannot edit a sent proposal.</p>
        <button disabled={!ready||busy}>Send for review</button>
      </form>}
      {!row.mine&&row.status==="pending"&&row.current&&<form method="post" onSubmit={e=>submit(e,"decide",row.id)}>
        <label>Decision<select required name="decision" defaultValue="">
          <option value="">Select a decision</option>
          {Object.entries(decisions).map(([key,text])=><option key={key} value={key}>{text}</option>)}
        </select></label>
        <label>Why did you reach this decision?<textarea required maxLength={1000} name="reason"/></label>
        <label><input type="checkbox" name="checked" required/> I checked the source, dates, geography, units and limitations.</label>
        <p>Your decision is final for this version. The contributor will see your reasoning.</p>
        <button disabled={!ready||busy}>Record decision</button>
      </form>}
      {row.mine&&open&&<form method="post" onSubmit={e=>submit(e,"withdraw",row.id)}>
        <button className={s.secondary} disabled={!ready||busy}>Withdraw proposal</button>
      </form>}
      {row.mine&&issue&&row.status!=="pending"&&<button className={s.secondary} disabled={!ready||busy} onClick={()=>{
        setCopy(row);setChoice(row.current&&(row.kind==="connection"||row.kind==="dependency")?row.target:"");setKind(row.current?row.kind:"source");
        document.getElementById("compose")?.scrollIntoView();
      }}>Revise as a new draft</button>}
    </article>;
  }

  return <>
    {error&&<p role="alert" className={s.error}>{error}</p>}
    <nav className={s.links} aria-label="Evidence tasks">
      <a href="#incoming">To review ({pending.length})</a>
      <a href="#own">My proposals ({own.length})</a>
      <a href="#compose" onClick={()=>{setCopy(undefined);setChoice("");setKind("source")}}>New proposal</a>
    </nav>
    <section id="incoming">
      <h2>To review</h2>
      {pending.length?pending.map(card):<p>No proposals waiting for you.</p>}
    </section>
    <section id="compose">
      <h2>{copy?"Revise as a new draft":"New proposal"}</h2>
      {!selected?<p><a href="/challenges#topics">Choose an issue</a> and select “Contribute evidence”.</p>:<>
        <h3>{selected.label}</h3><p>{selected.question}</p>
        <p>Use public sources only. Leave out personal details and private links. Drafts are stored in the local demo. Its operator can access them.</p>
        <form method="post" key={copy?.id??selected.topic} onSubmit={e=>submit(e,"save")}>
          <label>What would you like to do?<select disabled={!ready||busy} name="kind" value={kind} onChange={e=>{setKind(e.target.value);setChoice("")}}>
            {Object.entries(kinds).filter(([key])=>key==="source"||key==="dependency"||(key==="connection"?connections.length:options.length)).map(([key,text])=><option key={key} value={key}>{text}</option>)}
          </select></label>
          {kind==="dependency"?<label>Dependency question<select required name="target" value={choice} onChange={e=>setChoice(e.target.value)}>
            <option value="">Select a question</option>
            {questions.map(q=><option key={q.id} value={q.reference}>{q.title}</option>)}
          </select></label>:kind==="connection"?<label>Proposed connection<select required name="target" value={choice} onChange={e=>setChoice(e.target.value)}>
            <option value="">Select a connection</option>
            {connections.map(edge=><option key={edge.id} value={edge.reference}>{edge.from} → {edge.to} · {edge.question}</option>)}
          </select></label>:kind!=="source"&&<label>{selected.topic===gamblingTopic?"Original source":"Original figure"}<select required name="target" defaultValue={copy?.current?copy.target:""}>
            <option value="">Choose evidence to check</option>
            {options.map(text=><option value={text} key={text}>{text.split(" · https:")[0]}</option>)}
          </select></label>}
          {(kind==="dependency"||kind==="connection")&&choice&&<p className={s.text}>{choice}</p>}
          <label>Public source URL<input name="source" required type="url" placeholder="https://" maxLength={1500} defaultValue={copy?.source}/></label>
          <label>Publisher<input name="publisher" required maxLength={160} defaultValue={copy?.publisher}/></label>
          <label>Place covered<input name="area" required maxLength={160} defaultValue={copy?.area}/></label>
          <label>Observation date or period<input name="period" required maxLength={160} defaultValue={copy?.period}/></label>
          <label>{kind==="dependency"?"What does this source establish or dispute about this dependency?":kind==="connection"?"How does this source support, challenge or qualify the connection?":kind==="correction"?"What should the figure be, and why?":kind==="challenge"?"What does the evidence call into question?":"What does this source show?"}
            <textarea name="description" required maxLength={1500} placeholder="Include the table, units and method." defaultValue={copy?.description}/></label>
          <label>What can’t this source establish?<textarea name="limitation" required maxLength={600} defaultValue={copy?.limitation}/></label>
          <button disabled={!ready||busy}>Save private draft</button>
        </form>
      </>}
    </section>
    <section id="own"><h2>My proposals</h2>
      {own.length?own.map(card):<p>Your drafts and reviewer feedback will appear here.</p>}
    </section>
    {history.length>0&&<section><h2>Previous reviews</h2>{history.map(card)}</section>}
  </>;
}
