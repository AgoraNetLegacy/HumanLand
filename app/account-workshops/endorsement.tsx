"use client";

import {useState} from "react";
import type {Workshop} from "./panel";
import styles from "./endorsement.module.css";

type Item=Workshop["contributions"][number];
export function Endorsement({item,disabled,save}:{item:Item;disabled:boolean;save:(action:object)=>Promise<void>}){
 const [error,setError]=useState("");
 const {support,endorsement:mine}=item;
 if(!support&&!mine)return item.shared&&!item.restricted&&item.claimType==="QUESTION"?
  <p>Asking this question expresses no support.</p>:null;
 const count=mine?mine.correctionCount:support!.correctionCount;
 const version=count===null?null:count+1;
 const label=mine?(mine.current?"You endorse version "+version:
  version===null?"Manage private endorsement":"You endorse an earlier version · "+version):"Review for private endorsement";
 async function submit(){
  setError("");
  try{
   await save(mine?{action:"withdraw-endorsement",endorsementId:mine.id}:{action:"endorse",version:support!.version});
  }catch(e){setError(e instanceof Error?e.message:"Please reload this workshop.")}
 }
 return <details className={styles.card}>
  <summary>{label}</summary>
  <p>Only you see this choice in HumanLand. It adds no vote or influence. Asking a question or citing a source never endorses anything.</p>
  {mine&&!mine.current&&support&&<p><strong>Your endorsement does not cover version {support.correctionCount+1}.</strong> Withdraw it to review the new version.</p>}
  {version!==null&&<div className={styles.statement}>
   <strong>{item.author} · Version {version}</strong>
   <p>{item.body}</p>
   {item.revisions.filter(r=>r.kind==="CORRECTION").slice(0,count!).map((r,i)=>
    <div key={r.id}><strong>Correction {i+1}</strong><p>{r.body}</p></div>)}
  </div>}
  {!mine&&<p>Confirm only if you support the wording above, including any corrections shown. Later changes require a new decision.</p>}
  <button type="button" className="outline" disabled={disabled} onClick={submit}>
   {mine?"Withdraw endorsement":"Endorse version "+version+" privately"}
  </button>
  {error&&<p role="alert">{error}</p>}
 </details>;
}
