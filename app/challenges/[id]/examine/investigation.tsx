"use client";
import {useRef,useState} from "react";
import type {Inquiry} from "../../../../lib/issues/water-inquiry";
import {reviewStatus,shortfall,waterPath} from "../../../../lib/issues/claim-review";
import s from "./investigation.module.css";
import {traceSourceGraph,type SourceNode,type SourceLink} from "../../../../lib/issues/source-provenance";

const steps=["Trace the claim","Check the routes","Review the plans"];
const objections=["The article gives no map date.","The wording suggests a second survey."];
const choices=["The service gap estimate","The access pledge","Both plans"];


function Citation({item,offline}:{item:Inquiry["map"];offline:boolean}){
  return <details className={s.citation}>
    <summary>Original record · Edition {item.edition}</summary>
    <p>{item.finding}</p>
    <p><strong>{item.source.title}</strong> · {item.source.date}</p>
    <p>{item.source.method}</p><p>{item.source.finding}</p>
    <p><strong>Limit</strong> · {item.source.limit}</p>
    <p><strong>Disagreement</strong> · {item.dissent}</p>
    {!offline&&<a href={waterPath+"?edition="+item.edition} target="_blank" rel="noopener noreferrer">Full edition {item.edition} (new tab) ↗</a>}
  </details>;
}

function HouseCount({inquiry:q,audited}:{inquiry:Inquiry;audited:boolean}){
  const {total,target}=q.plan.measure;
  const count=audited?q.after:q.before;
  return <aside className={s.figure} aria-label="Homes within ten minutes">
    <small>{audited?"After the walk · Edition 6":"On the map · Edition 5"}</small>
    <p><strong>{count}</strong> of {total} homes</p>
    <div className={s.grid} aria-hidden="true">
      {Array.from({length:total},(_,i)=>
        <i key={i} className={i<count?s.counted:i<q.before?s.excluded:undefined}/>)}
    </div>
    <div className={s.key}><i className={s.counted}/>{count} counted</div>
    {audited&&<div className={s.key}><i className={s.excluded}/>{q.before-count} ruled out by the gate</div>}
    <div className={s.key}><i/>{total-q.before} outside the mapped area</div>
    <div className={s.target}>Target <b>{target}</b><span>{shortfall(target,count)} short</span></div>
  </aside>;
}

export default function Investigation({inquiry:q,offline=false}:{inquiry:Inquiry;offline?:boolean}){
  const [step,setStep]=useState(0);
  const [reason,setReason]=useState("");
  const [choice,setChoice]=useState("");
  const [review,setReview]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const {map,walk,plan,before,after,articles,decisions}=q;
  const {target,total}=plan.measure;
  const origin=map.digest+"#measure.observed";
  const nodes:SourceNode[]=[{id:"gazette",kind:"publication"},{id:"bulletin",kind:"publication"},{id:"briefing",kind:"publication"},{id:origin,kind:"dataset"}];
  const links:SourceLink[]=[
    {id:"gazette-map",from:"gazette",to:origin,status:"accepted",attribution:"human",reason:"Fictional explicit map citation"},
    {id:"bulletin-briefing",from:"bulletin",to:"briefing",status:reason?"disputed":"accepted",attribution:"human",reason:reason||"Fictional briefing citation"},
    {id:"briefing-map",from:"briefing",to:origin,status:"accepted",attribution:"human",reason:"Fictional briefing cites the map"}
  ];
  const provenance=traceSourceGraph(nodes,links,["gazette","bulletin"]);
  const origins=provenance.origins.length,unresolved=provenance.unresolved.length;
  const gap=shortfall(target,before),revised=shortfall(target,after);
  const [estimate,pledge]=decisions;
  function go(index:number){
    setStep(index);
    requestAnimationFrame(()=>heading.current?.focus());
  }
  function reset(){
    setReason("");setChoice("");setReview(false);go(0);
  }

  return <div className={s.case}>
    <div className={s.top}>
      {offline?<b>HumanLand · World challenges</b>:<a href={waterPath}>← Latest Water edition</a>}
      <span>Fictional exercise · Alder Bay</span>
    </div>
    <header className={s.hero}>
      <small>Investigating</small>
      <h1>Can all {before} routes actually be walked?</h1>
      <p>The town counted homes within a ten-minute walk of free water. Follow the claim from a map to a decision.</p>
      <p className={s.privacy}>Asking adds no endorsement. Your choices stay on this page and reset on reload.</p>
    </header>
    <nav className={s.steps} aria-label="Investigation steps">
      {steps.map((name,i)=><button key={name} onClick={()=>go(i)} aria-current={i===step?"step":undefined}>
        <span>{i+1}</span>{name}
      </button>)}
    </nav>
    <div className={s.columns}>
      <section className={s.panel} aria-labelledby="stage">
        <small>Step {step+1} of 3</small>
        <h2 id="stage" tabIndex={-1} ref={heading}>{["Do two reports mean two counts?","What did the map miss?","Which plan needs a second look?"][step]}</h2>
        {step===0&&<>
          <p>Two fictional articles tell a similar story. Look at where each number came from.</p>
          <div className={s.reports}>
            {articles.map((article,i)=><div key={article.title}>
              <h3>{article.title}</h3><p>“{article.text}”</p>
              <b>{i===1?(reason?"Link disputed":"Cites a briefing"):"Cites the route map"}</b>
            </div>)}
          </div>
          <div className={s.origin} role="status">
            <h3>{articles.length} articles · {origins} known origin{origins===1?"":"s"}</h3>
            <p>{unresolved?"One link is disputed. No second count has been established.":"Both articles draw on the same route count. Neither adds another observation."}</p>
            <p><strong>{map.source.title}</strong> · {map.source.date}</p>
            <p>{map.source.limit}</p>
            <p><strong>Assumption</strong> · {map.assumption}</p>
          </div>
          <details className={s.citation}>
            <summary>Trace the citation paths</summary>
            <p>Fictional relationships, not independently verified evidence.</p>
            <p>Gazette → route map</p>
            <p>Bulletin → town briefing → route map</p>
            <ul>{links.map(link=><li key={link.id}>{link.id}: {link.status} — {link.reason}</li>)}</ul>
            <p>Independence: unknown. Different publications do not establish independent observations.</p>
          </details>
          <Citation item={map} offline={offline}/>
          <details className={s.citation}>
            <summary>Challenge the Bulletin’s source link</summary>
            <p>Try a possible objection. The original citation stays visible and the dispute stays open.</p>
            <fieldset><legend>Why question the link?</legend>
              {objections.map(r=><label key={r}><input type="radio" name="objection" checked={reason===r} onChange={()=>setReason(r)}/>{r}</label>)}
            </fieldset>
            {reason&&<button className={s.bare} onClick={()=>setReason("")}>Restore the suggested link</button>}
          </details>
          <p><strong>What would change the count?</strong> Walk the mapped routes while the taps are open and time any detours.</p>
        </>}
        {step===1&&<>
          <p>{walk.reason} The walkers tested the routes that depended on the gate.</p>
          <div className={s.origin}>
            <h3>{walk.source.title} · {walk.source.date}</h3>
            <p>{walk.source.method}</p><p>{walk.source.finding}</p>
            <p><strong>Still unknown</strong> · {walk.source.limit}</p>
          </div>
          <h3>Who can act?</h3>
          <p>The water board runs the taps. Parks staff control the gate. The board has an interest in meeting its target. Who checked the routes and what motivated them remain unknown.</p>
          <div className={s.caution}><h3>Objection still open</h3><p>{walk.dissent}</p></div>
          <p><strong>What would you test next?</strong> {walk.assumption} Compare weekend walks and routes accessible to wheelchair users.</p>
          <Citation item={map} offline={offline}/><Citation item={walk} offline={offline}/>
        </>}
        {step===2&&<>
          <p>The map counted {before} homes. The audit counted {after}. Check which decision depended on the old count.</p>
          <div className={s.reports}>
            <div><h3>{estimate.title}</h3><p>The water board planned to reach {gap} more homes to meet its target.</p><b>Uses {before} · Edition 5</b></div>
            <div><h3>{pledge.title}</h3><p>The town set a goal of reaching {target} homes before starting the trial.</p><b>Uses {target} · Edition 4</b></div>
          </div>
          <fieldset><legend>Which would you flag for review?</legend>
            {choices.map(c=><label key={c}><input type="radio" name="decision" checked={choice===c}
              onChange={()=>{setChoice(c);setReview(false)}}/>{c}</label>)}
          </fieldset>
          <div role="status">
            {choice&&<div className={s.origin}>
              <h3>{choice===choices[0]?"You traced the changed number.":"Follow the number that changed."}</h3>
              <p><strong>{reviewStatus(estimate,map,walk)} · {estimate.title}</strong> used the original {before}. A review asks someone to check the arithmetic. It leaves the plan in place.</p>
              <p><strong>{reviewStatus(pledge,map,walk)} · {pledge.title}</strong> cites the original target of {target}. The walk measured access.</p>
            </div>}
          </div>
          {choice&&<button className={s.action} aria-expanded={review} onClick={()=>setReview(!review)}>{review?"Hide the board’s review":"Read the board’s review"}</button>}
          {review&&<section className={s.review} aria-label="Fictional board review">
            <small>Example decision · Water board</small><h3>Revise the estimate, keep the target</h3>
            <p>Original gap · {target} − {before} = {gap} homes</p>
            <p><strong>Revised gap · {target} − {after} = {revised} homes</strong></p>
            <p>{total-after} homes remain outside the measured area. Reaching {revised} more meets the pledge but still leaves {total-target} outside it.</p>
            <p>The target stands because it was set before the count. Ask Parks to check gate hours before the board chooses another site.</p>
            <p><strong>Unresolved</strong> · {walk.dissent}</p>
          </section>}
          <Citation item={plan} offline={offline}/><Citation item={map} offline={offline}/><Citation item={walk} offline={offline}/>
        </>}
        {reason&&<div className={s.caution}><strong>Open source dispute · East Park Bulletin</strong><p>{reason}</p><p>The walking audit cannot settle which map the article used.</p></div>}
        <div className={s.footer}>
          {step>0&&<button className={s.bare} onClick={()=>go(step-1)}>← Back</button>}
          {step<2?<button className={s.action} onClick={()=>go(step+1)}>{step===0?"See the walking audit":"Follow the correction"} →</button>:
            <button className={s.bare} onClick={reset}>Start over</button>}
        </div>
      </section>
      <HouseCount inquiry={q} audited={step>0}/>
    </div>
  </div>;
}
