"use client";
import {Identity} from "../profile/avatar";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {CircleView} from "@/lib/circles";
import {topics} from "@/lib/circle-topics.mjs";
import {Cards,Landscape} from "./cards";
import s from "./circles.module.css";

export default function Circles({view,initialFilter}:{view:CircleView;initialFilter:string}) {
  const {items,chosen,questions,handle,active}=view;
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState(initialFilter);
  const [notice,setNotice]=useState("");
  const [busy,start]=useTransition();
  const router=useRouter();
  const own=questions.find(q=>q.author===handle);
  const results=items.filter(c=>(filter==="All" || (filter==="Joined"?c.joined:c.saved)) &&
    [c.topic,c.name,c.purpose,c.starter].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  function act(action:string,form?:HTMLFormElement) {
    if(busy)return;
    const fields=form?Object.fromEntries(new FormData(form)):{};
    setNotice("");
    start(async()=>{
      try {
        const response=await fetch("/api/demo/circles",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...fields,action,handle,circleId:chosen?.id})});
        const data=await response.json();
        if(!response.ok) {setNotice(data.error||"Please try again.");return}
        if(action==="create")router.push("/circles?c="+encodeURIComponent(data.id));
        else router.refresh();
      } catch {setNotice("Could not confirm the change. Refresh to check before trying again.")}
    });
  }
  const status=<div role="status" className={s.status}>{busy?"Updating…":notice}</div>;
  const membership=<a className={s.button} href={"/passkeys?start=1"+(chosen?"&circle="+encodeURIComponent(chosen.id):"")}>Create account or sign in →</a>;
  if(!chosen) return <div className={s.area}>
    <div className="page-intro"><h1>Circles</h1>
      <p>Meet around a shared purpose. Bring one question, compare ideas and take one into a private workshop. Use fictional details only.</p>
    </div>
    {active?<details className={s.box}>
      <summary>Start a circle</summary>
      <p>All active demo members can see the name, topic, purpose and opening question, even if you leave. You can create up to three circles.</p>
      <form method="post" onSubmit={e=>{e.preventDefault();act("create",e.currentTarget)}}>
        <label>Circle name<input required name="name" minLength={3} maxLength={60}/></label>
        <label>Topic<select aria-label="Topic" name="topic">{topics.map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Shared purpose<textarea required name="purpose" minLength={12} maxLength={240}/></label>
        <label>Opening question<textarea required name="starter" minLength={8} maxLength={240}/></label>
        <button className={s.button} disabled={busy}>Create and join circle</button>
      </form>
      {status}
    </details>:membership}
    <div className={s.tools}>
      <input type="search" aria-label="Search circles" placeholder="Search by topic, purpose or question" value={query} onChange={e=>setQuery(e.target.value)}/>
      {active&&["All","Joined","Saved"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}
      <button disabled={!results.length} onClick={()=>router.push("/circles?c="+encodeURIComponent(results[Math.floor(Math.random()*results.length)].id))}>Surprise me ↗</button>
    </div>
    {results.length?<Cards items={results}/>:<p role="status">No circles here yet. Try a different search or filter.</p>}
  </div>;

  const workshop="/account-workshops?circle="+encodeURIComponent(chosen.id);
  return <div className={s.area}>
    <a href="/circles" className="directory-link">← All circles</a>
    <section className={s.cover}>
      <Landscape topic={chosen.topic}/>
      <div className={s.copy}>
        <span className={s.label}>{chosen.topic} · {chosen.example?"Example circle":"Member circle"}</span>
        <h1>{chosen.name}</h1>
        <p>{chosen.purpose}</p>
        {active?<div className={s.tools}>
          {chosen.joined?<strong>Joined</strong>:<button className={s.button} disabled={busy} onClick={()=>act("join")}>Join circle</button>}
          <button disabled={busy} onClick={()=>act(chosen.saved?"unsave":"save")}>{chosen.saved?"Remove private save":"Save privately"}</button>
        </div>:membership}
      </div>
    </section>
    <section className={s.box}>
      <span className={s.label}>Opening question</span>
      <h2>{chosen.starter}</h2>
      {chosen.joined?<a href={workshop}>Start a private workshop →</a>:<p>Join to see the question board and choose a question for a new workshop.</p>}
    </section>
    {chosen.joined&&<section className={s.box}>
      <h2>Question board</h2>
      <p>Anyone with active demo membership can join. Members can see your handle, any <a href="/profile">profile details you share</a> and reuse your question in a separate workshop. Use fictional examples only.</p>
      <form method="post" onSubmit={e=>{e.preventDefault();act("ask",e.currentTarget)}}>
        <label>Your question<textarea key={own?.text||"empty"} name="question" minLength={8} maxLength={240} required defaultValue={own?.text} placeholder="Which assumption should we test first?"/></label>
        <div className={s.tools}>
          <button disabled={busy} className={s.button}>{own?"Replace question":"Share question"}</button>
          {own&&<button disabled={busy} type="button" onClick={()=>act("remove")}>Remove my question</button>}
        </div>
      </form>
      {questions.map(q=><article key={q.id} className={s.post}>
        <Identity handle={q.author} avatar={q.avatar} bio={q.bio} interests={q.interests}/>
        <h3>{q.text}</h3>
        <a href={workshop+"&idea="+encodeURIComponent(q.id)}>Use this question in a private workshop →</a>
      </article>)}
    </section>}
    {status}
    {chosen.joined&&<details className={s.box}>
      <summary>Leave this circle</summary>
      <p>Leaving removes your question from the board. Your private saves and any copies already used in workshops remain.</p>
      <button disabled={busy} onClick={()=>act("leave")}>Confirm and leave</button>
    </details>}
  </div>;
}
