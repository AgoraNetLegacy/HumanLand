"use client";
import {gamblingTopic} from "@/lib/investigations/gambling";
import {ValueLinks} from "@/app/components/value-links";
import {promptValues} from "@/lib/prompt-values";
import {useEffect,useState} from "react";
import {categories,promptId} from "@/lib/investigations/categories";
import {linksFor} from "@/lib/investigations/links";
import type {issues} from "@/lib/investigations/review-targets";
import {readPlace,scopedQuestion,noPlace} from "@/lib/investigations/place";
import {Evidence} from "../evidence";
import s from "./map.module.css";

export default function Explorer({issue}:{issue:typeof issues[number]}){
  const [place,setPlace]=useState(noPlace);
  useEffect(()=>setPlace(readPlace()??noPlace),[]);
  const edges=linksFor(issue.label);
  const incoming=edges.filter(edge=>edge.to===issue.label);
  const outgoing=edges.filter(edge=>edge.from===issue.label);
  const [edge,setEdge]=useState(incoming[0]??outgoing[0]);
  const peer=edge.from===issue.label?edge.to:edge.from;
  function group(title:string,items:typeof edges,inbound:boolean){
    return <section className={s.group}>
      <h2>{title}</h2>
      {items.length===0&&<p>No proposed links in this direction yet.</p>}
      {items.map(item=><button type="button" key={item.id} aria-pressed={item.id===edge.id}
        aria-controls="test-link" onClick={()=>{
          setEdge(item);
          if(window.matchMedia("(max-width:820px)").matches){
            requestAnimationFrame(()=>document.getElementById("test-link")?.scrollIntoView({block:"nearest"}));
          }
        }}>
        {inbound?item.from:item.to}<span aria-hidden="true">{inbound?" →":" ↗"}</span>
      </button>)}
    </section>;
  }
  return <main className={"content product-content "+s.main}>
    <a href={"/challenges#"+issue.topic}>← Back to the question</a>
    <h1>Explore connections</h1>
    <ValueLinks entry={promptValues.get(issue.topic)} why/>
    <p>Choose a possible cause or effect to see how to test it. Each arrow represents an open question.</p>
    {issue.topic===gamblingTopic&&<a href="/challenges/gambling">Follow B.C. gambling revenue →</a>}
    <form action="/challenges/connections" className={s.jump}>
      <label>Start from another issue
        <select name="topic" defaultValue={issue.topic}>
          {categories.map(group=><optgroup key={group.title} label={group.title}>
            {group.issues.map(([label])=><option key={label} value={promptId(label)}>{label}</option>)}
          </optgroup>)}
        </select>
      </label>
      <button>Explore</button>
    </form>
    <div className={s.map}>
      {group("What might contribute?",incoming,true)}
      <section className={s.center}>
        <small>{issue.category}</small>
        <h2>{issue.label}</h2>
        <p>{scopedQuestion(issue.question,place)}</p>
        <a href={"/challenges/dependencies?topic="+issue.topic}>Who decides? →</a>
      </section>
      {group("What might change?",outgoing,false)}
    </div>
    <section className={s.test} id="test-link">
      <div aria-live="polite" aria-atomic="true">
        <small>Proposed link · {edge.from} → {edge.to}</small>
        <h2>{scopedQuestion(edge.question,place)}</h2>
        <p><b>Check another explanation</b> — {edge.check}</p>
        <p>What would you expect to see if this link were weak or absent?</p>
      </div>
      <div className={s.actions}>
        <a href={"/challenges/connections?topic="+promptId(peer)}>Explore {peer} →</a>
        <a href={"/challenges/review?topic="+issue.topic+"&link="+edge.id+"#compose"}>Support or challenge this link</a>
        <a href={"/account-workshops?topic="+edge.id+(place.country?"#use-place":"")}>Prepare a workshop</a>
      </div>
    </section>
    <Evidence label={issue.label} place={place}/>
  </main>;
}
