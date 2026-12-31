"use client";
import {useState} from "react";
import {compareDistribution} from "@/lib/investigations/gambling";
import {Figure} from "@/app/components/figure";
import {figure} from "@/lib/figures";
import s from "./gambling.module.css";

export default function Comparison(){
  const [decline,setDecline]=useState(10);
  const [coverage,setCoverage]=useState(50);
  const {remaining,loss,replacement,gap}=compareDistribution(decline,coverage);
  return <section id="scenario" className={s.scenario} aria-labelledby="scenario-title">
    <small>What if? · Hypothetical year · CAD</small>
    <h2 id="scenario-title">How much would need replacing?</h2>
    <p>Hold public spending steady. Start with the 2024/25 provincial distribution. Choose a decline and how much of the shortfall another source could cover.</p>
    <div className={s.split}>
      <div className={s.controls}>
        <label htmlFor="decline">Decline in distribution <b>{figure(decline,"percent").short}</b></label>
        <input type="range" id="decline" min="0" max="100" step="1" value={decline}
          aria-valuetext={decline+" percent lower"} onChange={e=>setDecline(e.currentTarget.valueAsNumber)}/>
        <label htmlFor="replace">Share of loss replaced <b>{figure(coverage,"percent").short}</b></label>
        <input type="range" id="replace" min="0" max="100" step="1" value={coverage}
          aria-valuetext={coverage+" percent of the loss"} onChange={e=>setCoverage(e.currentTarget.valueAsNumber)}/>
        <button type="button" onClick={()=>{setDecline(10);setCoverage(50)}}>Reset scenario</button>
      </div>
      <div className={s.result} role="status" aria-atomic="true">
        <span>Remaining funding gap</span>
        <strong><Figure value={gap} unit="CAD"/></strong>
        <div className={s.bar} aria-hidden="true">
          <i style={{width:100-decline+"%"}}/>
          <i style={{width:decline*coverage/100+"%"}}/>
        </div>
        <dl>
          <div><dt>Distribution left</dt><dd><Figure value={remaining} unit="CAD"/></dd></div>
          <div><dt>Lost income</dt><dd><Figure value={loss} unit="CAD"/></dd></div>
          <div><dt>Replacement funds</dt><dd><Figure value={replacement} unit="CAD"/></dd></div>
        </dl>
      </div>
    </div>
    <details><summary>How the estimate works</summary>
      <p>Lost income equals the distribution multiplied by the decline. Subtract replacement funds to get the gap. For amounts of a million dollars or more, the full amount appears below the rounded figure. Calculations use the full amounts.</p>
      <p>This exercise assumes no other budget changes. It excludes changes in service demand, social costs, taxes, operator expenses and individual revenue-sharing agreements. A 10% fall in gambling harm need not cause a 10% drop in the distribution.</p>
    </details>
    <p className={s.note}>Try covering the loss with reserves for one year. What would pay for the second year? Compare a recurring tax or a shift in spending. Who would pay more or lose services?</p>
  </section>;
}
