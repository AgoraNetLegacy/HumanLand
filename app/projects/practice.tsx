"use client";
import {useState} from "react";
import {meetsTarget} from "@/lib/project-fields";
import s from "./projects.module.css";

export function Practice(){
  const [homes,setHomes]=useState(72);
  const met=meetsTarget("MIN","90",String(homes));
  return <div className={s.practice}>
    <small>Try a different outcome</small>
    <label htmlFor="homes">Homes within a 10-minute walk</label>
    <div className={s.score}><strong>{homes}</strong> / 100 homes</div>
    <input id="homes" type="range" min="0" max="100" value={homes} onChange={e=>setHomes(Number(e.target.value))}/>
    <div className={s.scale}><span>0</span><span>Target ≥ 90</span><span>100</span></div>
    <p role="status">{met?"Target met":`Target missed by ${90-homes} homes`}</p>
    <button type="button" onClick={()=>setHomes(72)}>Reset to 72 homes</button>
    <p>This simulation stays in your browser. The fictional record stays the same.</p>
  </div>;
}

export function IntroductionPractice(){
  const [step,setStep]=useState<"ask"|"accept"|"decline"|"report"|"end">("ask");
  const outcomes={
    ask:"You both opted in. No message has been sent.",
    accept:"You accepted. You can now take turns exchanging up to ten short project notes.",
    decline:"You declined. River still sees the same sent request and receives no notice.",
    report:"You blocked River before joining. In a workshop, a report would go to the local review queue.",
    end:"You ended the conversation. Neither person can reopen the notes."
  };
  return <section className={s.example} aria-labelledby="sample-intro">
    <div>
      <small>Fictional exercise · Nothing is saved</small>
      <h2 id="sample-intro">Try a volunteer introduction</h2>
      <p>You volunteered to review the refill locations. River would like to compare notes with you.</p>
    </div>
    <div className={s.sample}>
      <p role="status">{outcomes[step]}</p>
      {step==="accept"&&<p className={s.bubble}><strong>River</strong> · Could we walk the nine routes again when the gate is locked?</p>}
      <div className={s.actions}>
        {step==="ask"?<>
          <button className={s.primary} onClick={()=>setStep("accept")}>Accept</button>
          <button onClick={()=>setStep("decline")}>Decline quietly</button>
          <button onClick={()=>setStep("report")}>Report and block</button>
        </>:step==="accept"?<button onClick={()=>setStep("end")}>End conversation</button>:
          <button onClick={()=>setStep("ask")}>Try another choice</button>}
      </div>
    </div>
  </section>;
}
