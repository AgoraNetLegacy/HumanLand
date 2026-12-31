"use client";
import {useEffect,useRef,useState} from "react";
import {articles,helpTerms,searchHelp,reviewed} from "@/lib/help";
import {pilots} from "@/lib/investigations/pilots";
import {promptId} from "@/lib/investigations/categories";
import {PHASES,PHASE_OBJECTIVES} from "@/lib/discussion-steps";
import s from "./help.module.css";

const titles=["Pick a question","Look for a gap","Try a practice reply","Follow the discussion","Stay in control","Ready to investigate"];
const key="humanland.help.step.v1";
function Tour({start}:{start:boolean}){
  const [step,stepTo]=useState(start?0:-1);
  const [saved,save]=useState(0);
  const [choice,choose]=useState(0);
  const [feedback,explain]=useState("");
  const title=useRef<HTMLHeadingElement>(null);
  const pilot=pilots[choice];
  useEffect(()=>{
    try{
      const [index,selected]=JSON.parse(sessionStorage.getItem(key)??"[]");
      if(Number.isInteger(index)&&index>0&&index<titles.length&&Number.isInteger(selected)&&pilots[selected]){
        choose(selected);save(index);
        if(start)stepTo(index);
      }
    }catch{/* Tour still works in memory. */}
  },[start]);
  function go(index:number){
    stepTo(index);
    explain("");
    if(index>=0){
      save(index);
      try{sessionStorage.setItem(key,JSON.stringify([index,choice]))}catch{}
    }
    requestAnimationFrame(()=>title.current?.focus());
  }
  return <section className={s.banner}>
    {step<0?<><h2 ref={title} tabIndex={-1}>New to HumanLand?</h2>
      <p>Try a question in six short steps. No account needed. Nothing gets posted.</p>
      <div className={s.row}><button onClick={()=>go(saved)}>{saved?"Resume tour":"Start tour"}</button>
        {saved>0&&<button onClick={()=>go(0)}>Start over</button>}
        <a href="/progress">See collective progress →</a></div></>:<>
      <small>STEP {step+1} OF {titles.length} · PRIVATE PRACTICE</small>
      <h2 ref={title} tabIndex={-1}>{titles[step]}</h2>
      {step===0&&<><p>People work together to check a claim, question its assumptions and test a change. What interests you?</p>
        <div className={s.row}>{pilots.map((p,i)=><button key={p.label} aria-pressed={choice===i} onClick={()=>choose(i)}>{p.title}</button>)}</div>
        <p aria-live="polite">{pilot.question}</p></>}
      {step===1&&<><p>{pilot.question}</p><p><b>What’s missing? </b>{pilot.missing}</p><p>{pilot.task}</p></>}
      {step===2&&<><p>Imagine a local report says 8 in 10 households saw an improvement. Which reply would help check that claim?</p>
        <div className={s.row}><button onClick={()=>explain("A headline can hide who was left out. Try asking how households were chosen.")}>That settles it.</button>
          <button onClick={()=>explain("Exactly. If only successful applicants were surveyed, the result may miss other households.")}>Who was surveyed?</button></div>
        <p role="status">{feedback}</p></>}
      {step===3&&<><p>In a workshop, share one idea and return when responses open. Keep unresolved objections visible.</p>
        <details><summary>See the seven discussion steps</summary><ol>{PHASES.map(p=><li key={p}><b>{p}</b> · {PHASE_OBJECTIVES[p]}</li>)}</ol></details></>}
      {step===4&&<p>Explore freely. To participate in a protected workshop, create a demo account in Membership and check your access. You may need your passkey again. Review each vote carefully. Approving its prompt casts it immediately.</p>}
      {step===5&&<><p>{pilot.question}</p><p>{pilot.task}</p>
        <a href={"/challenges#guide-"+promptId(pilot.label)} onClick={()=>{try{sessionStorage.removeItem(key)}catch{}save(0)}}>Open {pilot.title} →</a></>}
      <div className={s.controls}>
        {step>0&&<button onClick={()=>go(step-1)}>Back</button>}
        {step<5&&<button onClick={()=>go(step+1)}>Next</button>}
        <button onClick={()=>go(-1)}>Exit tour</button>
      </div></>}
  </section>;
}

export default function Guide({topic,start,enabled}:{topic?:string,start:boolean,enabled:boolean}){
  const [query,search]=useState("");
  const [selected,select]=useState(articles.find(a=>a.id===topic)?.id);
  const [status,message]=useState("");
  const current=useRef(0);
  const results=searchHelp(query);
  const visible=selected?[...results].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)):results;
  function change(value:string){current.current++;search(value);message("");select(undefined)}
  async function suggest(){
    const request=++current.current;
    message("Looking locally…");
    try{
      const response=await fetch("/api/demo/help",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({terms:helpTerms(query)})});
      if(response.status!==200)throw Error();
      const {id}=await response.json();
      if(!results.some(a=>a.id===id))throw Error();
      if(request===current.current){select(id);message("Local Qwen suggested the first article. The answer comes from HumanLand’s help guide.")}
    }catch{if(request===current.current)message("No local suggestion. You can still browse the matching articles.")}
  }
  return <>
    {!articles.some(a=>a.id===topic)&&<Tour start={start}/>}
    <label htmlFor="search-help"><b>Search common questions</b></label>
    <input id="search-help" type="search" placeholder="Try “lost passkey” or “vote”" maxLength={120} value={query} onChange={e=>change(e.target.value)}/>
    {enabled&&query.trim()&&results.length>0&&<div className={s.row}>
      <button disabled={status==="Looking locally…"} onClick={suggest}>Suggest with local Qwen</button>
      <small>Only these keywords are sent to the local model · {helpTerms(query).join(", ")}</small>
    </div>}
    <p role="status">{status|| (results.length?results.length+" articles":"No match. Try a shorter search.")}</p>
    {!results.length&&<button onClick={()=>change("")}>Show all questions</button>}
    {visible.map(a=><details key={a.id+"-"+(selected===a.id)} open={selected===a.id}>
      <summary>{a.question}</summary><p>{a.answer}</p>
      <div className={s.row}><a href={a.href}>{a.action} →</a>
        <a target="_blank" rel="noreferrer" href={a.reference}>{a.id} · {a.title} ↗</a></div>
    </details>)}
    <p>Local preview · Corpus reviewed {reviewed} · <a href="/help?tour=1">Take the tour</a></p>
  </>;
}
