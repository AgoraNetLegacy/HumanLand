"use client";
import {useEffect,useRef,useState} from "react";
import type {PrivateHistory} from "@/lib/private-history";
import {LocalTime} from "../components/local-time";
import s from "./my-history.module.css";

const views=["Contributions","Corrections","Forecast"] as const;
type View=typeof views[number];
const rules:Record<string,string>={AT_LEAST:"At least",AT_MOST:"At most",EXACT:"Exactly"};

export function MyHistory({handle,workshopId,snapshot}:{handle:string;workshopId:string;snapshot:object}){
  const [history,setHistory]=useState<PrivateHistory|null>(null);
  const [view,choose]=useState<View>("Contributions");
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const request=useRef<AbortController|null>(null);
  const openButton=useRef<HTMLButtonElement>(null);
  function clear(){
    request.current?.abort();
    request.current=null;
    setHistory(null);setBusy(false);setError(false);choose("Contributions");
  }
  useEffect(()=>{
    clear();setReady(true);
    const hide=()=>{if(document.hidden)clear()};
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",clear);
    return ()=>{
      request.current?.abort();
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",clear);
    };
  },[snapshot]);
  async function show(){
    const controller=new AbortController();
    request.current?.abort();request.current=controller;
    setBusy(true);setHistory(null);setError(false);
    try{
      const response=await fetch("/api/demo/account-workshops",{method:"POST",cache:"no-store",signal:controller.signal,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"my-history",workshopId,expectedHandle:handle,consent:true})});
      if(!response.ok)throw Error();
      const {history}=await response.json();
      if(request.current===controller&&!document.hidden)setHistory(history);
    }catch{
      if(request.current===controller)setError(true);
    }finally{if(request.current===controller)setBusy(false)}
  }
  const address="/account-workshops?w="+encodeURIComponent(workshopId);
  const forecast=history?.forecast;
  const turns=history?.turns.filter(t=>view!=="Corrections"||(t.type==="turn"&&t.corrections.length>0))??[];
  return <section className={s.panel} aria-label="My private history">
    <h3>My history in this workshop</h3>
    <p>View your shared turns, corrections and forecast for a published plan. Only your account can open this view. Closing it or switching tabs clears the view and leaves the originals in place.</p>
    <div className={s.actions}>
      <button type="button" ref={openButton} disabled={!ready||busy} onClick={show} aria-expanded={!!history}>
        {busy?"Loading history…":history?"Refresh my history":"Show my private history"}
      </button>
      {(history||busy)&&<button type="button" className="outline" onClick={()=>{
        clear();requestAnimationFrame(()=>openButton.current?.focus());
      }}>Close and clear view</button>}
    </div>
    {error&&<p role="alert">Could not load history. Check your account and workshop access, then try again.</p>}
    {history&&<>
      <div className={s.actions} role="group" aria-label="History sections">
        {views.map(v=><button type="button" key={v} className="outline" aria-pressed={view===v} onClick={()=>choose(v)}>{v}</button>)}
      </div>
      <div aria-live="polite">
        {view==="Forecast"?forecast?<div className={s.entry}>
          <small>Recorded <LocalTime iso={forecast.date}/></small>
          <h4>{forecast.metric}</h4>
          <p>Project target · {forecast.direction==="MIN"?"At least":"At most"} {forecast.target}</p>
          <p>Your prediction · {rules[forecast.rule]} {forecast.prediction} · {forecast.confidence}% confidence · Due {forecast.reviewOn} UTC</p>
          <p>{forecast.rationale}</p>
          <strong>Original outcome · {forecast.outcome}</strong>
          {forecast.updates.map(u=><p key={u.version}>Version {u.version} · {u.kind==="RESULT"?"Result":"Correction"} · {u.metric} · {u.observed??"No observation"}</p>)}
          {forecast.dispute&&<p>Disputed · {forecast.dispute}</p>}
          <a href={"/projects?w="+encodeURIComponent(workshopId)+"#forecast"}>Review forecast and dispute options</a>
        </div>:<p>No forecast for a published plan in this workshop.</p>:<>
          {!turns.length&&<p>{view==="Corrections"?"No visible corrections in this workshop.":"No shared turns in this workshop."}</p>}
          {turns.map((t,i)=><div key={i} className={s.entry}>
            <small>{t.phase} · <LocalTime iso={t.date}/></small>
            {t.type==="restricted"?<>
              <h4>Restricted contribution</h4>
              {t.cases.map(c=><p key={c.anchor}><a href={address+c.anchor}>
                {c.canAppeal?"Review appeal options":c.pending?"Check pending appeal":"Review moderation decision"}
              </a></p>)}
            </>:<>
              <h4>{t.turn} · {t.intent}</h4>
              {view==="Contributions"?<>
                <p>{t.text}</p><small>{t.assistance}</small>
                {t.earlier.length>0&&<details><summary>Earlier wording ({t.earlier.length})</summary>
                  {t.earlier.map((r,j)=><div key={j}><small>Replaced <LocalTime iso={r.replaced}/> · {r.assistance}</small><p>{r.text}</p></div>)}
                </details>}
              </>:<details><summary>Read original statement</summary><p>{t.text}</p><small>{t.assistance}</small></details>}
              {t.corrections.map((r,j)=><div key={j} className={s.correction}>
                <strong>Correction {j+1}</strong><small><LocalTime iso={r.date}/> · {r.assistance}</small><p>{r.text}</p>
              </div>)}
              <a href={address+t.anchor}>Open in discussion</a>
            </>}
          </div>)}
        </>}
      </div>
    </>}
  </section>;
}
