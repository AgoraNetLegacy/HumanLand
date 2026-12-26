"use client";

import {CorrectionPreview} from "./correction-preview";
import {SourceTrace} from "./source-trace";
import {useEffect,useId,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {readingQuestions,roleText,type Examination,type Original} from "../../lib/claim-examination";
import s from "./claim-examination.module.css";

function Wording({entry}:{entry:Original}){
  return <>
    <div className={s.intent}>
      <strong>{entry.intent}</strong>
      <small>{entry.turn} · Wording {entry.wording} · {entry.corrections===1?"1 correction":entry.corrections+" corrections"}</small>
      {entry.source&&<small>Citation role · {roleText(entry.role)}</small>}
    </div>
    <small>{entry.disclosure}</small>
    <p className={s.words}>{entry.text}</p>
    {entry.history.map((change,i)=><div key={i} className={s.history}>
      <strong>{change.label}</strong> · {change.version}<small>{change.disclosure}</small><p className={s.words}>{change.text}</p>
    </div>)}
  </>;
}

function Context({entry}:{entry:Original}){
  return <>
    <strong>{entry.label}</strong>
    <Wording entry={entry}/>
    {entry.source?<p><bdi>{entry.source}</bdi></p>:<p>No separate URL attached.</p>}
  </>;
}

function Questions({claim}:{claim:Examination}){
  const questions=readingQuestions(claim);
  const [index,choose]=useState(3);
  return <section className={s.questions} aria-label="Questions to consider">
    <h3>What would change your mind?</h3>
    <div className={s.choices}>{questions.map(({label},i)=>
      <button key={label} type="button" aria-pressed={index===i} onClick={()=>choose(i)}>{label}</button>)}</div>
    <p aria-live="polite">{questions[index].text}</p>
    <small>These prompts are private to this view. Motives and source independence remain unknown.</small>
  </section>;
}

export function ClaimView({claim,question}:{claim:Examination;question:string}){
  const {sources,originals,replies,selectedIndex,parent}=claim;
  const [index,select]=useState(selectedIndex);
  const context=useRef<HTMLElement>(null);
  const start=useRef<HTMLHeadingElement>(null);
  const selected=originals[selectedIndex];
  const challenges=replies.filter(r=>r.counter);
  const others=replies.filter(r=>!r.counter);
  function inspect(i:number){
    select(i);
    context.current?.focus();
    context.current?.scrollIntoView({block:"start"});
  }
  return <div className={s.reader}>
    <section className={s.claim}>
      <small>{claim.phase} · {selected.label}</small>
      <h3 ref={start} tabIndex={-1}>Selected statement</h3>
      <Wording entry={selected}/>
      <p className={s.scope}>{question}</p>
      <small>Reading, asking and acknowledging a source add no endorsement. A source label describes how the author uses it.</small>
    </section>
    <div className={s.columns}>
      <div>
        <section className={s.card}>
          <h3>Where does it come from?</h3>
          {sources.length===0?<p>No separate URL attached. {claim.citations.some(r=>r.selected)?"See the research notes below.":claim.impact.checks.length||claim.impact.background.length?"See the measurement citation.":"The origin is unknown."}</p>:<>
            <p>{originals.length===1?"1 original":originals.length+" originals with the same wording"} · {sources.length} {sources.length===1?"distinct URL":"distinct URLs"}</p>
            {claim.conflict&&<p className={s.warning}><strong>One source, opposing readings.</strong> The same URL was cited both for and against this statement.</p>}
            {claim.repeated&&<p>Repeated citations add no independent evidence.</p>}
            <p>Authors chose these labels. The source contents have not been checked here.</p>
            <ul className={s.list}>{sources.map(source=><li key={source.url}>
              <bdi>{source.url}</bdi>
              <div className={s.roles}>{source.roles.map(role=><span key={role??"unknown"} data-dispute={role==="DISPUTES"}>{roleText(role)}</span>)}</div>
              {source.challenge!==undefined&&<button type="button" onClick={()=>inspect(source.challenge!)}>Read challenging citation</button>}
              {source.indices.length>1&&<small>{source.indices.length} citations</small>}
            </li>)}</ul>
          </>}
        </section>
        <SourceTrace key={JSON.stringify(claim.citations)} refs={claim.citations}/>
        <section className={s.card} aria-label="Original context" ref={context} tabIndex={-1}>
          <h3>Original context</h3>
          <label>Inspect an original
            <select value={index} onChange={e=>select(Number(e.target.value))}>
              {originals.map((item,i)=><option key={i} value={i}>{item.name} · {item.source?roleText(item.role):"No URL"}</option>)}
            </select>
          </label>
          <div aria-live="polite"><Context entry={originals[index]??selected}/></div>
          <button type="button" onClick={()=>{select(selectedIndex);start.current?.focus();start.current?.scrollIntoView({block:"start"})}}>Back to selected statement ↑</button>
        </section>
      </div>
      <div>
        <CorrectionPreview impact={claim.impact}/>
        {claim.response?<section className={s.card}>
          <h3>What prompted this reply?</h3>
          {parent?<Context entry={parent}/>:<p>No parent statement is available here.</p>}
        </section>:<section className={s.card}>
          <h3>What was challenged?</h3>
          {!challenges.length&&<p>No direct reply is labelled as a counterargument. Silence doesn’t establish agreement.</p>}
          {replies.length>0&&<p>Each citation below refers to its own reply.</p>}
          {[...challenges,...others].map((reply,i)=><details key={i}>
            <summary>{reply.counter?"Counterargument":reply.label==="Question"?"Question":"Direct reply"} · {reply.text.slice(0,75)}{reply.text.length>75?"…":""}</summary>
            <Context entry={reply}/>
          </details>)}
        </section>}
        <Questions claim={claim}/>
      </div>
    </div>
  </div>;
}

export function ExaminationDialog({claim,question,close}:{claim:Examination;question:string;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const title=useId();
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return createPortal(<dialog className={s.dialog} ref={ref} aria-labelledby={title}
    onCancel={e=>{e.preventDefault();close()}}>
    <header className={s.bar}><h2 id={title}>Examine this claim</h2>
      <button type="button" onClick={close}>Return to map</button>
    </header>
    <ClaimView claim={claim} question={question}/>
  </dialog>,document.body);
}
