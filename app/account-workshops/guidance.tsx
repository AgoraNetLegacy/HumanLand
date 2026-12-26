"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {startAuthentication} from "@simplewebauthn/browser";
import type {Workshop} from "./panel";
import {TurnstileWidget,type Challenge} from "./checkpoint-panel";
import s from "./guidance.module.css";

export function NextStep({workshop:w,singleTarget,openResponses,disabled}:{workshop:Workshop;singleTarget:boolean;openResponses?:()=>void;disabled:boolean}){
 const r=w.round, response=r?.kind==="RESPONSE", facilitator=w.role==="facilitator";
 const poll=w.polls.some(p=>!p.closed&&p.eligible&&!p.voted);
 const step=r&&!w.used&&!r.expired
  ? [response?"Respond to an idea":"Share your idea",response?(singleTarget?"Your reply will go under the one available idea.":"Choose a contribution and write a reply."):"Write one contribution for this round. Your idea stays private until responses open.","Write now","write"]
  : openResponses
  ? ["Open the response round","Opening responses reveals the initial ideas to participants.","Open responses","round-controls"]
  : poll?["Review an open poll","Read the options before confirming your vote.","View poll","polls"]
  : w.reviews.some(review=>review.status==="PENDING")||w.publication||facilitator&&response
  ? ["Review the discussion","Check the summary and any open questions before moving on.","View review","review"]
  : ["Catch up on the discussion",r?.expired?"This round has ended.":w.used?"You’ve used this turn. You can still read the discussion.":"Check for updates from your workshop.","Read ideas","ideas"];
 return <section className={s.next} aria-label="Next step">
  <div><small>YOUR NEXT STEP</small><h3>{step[0]}</h3><p>{step[1]}</p></div>
  {openResponses?<button type="button" className="primary" onClick={openResponses} disabled={disabled}>Open responses</button>:
  <a href={"#"+step[3]} onClick={()=>document.getElementById(step[3])?.focus()}>{step[2]} ↓</a>}
 </section>;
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
