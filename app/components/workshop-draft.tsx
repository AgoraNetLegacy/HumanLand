"use client";

import {useEffect,useState} from "react";
import {blankDraft,draftKey,draftLifetime,parseDraft,sweepDrafts,type WorkshopDraft} from "@/lib/workshop-drafts";

type Mode="guided"|"account";
type State={key:string|null;value:WorkshopDraft;savedUntil:number;memory:boolean;legacy:boolean;warning:string};
const empty:State={key:null,value:blankDraft(""),savedUntil:0,memory:false,legacy:false,warning:""};
const blocked="Browser storage unavailable. Keep this page open or copy your text before leaving.";

export function useWorkshopDraft(mode:Mode,owner?:string,workshop?:string,round?:string){
 const key=owner&&workshop&&round?draftKey(mode,owner,workshop,round):null;
 const oldKey=mode==="guided"?"humanland-draft:"+workshop+":"+owner:"humanland:account-workshop:"+owner+":"+workshop+":"+round;
 const [state,setState]=useState<State>(empty);
 // Never present the previous participant or round while a new scope hydrates.
 const current=state.key===key?state:empty;
 useEffect(()=>{
  if(!key){setState(empty);return}
  const next={...empty,key,value:blankDraft(crypto.randomUUID())};
  const now=Date.now();
  try{
   sweepDrafts(sessionStorage,now);
   const raw=sessionStorage.getItem(key);
   const value=parseDraft(raw,now);
   if(raw&&value){
    next.value=value;
    next.savedUntil=JSON.parse(raw).savedAt+draftLifetime;
   }
  }catch{next.memory=true;next.warning=blocked}
  try{next.legacy=localStorage.getItem(oldKey)!==null}catch{}
  setState(next);
 },[key,oldKey]);
 const until=current.savedUntil;
 useEffect(()=>{
  if(!key||!until)return;
  const timer=setTimeout(()=>{
   try{sweepDrafts(sessionStorage,Date.now())}catch{}
   setState(s=>s.key===key&&s.savedUntil===until?{...s,savedUntil:0}:s);
  },Math.max(0,until-Date.now()));
  return ()=>clearTimeout(timer);
 },[key,until]);

 function update(patch:Partial<WorkshopDraft>,memory=current.memory){
  if(!key||current.key!==key)return;
  const value={...current.value,...patch};
  const next={...current,value,memory,warning:"",savedUntil:0};
  try{
   if(memory||!(value.body||value.sourceUrl||value.reply||value.assistance!=="UNDECLARED"||value.claimType!=="UNCLASSIFIED"||value.sourceRole)){
    sessionStorage.removeItem(key);
   }else{
    const savedAt=Date.now();
    sessionStorage.setItem(key,JSON.stringify({...value,savedAt}));
    next.savedUntil=savedAt+draftLifetime;
   }
  }catch{next.memory=true;next.warning=blocked+" A previous saved copy may remain."}
  setState(next);
 }
 function clear(){update(blankDraft(crypto.randomUUID()))}
 function recover(){
  if(current.value.body||current.value.sourceUrl||current.value.reply)return;
  let value;
  try{value=parseDraft(localStorage.getItem(oldKey),Date.now(),true)}catch{}
  if(!value){setState({...current,warning:"Could not read the older draft."});return}
  // Guided legacy drafts never specified a round. Never reuse its target or request ID.
  update(mode==="guided"?{...value,reply:"",requestId:crypto.randomUUID()}:value);
 }
 function removeOld(){
  if(!window.confirm("Delete the older copy from this browser profile?"))return;
  try{localStorage.removeItem(oldKey);setState({...current,legacy:false})}
  catch{setState({...current,warning:"The older copy could not be deleted."})}
 }
 return {key,...current.value,update,clear,controls:(disabled:boolean)=><div className="draft-privacy">
  <label><input type="checkbox" checked={current.memory} disabled={disabled||!current.value.requestId}
   onChange={e=>update({},e.target.checked)}/> Keep this draft in memory only</label>
  <small>{current.memory?"Reloading or leaving clears this editor.":until?"Draft saved in this tab for up to 24 hours after your last edit.":"Tab drafts can survive a reload. Choose memory only on a shared device."}</small>{" "}
  <button type="button" className="outline" disabled={disabled||!current.value.requestId}
   onClick={()=>{if(window.confirm("Discard the current draft and its saved tab copy?"))clear()}}>Discard draft</button>
  {current.legacy&&<div>
   <p>An older draft remains in this browser profile.{mode==="guided"?" It may belong to a different round.":""} Copying it does not delete it.</p>
   <button type="button" className="outline" disabled={disabled||!!(current.value.body||current.value.reply||current.value.sourceUrl)} onClick={recover}>Copy older draft into editor</button>{" "}
   <button type="button" className="outline" disabled={disabled} onClick={removeOld}>Delete older copy</button>
  </div>}
  {current.warning&&<p role="status">{current.warning}</p>}
 </div>};
}
