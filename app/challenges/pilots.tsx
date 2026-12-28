import {useState} from "react";
import {pilotFor,localGuide,monthlyThreshold,type Pilot} from "@/lib/investigations/pilots";
import {promptId} from "@/lib/investigations/categories";
import {placeLabel,type Place} from "@/lib/investigations/place";
import {Evidence} from "./evidence";
import s from "./pilots.module.css";

function Guide({pilot,place}:{pilot:Pilot;place:Place}){
  const guide=localGuide(pilot.label,place);
  const [hours,setHours]=useState<35|40>(40);
  if(!guide)return place.city && pilot.sources.length ? <p>No local record here yet. The sources above cover a wider area.</p>:null;
  return <div className={s.guide}>
    <a href={guide.url} rel="noopener noreferrer" target="_blank">{guide.name} ↗</a>
    {guide.wage!==undefined?<div>
      <p>Try two earners at {guide.currency} {guide.wage.toFixed(2)} per hour for 52 paid weeks.</p>
      <label>Weekly hours each <select value={hours} onChange={e=>setHours(e.target.value==="35"?35:40)}>
        <option>40</option><option>35</option>
      </select></label>
      <p aria-live="polite">30% of monthly gross pay · <b>{guide.currency} {monthlyThreshold(guide.wage,hours)}</b></p>
      <p>Illustration only. The rent and wage years differ. Check taxes, utilities and essentials before drawing a conclusion.</p>
    </div>:<p>A directory entry does not confirm appointment availability.</p>}
  </div>;
}

export function PilotPanel({label,place,usePlace}:{label:string;place:Place;usePlace:boolean}){
  const pilot=pilotFor(label);
  if(!pilot)return null;
  const topic=promptId(label);
  return <article id="pilot-panel" className={s.panel} tabIndex={-1} aria-labelledby="pilot-question">
    <small>Open question · {placeLabel(place)||"Canada and the United States"}</small>
    <h3 id="pilot-question">{pilot.question}</h3>
    <p>{pilot.progress}</p>
    <div className={s.columns}>
      <div>
        <h4>What the sources show</h4>
        <Evidence label={label} place={place}/>
        {pilot.sources.filter(row=>!place.country||row.country===place.country).map(row=>
          <div className={s.record} key={row.country}>
            <b>{row.country} · {row.period}</b>
            <p>{row.observation}</p>
            <a href={row.url} rel="noopener noreferrer" target="_blank">{row.publisher} ↗</a>
          </div>)}
        {pilot.sources.length>0&&!place.country&&<p>These reports measure different things. Avoid ranking the countries by these figures.</p>}
        <Guide key={label+placeLabel(place)} pilot={pilot} place={place}/>
      </div>
      <div>
        <h4>What’s open to debate</h4><p>{pilot.disputed}</p>
        <h4>What’s missing</h4><p>{pilot.missing}</p>
        <div className={s.task}>
          <h4>One thing you can check</h4><p>{pilot.task}</p>
          <a href={"/challenges/review?topic="+topic+"#compose"}>Add or challenge evidence →</a>
        </div>
        <details><summary>One possible solution to test</summary>
          <p>{pilot.experiment}</p>
        </details>
        <p><a href={"/account-workshops?topic="+topic+(usePlace?"#use-place":"")}>Discuss in a private workshop →</a></p>
        <p>Sign in to contribute. You can edit the topic question before creating a workshop. No evidence or conclusions are submitted for you.</p>
      </div>
    </div>
    <small>Editorial starting points · December 2026 · Awaiting local evidence and participant review</small>
  </article>;
}
