"use client";
import {useState,type ReactNode} from "react";
import {trial,discussionUrl,type WorkshopOptions} from "../../../lib/simulations/trial";
import {chosen,compare,proposal,sweep,type Model,type Proposal} from "../../../lib/simulations/model";
import {simulationPath,simulations} from "../../../lib/simulations/catalogue";
import s from "./simulation.module.css";

type Exercise<P extends object,C extends number>={
  workshop?:WorkshopOptions<P,C>;
  model:Model<P,C>;copy:Proposal<P,C>;offline?:boolean;art:ReactNode;
  topic:string;question:ReactNode;heading:string;intro:string;
  condition:string;conditionOption:(c:C)=>string;conditionHelp:string;context:(c:C)=>string;
  metric:string;comparison:string;loss:string;table:string;column:string;
  method:string;rules:string;stress:string;
  takeaway:(plan:P,counts:number[])=>string;
  prompt:(plan:P)=>string;limits:string;
};

function download(filename:string,text:string){
  const url=URL.createObjectURL(new Blob([text],{type:"text/markdown;charset=utf-8"}));
  const a=document.createElement("a");
  a.download=filename;a.href=url;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function Simulation<P extends object,C extends number>(props:Exercise<P,C>){
  const {model,copy,offline,workshop}=props;
  const {listing,initial,total,target,conditions,controls,label,unit}=model;
  const [plan,setPlan]=useState(workshop?.start?.plan??initial);
  const [reference,setReference]=useState(workshop?.start?.reference??initial);
  const [condition,setCondition]=useState<C>(workshop?.start?.condition??conditions[0]);
  const {current,other,rows,gained,lost,losses}=compare(model,plan,reference,condition);
  const snapshot=trial(model,{plan,reference,condition});
  const same=(Object.keys(initial) as (keyof P)[]).every(key=>plan[key]===reference[key]);
  const scenarios=sweep(model,plan);
  function reset(){setPlan(initial);setReference(initial);setCondition(conditions[0])}

  return <div className={s.lab} data-simulation={listing.slug}>
    <div className={s.top}>
      {workshop?<b>Workshop experiment</b>:offline?<b>HumanLand · Projects</b>:<a href="/projects">← All projects</a>}
      <span>Fictional simulation · {workshop?"Private preview":"No sign-in"}</span>
    </div>
    <header className={s.hero}>
      <div><small>{props.topic}</small><h1>{listing.title}</h1><p>{props.question}</p></div>
      {props.art}
    </header>

    <div className={s.layout}>
      <section className={s.card} aria-label="Plan controls">
        <h2>{props.heading}</h2>
        <p>{props.intro}</p>
        <a className={s.mobile} href="#service" onClick={e=>{if(workshop){e.preventDefault();document.getElementById("service")?.focus()}}}>{current.count} of {total} {unit} · {lost} lost · See results ↓</a>
        {controls.map(({legend,options},index)=><fieldset key={legend} className={options.some(o=>o.detail)?s.route:s.choices}>
          <legend>{legend}</legend>
          {options.map(o=><label key={o.label}>
            <input type="radio" name={"plan-"+index} checked={chosen(plan,o)} onChange={()=>setPlan({...plan,...o.patch})}/>
            <span>{o.detail?<><b>{o.label}</b>{o.detail}</>:o.label}</span>
          </label>)}
        </fieldset>)}
        <fieldset className={s.choices}>
          <legend>{props.condition}</legend>
          {conditions.map(c=><label key={c}><input type="radio" name="condition" checked={condition===c}
            onChange={()=>setCondition(c)}/><span>{props.conditionOption(c)}</span></label>)}
        </fieldset>
        <p>{props.conditionHelp}</p>
        <div className={s.actions}>
          <button className={s.primary} disabled={same} onClick={()=>setReference(plan)}>Compare against this plan</button>
          <button onClick={reset}>Reset</button>
        </div>
        <p className={s.note}>{same?"Change the plan to compare it with this one.":"Keep this plan as the comparison while you test another option."}</p>
      </section>

      <section id="service" tabIndex={-1} className={s.card} aria-label="Plan comparison">
        <div className={s.outcome} role="status" aria-atomic="true">
          <small>{props.metric}</small>
          <div className={s.count}><strong>{current.count}</strong> of {total}<b>{current.met?"Target met":target-current.count+" short"}</b></div>
          <div className={s.track} aria-hidden="true"><div style={{width:current.count/total*100+"%"}}/><i style={{left:target/total*100+"%"}}/></div>
          <p>{current.summary}</p>
          {current.warning&&<div className={s.caveat}>{current.warning}</div>}
          <p><b>{gained} gained · {lost} lost</b> against {other.count} in the comparison plan.</p>
          {lost>0&&<div className={s.loss}>{props.loss} · {losses.map(r=>r.name).join(", ")}</div>}
        </div>
        <h2>{props.comparison}</h2>
        <p><b>Comparison</b> · {label(reference)}<br/><b>Your plan</b> · {label(plan)}</p>
        <p>{props.context(condition)}</p>
        <table aria-label={props.table}>
          <thead><tr><th scope="col">{props.column}</th><th scope="col">Compare</th><th scope="col">Your plan</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.id}>
            <th scope="row">{r.name}<span>{r.detail}</span></th>
            <td>{r.previous}</td>
            <td>{r.result}{r.change!=="Same"&&<b data-change={r.change}>{r.change}</b>}</td>
          </tr>)}</tbody>
        </table>
        <details>
          <summary>{props.method}</summary>
          <p>{props.rules}</p>
          <ul>{rows.filter(r=>r.calculation).map(r=><li key={r.id}>{r.calculation}</li>)}</ul>
        </details>
      </section>
    </div>

    <section className={s.card} aria-labelledby="stress">
      <h2 id="stress">{props.stress}</h2>
      <p>{props.takeaway(plan,scenarios.map(r=>r.count))}</p>
      <div className={s.scenarios}>{scenarios.map(r=><div key={r.condition} data-current={r.condition===condition}>
        <span>{r.label}</span><strong>{r.count} {unit}</strong>
        <span>{r.met?"Target met":target-r.count+" short"}</span>
      </div>)}</div>
      <h3>What would you ask the town to test?</h3>
      <p>{props.prompt(plan)}</p>
      <div className={s.actions}>
        <button className={s.primary} onClick={()=>download(copy.filename,proposal(model,copy,plan,reference,condition))}>Download trial proposal (.md)</button>
        {!offline&&!workshop&&<a href={"/challenges/"+listing.issueId+"?edition="+listing.edition+"#experiment"}>Read the original {listing.topic} trial →</a>}
      </div>
      <p className={s.note}>{props.limits} {workshop?"Close to leave without changing your draft.":"Download to keep a copy before leaving."}</p>
      {workshop?.review?<div className={s.actions}>
        <button type="button" className={s.primary} onClick={()=>workshop.review?.(snapshot)}>Preview for my draft →</button>
      </div>:!offline&&!workshop&&<div className={s.discuss}>
        <h3>Bring this comparison to a workshop</h3>
        <p>Discuss what the model misses. Choose a private workshop or start one from {listing.topic} edition {listing.edition}. You’ll review the result before adding it to a draft.</p>
        <a href={discussionUrl(listing,snapshot.code)}>Discuss this comparison →</a>
      </div>}
      {!offline&&!workshop&&<nav className={s.actions} aria-label="Other simulations">
        {simulations.filter(item=>item.slug!==listing.slug).map(item=><a key={item.slug} href={simulationPath(item)}>Try {item.title} →</a>)}
      </nav>}
    </section>
  </div>;
}
