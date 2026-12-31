"use client";
import {useEffect,useRef,useState} from "react";
import type {PrivateHistory} from "@/lib/private-history";
import {LocalTime} from "../components/local-time";
import s from "./my-history.module.css";

const views=["Contributions","Endorsements","Corrections","Forecast"] as const;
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
    const parent=openButton.current?.closest("details");
    const collapse=()=>{if(!parent?.open)clear()};
    parent?.addEventListener("toggle",collapse);
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",clear);
    return ()=>{
      request.current?.abort();
      parent?.removeEventListener("toggle",collapse);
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
  const endorsements=history?.endorsements??[];
  const changed=endorsements.filter(e=>e.type==="statement"&&e.later.length>0);
  const forecastChanged=forecast?.updates.some(u=>u.kind==="CORRECTION");
  const turns=history?.turns.filter(t=>view!=="Corrections"||(t.type==="turn"&&t.corrections.length>0))??[];
  return <section className={s.panel} aria-label="My private history">
    <h3>My history in this workshop</h3>
    <p>Review your contributions, endorsements and predictions. Closing this view or switching browser tabs clears the display. Your records stay in the workshop.</p>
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
      {view==="Contributions"&&(changed.length>0||forecast)&&<div className={s.entry}>
        <h4>Worth revisiting</h4>
        {changed.length>0&&<p><button type="button" className="outline" onClick={()=>choose("Endorsements")}>
          Review {changed.length} updated {changed.length===1?"statement":"statements"}
        </button></p>}
        {forecast&&<p><button type="button" className="outline" onClick={()=>choose("Forecast")}>
          Prediction · {forecast.outcome}{forecastChanged?" · Correction available":""}
        </button></p>}
      </div>}
      <div className={s.actions} role="group" aria-label="History sections">
        {views.map(v=><button type="button" key={v} className="outline" aria-pressed={view===v} onClick={()=>choose(v)}>{v}</button>)}
      </div>
      <div aria-live="polite">
        {view==="Endorsements"?<>
          <p>{endorsements.length?"Your active endorsements in this workshop. Withdrawal removes an entry from this list.":"No active endorsements in this workshop."}</p>
          {[...changed,...endorsements.filter(e=>e.type==="unavailable"||!e.later.length)].map(e=>
            <article className={s.entry} key={e.anchor}>
              {e.type==="unavailable"?<h4>Endorsed wording unavailable</h4>:<>
                <small>{e.phase}</small>
                <h4>You endorsed version {e.supportedVersion}</h4>
                <p>{e.text}</p><small>{e.assistance}</small>
                {e.included.map((r,i)=><div className={s.correction} key={i}>
                  <strong>Included correction {i+1}</strong>
                  <p>{r.text}</p><small><LocalTime iso={r.date}/> · {r.assistance}</small>
                </div>)}
                {e.later.length?<div className={s.later}>
                  <h4>What changed since then</h4>
                  {e.later.map((r,i)=><div key={i}>
                    <strong>Version {e.supportedVersion+i+1}</strong>
                    <p>{r.text}</p><small><LocalTime iso={r.date}/> · {r.assistance}</small>
                  </div>)}
                  <p>Your endorsement still applies only to version {e.supportedVersion}. Does this change your conclusion? What evidence would help you decide?</p>
                </div>:<p>You support the current version.</p>}
              </>}
              <a href={address+e.anchor}>Review or withdraw in discussion</a>
            </article>)}
        </>:view==="Forecast"?forecast?<div className={s.entry}>
          <small>Recorded <LocalTime iso={forecast.date}/></small>
          <h4>{forecast.metric}</h4>
          <p>Project target · {forecast.direction==="MIN"?"At least":"At most"} {forecast.target}</p>
          <p>Your prediction · {rules[forecast.rule]} {forecast.prediction} · {forecast.confidence}% confidence · Due {forecast.reviewOn} UTC</p>
          <p>{forecast.rationale}</p>
          <strong>Original outcome · {forecast.outcome}</strong>
          {forecast.updates.map(u=><div key={u.version} className={u.kind==="CORRECTION"?s.later:undefined}>
            <p>Version {u.version} · {u.kind==="RESULT"?"Result":"Correction"} · {u.metric} · {u.observed??"No observation"}</p>
            {u.kind==="CORRECTION"&&u.changeNote&&<p>Reason for correction · {u.changeNote}</p>}
          </div>)}
          {forecastChanged&&<p>Later corrections leave the original outcome unchanged.</p>}
          <p>{forecast.outcome==="Matched"?"Which evidence helped you predict this result?":
            forecast.outcome==="Missed"?"Which assumption would you revisit before making another prediction?":
            forecast.outcome==="Inconclusive"?"The comparison was inconclusive. What observation would settle it?":
            "The result is still pending. Which observation will you check?"}</p>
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
