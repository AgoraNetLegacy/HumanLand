"use client";
import {startAuthentication,type PublicKeyCredentialRequestOptionsJSON} from "@simplewebauthn/browser";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {LocalTime} from "../components/local-time";
import type {CheckpointKind,CheckpointProvider} from "@/lib/participation-checkpoints";

type State={provider:CheckpointProvider;verifiedUntil:string|null};
export type Challenge=State&{options:PublicKeyCredentialRequestOptionsJSON|null;nonce:string;expiresAt:string;prompt:string|null;sitekey:string|null;action:string};
type TurnstileAPI={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void;reset:(id:string)=>void};
declare global {interface Window {turnstile?:TurnstileAPI}}
const scriptURL="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export function TurnstileWidget({challenge,onToken,onError}:{challenge:Challenge;onToken:(value:string)=>void;onError:(message:string)=>void}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let active=true,widget:string|undefined;
  const render=()=>{
   if(!active||!host.current||!window.turnstile||widget!==undefined)return;
   try{widget=window.turnstile.render(host.current,{sitekey:challenge.sitekey,action:challenge.action,cData:challenge.nonce,callback:(token:string)=>onToken(token),"expired-callback":()=>onToken(""),"error-callback":()=>{onToken("");onError("Turnstile could not complete the check. Retry the widget.")}})}
   catch{onError("Turnstile could not load. Try again later.")}
  };
  const fail=()=>{script?.remove();onError("Cloudflare is unavailable. No action was spent.")};
  let script=document.querySelector<HTMLScriptElement>('script[data-humanland-turnstile]');
  if(!script&&!window.turnstile){script=document.createElement("script");script.src=scriptURL;script.async=true;script.defer=true;script.referrerPolicy="no-referrer";script.dataset.humanlandTurnstile="true";document.head.appendChild(script)}
  script?.addEventListener("load",render);script?.addEventListener("error",fail);render();
  return ()=>{active=false;script?.removeEventListener("load",render);script?.removeEventListener("error",fail);if(widget!==undefined)window.turnstile?.remove(widget)};
 },[challenge,onToken,onError]);
 return <div ref={host}/>;
}
export default function CheckpointPanel({state,workshopId,kind,scopeId,disabled}:{state:State;workshopId:string;kind:CheckpointKind;scopeId:string;disabled:boolean}){
 const router=useRouter(),[challenge,setChallenge]=useState<Challenge|null>(null),[answer,setAnswer]=useState(""),[token,setToken]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[widgetVersion,setWidgetVersion]=useState(0);
 const [retryUntil,setRetryUntil]=useState(0);
 useEffect(()=>{
  if(!retryUntil)return;
  const timer=setTimeout(()=>{setRetryUntil(0);setMessage("You can try the check again now.")},Math.max(0,retryUntil-Date.now()));
  return ()=>clearTimeout(timer);
 },[retryUntil]);
 async function post(action:string,extra:Record<string,unknown>={}){
  const r=await fetch("/api/demo/account-workshops",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,workshopId,kind,scopeId,...extra})});
  const data=await r.json();
  if(!r.ok){
   const seconds=Number(r.headers.get("Retry-After"));
   if(r.status===429&&Number.isInteger(seconds)&&seconds>0&&seconds<=60)setRetryUntil(Date.now()+seconds*1000);
   throw Error(data.error||"Check unavailable.");
  }
  return data;
 }
 async function start(preferPasskey=false){setChallenge(null);setBusy(true);setMessage("");setAnswer("");setToken("");try{const data:Challenge=await post("checkpoint-start",{preferPasskey});if(data.verifiedUntil){setChallenge(null);setMessage("Your fresh check is still valid.");router.refresh()}else{setChallenge(data);setWidgetVersion(v=>v+1)}}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
 async function verify(e:React.FormEvent){
  e.preventDefault();
  if(!challenge||busy)return;
  setBusy(true);setMessage("");
  try{
   let response:unknown=challenge.provider==="PUZZLE"?answer:token;
   if(challenge.provider==="PASSKEY"){
    if(!challenge.options)throw Error("Restart the check to get a new passkey request.");
    try{response=await startAuthentication({optionsJSON:challenge.options})}
    catch{throw Error("Passkey confirmation was cancelled or unavailable. Retry with your registered passkey. Your action is still available.")}
   }
   await post("checkpoint-verify",{nonce:challenge.nonce,response});
   setChallenge(null);setAnswer("");setToken("");
   setMessage("Check completed. You can now take this action.");router.refresh();
  }catch(e){
   setMessage((e as Error).message);
   if(challenge.provider==="PASSKEY")setChallenge(null);
   if(challenge.provider==="TURNSTILE"){setToken("");setWidgetVersion(v=>v+1)}
  }finally{setBusy(false)}
 }
 return <section className="challenge" aria-label={kind==="ROUND"?"Participation check":"Vote check"}>
  <h4>{kind==="ROUND"?"Participation check":"Fresh check for this vote"}</h4>
  <p>{state.provider==="PASSKEY"?"Confirm with your registered passkey for this action. HumanLand receives a signed response. Your PIN or biometric stays with your device. This cannot establish a unique human.":state.provider==="PUZZLE"?"Local puzzle experiment: a bot can solve this too. It is not proof of humanity.":"Optional Cloudflare challenge: checks automation signals, not unique humanity. Starting it contacts Cloudflare. No workshop text, choice or account ID is supplied by HumanLand."}</p>
  {state.verifiedUntil&&<p>Check accepted until <LocalTime iso={state.verifiedUntil}/>. Submit before expiry.</p>}
  {message&&<p role="status">{message}</p>}
  <button type="button" className="outline" disabled={disabled||busy||!!retryUntil} onClick={()=>start()}>{challenge?"Restart or resume check":"Start or renew check"}</button>
  {state.provider==="TURNSTILE"&&<button type="button" className="outline" disabled={disabled||busy||!!retryUntil} onClick={()=>start(true)}>Use my passkey instead</button>}
  <details><summary>Need help with verification?</summary>
   <p>Retry with your device PIN or a compatible security key registered to this account. A cancelled or expired check leaves the action available until its deadline. Check the time extension options below or visit <a href="/passkeys">Membership</a> for recovery.</p>
  </details>
  {challenge&&<form method="post" onSubmit={verify}>
   {challenge.provider==="PUZZLE"?<label>{challenge.prompt}<input name="answer" inputMode="numeric" autoComplete="off" value={answer} onChange={e=>setAnswer(e.target.value)} maxLength={4} required/></label>:challenge.provider==="PASSKEY"?<p>Confirmation applies only to this session and action. It does not submit your vote or text.</p>:<TurnstileWidget key={widgetVersion} challenge={challenge} onToken={setToken} onError={setMessage}/>}
   <p>Challenge expires <LocalTime iso={challenge.expiresAt}/>; no turn or vote is spent by a failed check.</p>
   <button disabled={disabled||busy||!!retryUntil||(challenge.provider==="TURNSTILE"&&!token)}>{challenge.provider==="PASSKEY"?"Confirm with passkey":"Verify check"}</button>
  </form>}
 </section>;
}
