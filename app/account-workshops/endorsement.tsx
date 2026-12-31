"use client";

import {useState} from "react";
import type {Workshop} from "./panel";
import styles from "./endorsement.module.css";

type Item=Workshop["contributions"][number];
export function Endorsement({item,disabled,save}:{item:Item;disabled:boolean;save:(action:{action:string;version?:string;replaceId?:string;endorsementId?:string})=>Promise<void>}){
 const [error,setError]=useState("");
 const [kept,setKept]=useState(false);
 const {support,endorsement:mine}=item;
 if(!support&&!mine)return item.shared&&!item.restricted&&item.claimType==="QUESTION"?
  <p>Asking this question expresses no support.</p>:null;
 const count=mine?mine.correctionCount:support!.correctionCount;
 const version=count===null?null:count+1;
 const label=mine?(mine.current?"You endorse version "+version:
  version===null?"Manage private endorsement":"You endorse an earlier version · "+version):"Review for private endorsement";
 const changes=mine&&support&&!mine.current?item.revisions.filter(r=>r.kind==="CORRECTION").slice(count!):[];
 async function submit(choice?:"keep"|"replace"){
  setError("");
  try{
   if(choice&&support&&mine){
    await save({action:choice==="keep"?"keep-endorsement":"endorse",replaceId:mine.id,version:support.version});
    if(choice==="keep")setKept(true);
    return;
   }
   await save(mine?{action:"withdraw-endorsement",endorsementId:mine.id}:{action:"endorse",version:support!.version});
  }catch(e){setError(e instanceof Error?e.message:"Please reload this workshop.")}
 }
 return <details className={styles.card}>
  <summary>{label}</summary>
  <p>Only you see this choice in HumanLand. It adds no vote or influence. Asking a question or citing a source never endorses anything.</p>
  {mine&&!mine.current&&support&&<p><strong>Your endorsement does not cover version {support.correctionCount+1}.</strong></p>}
  {version!==null&&<div className={styles.statement}>
   <strong>{item.author} · Version {version}</strong>
   <p>{item.body}</p>
   {item.revisions.filter(r=>r.kind==="CORRECTION").slice(0,count!).map((r,i)=>
    <div key={r.id}><strong>Correction {i+1}</strong><p>{r.body}</p></div>)}
  </div>}
  {changes.length>0&&support&&<section className={styles.changes} aria-label="Review corrections">
   <strong>Added since you endorsed</strong>
   {changes.map((r,i)=><div key={r.id}><p>Correction {count!+i+1}</p><p>{r.body}</p></div>)}
   <p>Version {support.correctionCount+1} includes the original statement and all corrections above. You can decide later.</p>
   {kept?<p role="status">Kept version {version}. This Inbox notice is cleared.</p>:
    <button type="button" className="outline" disabled={disabled} onClick={()=>submit("keep")}>Keep version {version} and clear notice</button>}
   <button type="button" disabled={disabled} onClick={()=>submit("replace")}>Switch endorsement to version {support.correctionCount+1}</button>
   <p>Switching replaces your earlier endorsement after confirmation. Withdrawing removes your support entirely.</p>
  </section>}
  {!mine&&<p>Confirm only if you support the wording above, including any corrections shown. Later changes require a new decision.</p>}
  <button type="button" className="outline" disabled={disabled} onClick={()=>submit()}>
   {mine?"Withdraw endorsement":"Endorse version "+version+" privately"}
  </button>
  {error&&<p role="alert">{error}</p>}
 </details>;
}
