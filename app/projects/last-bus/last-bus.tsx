"use client";
import {useState} from "react";
import {comparePlans,departures,handovers,housingId,label,routes,simulate,target,time,total,trial,trialNote,
  type Handover,type Plan,type Route} from "../../../lib/last-bus";
import {Night} from "./night";
import s from "./bus.module.css";

function download(plan:Plan,reference:Plan,delay:Handover){
  const url=URL.createObjectURL(new Blob([trialNote(plan,reference,delay)],{type:"text/markdown;charset=utf-8"}));
  const a=document.createElement("a");
  a.download="HumanLand-Last-Bus.md";
  a.href=url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function LastBus({offline=false}:{offline?:boolean}){
  const [plan,setPlan]=useState<Plan>(trial);
  const [reference,setReference]=useState<Plan>(trial);
  const [delay,setDelay]=useState<Handover>(0);
  const {current,other,rows,gained,lost,losses}=comparePlans(plan,reference,delay);
  const same=plan.route===reference.route&&plan.departure===reference.departure;
  const caught=current.ready<=plan.departure;
  const limits=handovers.map(d=>({delay:d,count:simulate(plan,d).count}));
  const best=limits.filter(l=>l.count>=target).at(-1);
  function reset(){setPlan(trial);setReference(trial);setDelay(0)}

  return <div className={s.lab}>
    <div className={s.top}>
      {offline?<b>HumanLand · Projects</b>:<a href="/projects">← All projects</a>}
      <span>Fictional simulation · No sign-in</span>
    </div>
    <header className={s.hero}>
      <div>
        <small>Housing &amp; transit</small>
        <h1>The Last Bus</h1>
        <p>A hospital shift ends at midnight. Can you get workers to at least <strong>30 of 40 homes by 00:30</strong> without leaving a neighbourhood behind?</p>
      </div>
      <Night/>
    </header>

    <div className={s.layout}>
      <section className={s.card} aria-label="Timetable controls">
        <h2>Design a night service</h2>
        <p>Try moving the last bus 15 minutes later. Then change the route or the time it takes to finish a shift.</p>
        <a className={s.mobile} href="#service">{current.count} of {total} homes · {lost} lost · See results ↓</a>
        <fieldset className={s.route}>
          <legend>Which route?</legend>
          {(Object.keys(routes) as Route[]).map(key=><label key={key}>
            <input type="radio" name="route" checked={plan.route===key} onChange={()=>setPlan({...plan,route:key})}/>
            <span><b>{routes[key].name}</b>{routes[key].detail}</span>
          </label>)}
        </fieldset>
        <fieldset className={s.choices}>
          <legend>Last bus leaves the hospital</legend>
          {departures.map(d=><label key={d}><input type="radio" name="departure" checked={plan.departure===d}
            onChange={()=>setPlan({...plan,departure:d})}/><span>{time(d)}</span></label>)}
        </fieldset>
        <fieldset className={s.choices}>
          <legend>Time spent handing over the shift</legend>
          {handovers.map(d=><label key={d}><input type="radio" name="delay" checked={delay===d}
            onChange={()=>setDelay(d)}/><span>{d} min</span></label>)}
        </fieldset>
        <p>Allow another five minutes to walk to the stop. The deadline stays at 00:30 for everyone.</p>
        <div className={s.actions}>
          <button className={s.primary} disabled={same} onClick={()=>setReference(plan)}>Compare against this plan</button>
          <button onClick={reset}>Reset</button>
        </div>
        <p className={s.note}>{same?"Change a setting to compare another timetable.":"Keep this route and departure as the comparison while you test another option."}</p>
      </section>

      <section id="service" tabIndex={-1} className={s.card} aria-label="Service comparison">
        <div className={s.outcome} role="status" aria-atomic="true">
          <small>Homes within reach</small>
          <div className={s.count}><strong>{current.count}</strong> of {total}<b>{current.met?"Target met":target-current.count+" short"}</b></div>
          <div className={s.track} aria-hidden="true"><div style={{width:current.count/total*100+"%"}}/><i style={{left:target/total*100+"%"}}/></div>
          <p>At the stop by {time(current.ready)} · {caught?"Catches":"Misses"} the {time(plan.departure)} bus.</p>
          <p><b>{gained} gained · {lost} lost</b> against {other.count} in the comparison plan.</p>
          {lost>0&&<div className={s.loss}>Lost access · {losses.map(r=>r.name).join(", ")}</div>}
        </div>
        <h2>Who gets home in time?</h2>
        <p><b>Comparison</b> · {label(reference)}<br/><b>Your plan</b> · {label(plan)}</p>
        <p>Both use the same {delay}-minute handover.</p>
        <table aria-label="Arrival times by neighbourhood">
          <thead><tr><th scope="col">Area</th><th scope="col">Compare</th><th scope="col">Your plan</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.name}>
            <th scope="row">{r.name}<span>{r.homes} homes{r.walk?" · walk":""}</span></th>
            <td>{r.previous}</td>
            <td>{r.result}{r.change!=="Same"&&<b data-change={r.change}>{r.change}</b>}</td>
          </tr>)}</tbody>
        </table>
        <details>
          <summary>Check the travel times</summary>
          <p>Station Lane takes 12 minutes on foot after handover. For every other area, boarding at departure counts. Add riding and walking time to the departure time. A 00:30 arrival qualifies.</p>
          <ul>{rows.filter(r=>!r.walk).map(r=><li key={r.name}>{r.name} · {r.minutes===null?"No stop":r.minutes+" min after boarding"}</li>)}</ul>
        </details>
      </section>
    </div>

    <section className={s.card} aria-labelledby="late">
      <h2 id="late">What if the shift runs late?</h2>
      <p>{!best?"This schedule misses the target even with no handover.":best.delay===0?
        "Only an immediate departure from the ward meets the target in these scenarios.":
        "This plan meets the target through a "+best.delay+"-minute handover in the scenarios below."}</p>
      <div className={s.scenarios}>{limits.map(l=><div key={l.delay} data-current={l.delay===delay}>
        <span>{l.delay} min handover</span>
        <strong>{l.count} homes</strong>
        <span>{l.count>=target?"Target met":target-l.count+" short"}</span>
      </div>)}</div>
      <h3>What would you ask the town to test?</h3>
      <p>{plan.route==="bridge"?"Who could keep the bridge open and accessible at night?":plan.route==="express"?"How would Mill Row workers get home if the bus skipped their stop?":"Could the hospital and transit agency coordinate handover and departure times?"} Check weekend service and keep daytime trips running.</p>
      <div className={s.actions}>
        <button className={s.primary} onClick={()=>download(plan,reference,delay)}>Download trial proposal (.md)</button>
        {!offline&&<a href={"/challenges/"+housingId+"?edition=3#experiment"}>Read the original Housing trial →</a>}
      </div>
      <p className={s.note}>Housing edition 3 reported 24 reachable listings, up from 12. The area names, travel times and route choices here are invented to explore alternatives. The model cannot show lease availability, costs or actual ridership. Your choices reset on reload. Only a download keeps a copy.</p>
    </section>
  </div>;
}
