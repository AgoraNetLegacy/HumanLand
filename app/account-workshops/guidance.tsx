"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {startAuthentication} from "@simplewebauthn/browser";
import type {Workshop} from "./panel";
import {TurnstileWidget,type Challenge} from "./checkpoint-panel";
import {PHASES,PHASE_OBJECTIVES} from "../../lib/discussion-steps";
import type {workshopStep} from "./next-step";
import s from "./guidance.module.css";

export function NextStep({workshop:w,step,advance,disabled}:{workshop:Workshop;step:ReturnType<typeof workshopStep>;advance:()=>void;disabled:boolean}){
 const {title,body,label,target}=step;
 const phase=w.round?.phase??w.reviews.find(r=>r.status==="PENDING")?.phase;
 const index=PHASES.findIndex(p=>p===phase);
 return <>
  {index>=0&&<div className={s.progress}>
   <strong>Step {index+1} of {PHASES.length} · {phase}</strong>
   <div aria-hidden="true">{PHASES.map((p,i)=><span key={p} data-state={i===index?"current":w.reviews.some(r=>r.phase===p&&r.status==="APPROVED")?"done":"next"}/>)}</div>
   <p>{PHASE_OBJECTIVES[PHASES[index]]}</p>
  </div>}
  <section className={s.next} aria-label="Next step">
   <div><small>YOUR NEXT STEP</small><h3>{title}</h3><p>{body}</p></div>
   {target==="advance"?<button type="button" className="primary" onClick={advance} disabled={disabled}>{label}</button>:
    target==="/workshop"?<a href={target}>{label} →</a>:
    <a href={"#"+target} onClick={()=>document.getElementById(target)?.focus()}>{label} ↓</a>}
  </section>
 </>;
}

export function More({collapse,title,children}:{collapse:boolean;title:string;children:ReactNode}){
 return collapse?<details className={s.more}><summary>{title}</summary>{children}</details>:<>{children}</>;
}

export function SessionHelp({handle,until,expired,busy,onRenew}:{handle:string;until:number;expired:boolean;busy:boolean;onRenew:()=>void}){
 const [now,setNow]=useState(0),[working,setWorking]=useState(false),[error,setError]=useState("");
 const box=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const tick=()=>setNow(Date.now());
  tick();
  const timer=setInterval(tick,15000);
  window.addEventListener("focus",tick);
  return ()=>{clearInterval(timer);window.removeEventListener("focus",tick)};
 },[until]);
 useEffect(()=>{if(expired)box.current?.focus()},[expired]);
 if(!expired&&(!now||until-now>300000))return null;
 async function renew(){
  setWorking(true);setError("");
  async function auth(data:object){
   const r=await fetch("/api/demo/passkey",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
   const x=await r.json();
   if(!r.ok)throw Error(x.error||"Sign-in failed. Try again.");
   return x;
  }
  try{
   const {options}=await auth({action:"login-start",handle});
   const response=await startAuthentication({optionsJSON:options});
   await auth({action:"login-finish",response});
   onRenew();
  }catch{setError("Sign-in didn’t finish. Keep this tab open and try your registered passkey again.")}
  finally{setWorking(false)}
 }
 return <div className={s.session} ref={box} tabIndex={-1} role="alert">
  <strong>{expired||now>=until?"Sign in again to continue":"Your session ends in less than five minutes"}</strong>
  <p>Keep this tab open. Signing in here keeps your draft and won’t submit anything.</p>
  <button className="primary" disabled={busy||working} onClick={renew}>{working?"Signing in…":"Sign in again as "+handle}</button>
  {error&&<p>{error}</p>}
 </div>;
}

export function VerifySubmission({challenge,finish,cancel,alternate,working}:{
 challenge:Challenge;finish:(token:string)=>void;cancel:()=>void;alternate:()=>void;working:boolean;
}){
 const ref=useRef<HTMLDialogElement>(null);
 const [load,setLoad]=useState(false),[token,setToken]=useState(""),[error,setError]=useState("");
 useEffect(()=>{
  const dialog=ref.current!;
  dialog.showModal();
  return ()=>dialog.close();
 },[]);
 const cloud=challenge.provider==="TURNSTILE";
 return <dialog className={s.modal} ref={ref} aria-labelledby="submit-heading" onCancel={e=>{e.preventDefault();if(!working)cancel()}}>
  <h2 id="submit-heading">Confirm your contribution</h2>
  <p>One quick check is required. Confirming will submit the draft you just wrote.</p>
  {cloud&&<>
   <p>Cloudflare checks for automation using browser and network information. You can use your passkey instead.</p>
   {load?<TurnstileWidget challenge={challenge} onToken={setToken} onError={setError}/>:
    <button className="primary" disabled={working} onClick={()=>setLoad(true)}>Load Cloudflare check</button>}
   {error&&<p role="alert">{error}</p>}
   <button className="outline" disabled={working} onClick={alternate}>Use my passkey instead</button>
  </>}
  {(!cloud||load)&&<button className="primary" disabled={working||cloud&&!token} onClick={()=>finish(token)}>
   {working?"Checking…":cloud?"Verify and submit":"Confirm and submit with passkey"}
  </button>}
  <button className="outline" disabled={working} onClick={cancel}>Back to draft</button>
 </dialog>;
}
