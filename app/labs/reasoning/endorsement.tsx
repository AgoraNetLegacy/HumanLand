"use client";

import {useState} from "react";
import {decide,statusFor,type PracticeClaim,type PracticeState} from "@/lib/endorsement-practice";
import s from "./endorsement.module.css";

type Example={claim:PracticeClaim;finding:string;limit:string};

export default function EndorsementPractice({before,after}:{before:Example;after:Example}){
  const [history,setHistory]=useState<PracticeState>({});
  const [revealed,setRevealed]=useState(false);
  const [asked,setAsked]=useState(false);
  const [pending,setPending]=useState<number|null>(null);
  return <section id="endorsement" className={s.lab} aria-label="Endorsement practice">
    <small>Fictional practice · This tab only</small>
    <h2>Does support follow a correction?</h2>
    <p>Try asking about the route count, then decide whether to support that exact number. Nothing here records a workshop vote or affects a participant.</p>
    <div className={s.pair}>
      {(revealed?[before,after]:[before]).map(({claim,finding,limit},i)=>{
        const status=statusFor(history,claim);
        const historical=revealed && i===0;
        return <article key={claim.digest} aria-label={"Water edition "+claim.edition}>
          <small>Edition {claim.edition} · {historical?"Earlier count":i?"Walking audit":"Route map"}</small>
          <h3>{claim.value} homes within ten minutes</h3>
          <p>{finding}</p>
          <p><strong>Limit</strong> · {limit}</p>
          <p role="status">{status==="supported"?"You supported the count in edition "+claim.edition+".":
            status==="withdrawn"?"Support withdrawn for edition "+claim.edition+".":"No endorsement for edition "+claim.edition+"."}</p>
          {i===0&&<><button type="button" aria-expanded={asked} onClick={()=>setAsked(!asked)}>Ask about the routes</button>
            {asked&&<p>Could residents use every gate during service hours? Asking leaves your support unchanged.</p>}</>}
          {status==="supported"?<button type="button" onClick={()=>setHistory(h=>decide(h,claim,"withdraw"))}>Withdraw support for edition {claim.edition}</button>
            :!historical && status==="unmarked" && (pending===i?
              <div className={s.check}>
                <p>Support the count of {claim.value} homes in edition {claim.edition} only? Later revisions need a separate decision.</p>
                <button type="button" onClick={()=>{setHistory(h=>decide(h,claim,"support"));setPending(null);}}>Confirm support for edition {claim.edition}</button>
                <button type="button" onClick={()=>setPending(null)}>Cancel</button>
              </div>:
              <button type="button" onClick={()=>setPending(i)}>Consider supporting edition {claim.edition}</button>)}
        </article>;
      })}
    </div>
    {!revealed?<button type="button" onClick={()=>{setPending(null);setRevealed(true);}}>Reveal the correction</button>:
      <p role="status">The gate changed the count from {before.claim.value} to {after.claim.value}. Earlier support stays with the earlier number. You can still withdraw it.</p>}
    <button type="button" onClick={()=>{setHistory({});setRevealed(false);setPending(null);setAsked(false);}}>Reset practice</button>
  </section>;
}
