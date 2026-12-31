"use client";

import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {PHASES} from "@/lib/discussion-steps";
import {simulations,type Listing} from "@/lib/simulations/catalogue";
import {appendTrial,readTrial,replays,type Replay} from "@/lib/simulations/replay";
import type {Trial} from "@/lib/simulations/trial";
import LastBus from "../projects/last-bus/last-bus";
import SevenDays from "../projects/seven-days/seven-days";
import s from "./trials.module.css";

type Editor={body:string;phase:string;append:(body:string)=>void};
type Selection=Listing|Replay;
const questions:Record<typeof PHASES[number],string>={
  "Define the problem":"Whose problem does the target capture? Who is missing?",
  "Establish evidence":"Which assumptions would need independent observations?",
  "Trace causes":"Which change explains the result? What else could explain it?",
  "Challenge assumptions":"Change the delay. Which assumption could reverse your conclusion?",
  "Propose changes":"Who could try this rule and what would they need?",
  "Evaluate":"Which groups lose out? What would make you stop the trial?",
  "Publish & revisit":"Who should check the result again and when?"
};

export function useIncomingTrial(issue?:{id:string;version:number}){
  const [incoming,setIncoming]=useState<Replay|null>();
  useEffect(()=>{
    function read(){
      const hash=window.location.hash;
      if(!hash.startsWith("#trial=")){setIncoming(undefined);return}
      const item=readTrial(hash.slice(7));
      const listing=simulations.find(s=>s.slug===item?.slug);
      setIncoming(item&&listing&&(!issue||issue.id===listing.issueId&&issue.version===listing.edition)?item:null);
    }
    read();
    window.addEventListener("hashchange",read);
    return ()=>window.removeEventListener("hashchange",read);
  },[issue?.id,issue?.version]);
  return incoming;
}

export function TrialDestination({incoming,workshops}:{incoming:Replay;workshops:{id:string;title:string;turn:string}[]}){
  const available=workshops.filter(w=>w.turn==="available");
  return <section className={s.panel} aria-label="Workshop destination">
    <h2>Discuss {incoming.title}</h2>
    <p>Choose a workshop with an open turn, or create one below. Nothing has been submitted.</p>
    <details><summary>Preview the fictional result</summary><p className={s.note}>{incoming.note}</p></details>
    {available.length>0&&<ul>{available.map(w=><li key={w.id}>
      <a href={"/account-workshops?w="+encodeURIComponent(w.id)+"#trial="+incoming.code}>{w.title} →</a>
    </li>)}</ul>}
  </section>;
}

function TrialDialog({item,editor,close}:{item:Selection;editor?:Editor;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const [preview,setPreview]=useState<Trial>();
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{
    dialog.current?.scrollTo(0,0);
    heading.current?.focus();
  },[preview]);
  const review=editor?setPreview:undefined;
  const next=editor&&preview?appendTrial(editor.body,preview):undefined;
  return createPortal(<dialog ref={dialog} className={s.dialog} aria-label={item.title+" workshop experiment"}
    onCancel={e=>{e.preventDefault();close()}}>
    <div className={s.bar}>
      <h2 tabIndex={-1} ref={heading}>{preview?"Review before adding":item.title}</h2>
      <button type="button" className="outline" onClick={close}>Close experiment</button>
    </div>
    {editor&&<p className={s.question}><strong>{editor.phase}</strong> · {questions[editor.phase as keyof typeof questions]}</p>}
    <div hidden={!!preview}>
      {item.slug==="seven-days"
        ?<SevenDays workshop={{review,start:"start" in item?item.start:undefined}}/>
        :<LastBus workshop={{review,start:"start" in item?item.start:undefined}}/>}
    </div>
    {preview&&editor&&next&&<section className={s.panel}>
      <h3>Text to append to your draft</h3>
      <p className={s.note}>{preview.note}</p>
      <p>Keep the result together so others can rerun it. Add your reasoning outside this block. Your draft’s storage setting still applies. You’ll submit separately.</p>
      {next.error&&<p role="alert">{next.error}</p>}
      <div className={s.actions}>
        <button type="button" className="outline" onClick={()=>setPreview(undefined)}>Back to experiment</button>
        <button type="button" className="primary" disabled={!next.body}
          onClick={()=>{if(next.body){close();editor.append(next.body)}}}>Append to draft</button>
      </div>
    </section>}
  </dialog>,document.body);
}

function Launch({item,editor,label}:{item:Selection;editor?:Editor;label:string}){
  const [open,setOpen]=useState(false);
  return <>
    <button type="button" className="outline" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{label}</button>
    {open&&<TrialDialog item={item} editor={editor} close={()=>setOpen(false)}/>}
  </>;
}

export function TrialBench({incoming,editor}:{incoming?:Replay|null;editor:Editor}){
  return <section className={s.panel} tabIndex={-1} id={incoming?"trial="+incoming.code:undefined} aria-label="Workshop experiments">
    <h3>Test an idea</h3>
    <p>Try a fictional comparison without leaving your turn. A model result is an assumption to examine.</p>
    {incoming&&<div className={s.incoming}>
      <p>Your comparison is ready. Review it before adding it to your draft.</p>
      <Launch item={incoming} editor={editor} label={"Review my "+incoming.title+" comparison"}/>
    </div>}
    <div className={s.actions}>{simulations.map(item=>
      <Launch key={item.slug} item={item} editor={editor} label={"Try "+item.title}/>
    )}</div>
  </section>;
}

export function TrialLinks({body,editor}:{body:string;editor?:Editor}){
  const items=replays(body);
  return items.length?<div className={s.actions}>{items.map((item,i)=>
    <Launch key={item.code} item={item} editor={editor}
      label={"Rerun "+item.title+(items.length>1?" · comparison "+(i+1):"")}/>
  )}</div>:null;
}
