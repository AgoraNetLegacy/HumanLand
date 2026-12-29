"use client";
import {ValueBrowser,useValues} from "@/app/components/value-browser";
import {CharterValues} from "./charter-values";
import {ValueTags} from "../components/value-links";
import {circleValues,matchesValues,valueNames} from "@/lib/values";
import {NextAction} from "../components/next-action";
import {Charter,Reviews,Safety} from "./stewardship";
import {Identity} from "../profile/avatar";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {CircleView} from "@/lib/circles";
import {topics} from "@/lib/circle-topics.mjs";
import {Cards,Landscape} from "./cards";
import s from "./circles.module.css";

type Props={view:CircleView;initialFilter:string};
export default function Circles(props:Props){
  if(props.view.chosen)return <Community {...props}/>;
  return <>
    <div className="page-intro"><h1>Circles</h1></div>
    <ValueBrowser surface="circles"><Community {...props}/></ValueBrowser>
  </>;
}

function Community({view,initialFilter}:Props) {
  const {selected,clear}=useValues();
  const {items,chosen,questions,handle,active}=view;
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState(initialFilter);
  const [notice,setNotice]=useState("");
  const [busy,start]=useTransition();
  const router=useRouter();
  const own=questions.find(q=>q.author===handle);
  const results=items.filter(c=>matchesValues(circleValues(c),selected) && (filter==="Joined"?c.joined:filter==="Saved"?c.saved:filter==="Following"?c.following:
    filter==="Muted"?c.muted:filter==="Archived"?c.archived:!c.archived) &&
    [c.topic,c.name,c.purpose,c.starter,valueNames(circleValues(c))].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  function act(action:string,form?:HTMLFormElement,extra?:Record<string,string>) {
    if(busy)return;
    const dataForm=form?new FormData(form):null;
    const fields=dataForm?{...Object.fromEntries(dataForm),valueIds:dataForm.getAll("valueIds")}:{};
    setNotice("");
    start(async()=>{
      try {
        const response=await fetch("/api/demo/circles",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...fields,...extra,revision:chosen?.revision,action,handle,circleId:chosen?.id})});
        const data=await response.json();
        if(!response.ok) {setNotice(data.error||"Please try again.");return}
        if(action==="create")router.push("/circles?c="+encodeURIComponent(data.id));
        else {
          if(action==="report")setNotice("Report sent. See Question reviews.");
          if(action==="revise")setNotice("Circle revision published.");
          if(action==="block")setNotice("Blocked. Manage blocked handles in All circles.");
          router.refresh();
        }
      } catch {setNotice("Could not confirm the change. Refresh to check before trying again.")}
    });
  }
  const status=<div role="status" className={s.status}>{busy?"Updating…":notice}</div>;
  const membership=<a className={s.button} href={"/passkeys?start=1"+(chosen?"&circle="+encodeURIComponent(chosen.id):"")}>Create account or sign in →</a>;
  if(!chosen) return <div className={s.area}>
    <div className="page-intro"><h2>Community circles</h2>
      <p>Read an opening question or join to share your own. Use fictional details only.</p>
    </div>
    {active?<details className={s.box}>
      <summary>Start a circle</summary>
      <p>Your handle appears as steward. Active demo members can see your purpose, rules and revision history, even after you leave. You can create up to three circles.</p>
      <form method="post" onSubmit={e=>{e.preventDefault();act("create",e.currentTarget)}}>
        <input type="hidden" name="namedSteward" value="yes"/>
        <label>Circle name<input required name="name" minLength={3} maxLength={60}/></label>
        <label>Topic<select aria-label="Topic" name="topic">{topics.map(t=><option key={t}>{t}</option>)}</select></label>
        <CharterValues/>
        <label>Shared purpose<textarea required name="purpose" minLength={12} maxLength={240}/></label>
        <label>Participation rules<textarea name="rules" minLength={12} maxLength={320} required defaultValue="Challenge ideas respectfully. Explain your reasoning and use fictional examples only."/></label>
        <label>Opening question<textarea required name="starter" minLength={8} maxLength={240}/></label>
        <button className={s.button} disabled={busy}>Create and join circle</button>
      </form>
    </details>:membership}
    {status}
    {view.blocked.length>0&&<details className={s.box}>
      <summary>Blocked handles · {view.blocked.length}</summary>
      <div className={s.tools}>{view.blocked.map(target=><button key={target} disabled={busy} onClick={()=>act("unblock",undefined,{target})}>Unblock {target}</button>)}</div>
    </details>}
    <div className={s.tools}>
      <input type="search" aria-label="Search circles" placeholder="Search by value, topic or question" value={query} onChange={e=>setQuery(e.target.value)}/>
      {active&&["All","Joined","Saved","Following","Muted","Archived"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}
      <button disabled={!results.length} onClick={()=>router.push("/circles?c="+encodeURIComponent(results[Math.floor(Math.random()*results.length)].id))}>Surprise me ↗</button>
    </div>
    <p role="status">{results.length} {results.length===1?"community":"communities"}{selected.length?" · "+valueNames(selected):""}</p>
    {results.length?<Cards items={results}/>:<div className={s.box} role="status">
      <p>No circles here yet. Try a different search or filter.</p>
      {(selected.length>0||query||filter!=="All")&&<button className={s.button} onClick={()=>{clear();setQuery("");setFilter("All")}}>Show all current circles</button>}
    </div>}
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
        <ValueTags ids={circleValues(chosen)} to="/challenges"/>
        <div className={s.rules}>
          <strong>Participation rules · Version {chosen.revision}</strong>
          <p>{chosen.rules}</p>
          {chosen.steward&&<span>Steward · {chosen.steward}</span>}
          {view.reviewers.filter(r=>r.appointed).map(r=><p key={r.handle}>Moderator · {r.handle}</p>)}
          {!chosen.joined&&!chosen.archived&&<p>Members can reuse questions in private workshops. Joining shares no drafts or votes.</p>}
        </div>
        {chosen.archived&&<strong>Archived · Read only</strong>}
        {active?<div className={s.tools}>
          {chosen.joined?<strong>Joined</strong>:!chosen.archived&&<button className={s.button} disabled={busy} onClick={()=>act("join")}>Join circle</button>}
          {chosen.joined&&!chosen.archived&&!chosen.muted&&<button className={s.button} disabled={busy} onClick={()=>act(chosen.following?"unfollow":"follow")}>{chosen.following?"Unfollow":"Follow on Explore"}</button>}
          {(!chosen.archived||chosen.saved)&&<button disabled={busy} onClick={()=>act(chosen.saved?"unsave":"save")}>{chosen.saved?"Remove private save":"Save privately"}</button>}
          {!chosen.archived&&<button disabled={busy} onClick={()=>act(chosen.muted?"unmute":"mute")}>{chosen.muted?"Unmute circle":"Mute circle"}</button>}
        </div>:membership}
        {chosen.muted&&<p>Muted circles stay off your home page. Unmuting leaves following off.</p>}
      </div>
    </section>
    {chosen.joined&&!chosen.archived&&<NextAction
      title={own?"Read the other questions":"What would you ask?"}
      description={own?"Compare the questions before choosing one for a workshop.":"Read the board and add a question for this circle."}
      href="#question-board" label="View questions"/>}
    <Charter view={view} busy={busy} act={act}/>
    <Reviews view={view} busy={busy} act={act}/>
    <section className={s.box}>
      <span className={s.label}>Opening question</span>
      <h2>{chosen.starter}</h2>
      {chosen.archived?null:chosen.joined?<a href={workshop}>Start a private workshop →</a>:<p>Join to see the question board and choose a question for a new workshop.</p>}
    </section>
    {chosen.joined&&<section className={s.box}>
      <h2 id="question-board" tabIndex={-1}>Question board</h2>
      {!chosen.archived&&!view.reviews.some(r=>r.own&&r.decision==="Hide"&&r.outcome!=="Restore")&&<>
      <p>Anyone with active demo membership can join. Members can see your handle, any <a href="/profile">profile details you share</a> and reuse your question in a separate workshop. Use fictional examples only.</p>
      <form method="post" onSubmit={e=>{e.preventDefault();act("ask",e.currentTarget)}}>
        <label>Your question<textarea key={own?.text||"empty"} name="question" minLength={8} maxLength={240} required defaultValue={own?.text} placeholder="Which assumption should we test first?"/></label>
        <div className={s.tools}>
          <button disabled={busy} className={s.button}>{own?"Replace question":"Share question"}</button>
          {own&&<button disabled={busy} type="button" onClick={()=>act("remove")}>Remove my question</button>}
        </div>
      </form></>}
      {((chosen.archived&&own)||view.reviews.some(r=>r.decision==="Hide"&&r.own&&r.outcome!=="Restore"))&&
        <button disabled={busy} onClick={()=>act("remove")}>Remove my board question</button>}
      {questions.map(q=><article key={q.id} className={s.post}>
        <Identity handle={q.author} avatar={q.avatar} bio={q.bio} interests={q.interests}/>
        <h3>{q.text}</h3>
        {!chosen.archived&&<a href={workshop+"&idea="+encodeURIComponent(q.id)}>Use this question in a private workshop →</a>}
        {q.author!==handle&&<Safety q={q} busy={busy} act={act}/>}
      </article>)}
    </section>}
    {status}
    {chosen.joined&&<details className={s.box}>
      <summary>Leave this circle</summary>
      <p>Leaving removes your question and review, stops following and mutes suggestions. Your private saves and any copies already used in workshops remain.</p>
      <button disabled={busy} onClick={()=>act("leave")}>Confirm and leave</button>
    </details>}
  </div>;
}
