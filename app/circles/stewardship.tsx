import {CharterValues} from "./charter-values";
import {isValue,valueNames} from "@/lib/values";
import type {CircleView} from "@/lib/circles";
import s from "./circles.module.css";

type Actions={busy:boolean;act:(action:string,form?:HTMLFormElement,extra?:Record<string,string>)=>void};
export function Charter({view,act,busy}:Actions&{view:CircleView}){
  const c=view.chosen!;
  return <>
    {view.history.length>0&&<details className={s.box}>
      <summary>Previous purposes and rules · {view.history.length}</summary>
      {view.history.map(h=><article className={s.post} key={h.revision}>
        <strong>Version {h.revision}</strong><p>{h.purpose}</p><p>{h.rules}</p>
        <p>Values · {valueNames(h.valueIds.filter(isValue))||"Topic suggestions"}</p>
      </article>)}
    </details>}
    {!c.example&&c.joined&&!c.manage&&<details className={s.box}>
      <summary>{c.reviewRole==="MEMBER"?"Volunteer to moderate":c.reviewRole==="MODERATOR"?"Your moderator role":"Volunteer request sent"}</summary>
      <p>Volunteering shares your handle with the steward. If appointed, your handle appears to members and eligible reviews come to you first. You can step down at any time.</p>
      {c.reviewRole==="MEMBER"?<button disabled={busy} onClick={()=>act("volunteer")}>Offer to moderate</button>:
        <button disabled={busy} onClick={()=>act("step-down")}>Step down</button>}
    </details>}
    {c.manage&&<details className={s.box}>
      <summary>Steward tools</summary>
      <p>Choose whether active members see your handle as the steward.</p>
      <button disabled={busy} onClick={()=>act(c.steward?"hide-steward":"name-steward")}>{c.steward?"Hide my steward handle":"Show my steward handle"}</button>
      {c.joined&&<div className={s.post}>
        <strong>Moderators</strong>
        <p>Members can volunteer from this page. Moderators review reported questions. They have no special workshop access.</p>
        {view.reviewers.map(r=><button key={r.handle} disabled={busy} onClick={()=>act(r.appointed?"dismiss":"appoint",undefined,{target:r.handle})}>
          {r.appointed?"Remove moderator":"Appoint"} {r.handle}
        </button>)}
      </div>}
      {c.joined&&!c.archived&&<>
      <p>Earlier versions stay visible to active members. Your role applies only to this circle.</p>
      <form method="post" key={c.revision} onSubmit={e=>{e.preventDefault();act("revise",e.currentTarget)}}>
        <CharterValues selected={c.valueIds}/>
        <label>Shared purpose<textarea name="purpose" minLength={12} maxLength={240} required defaultValue={c.purpose}/></label>
        <label>Participation rules<textarea name="rules" minLength={12} maxLength={320} required defaultValue={c.rules}/></label>
        <button disabled={busy} className={s.button}>Publish revision</button>
      </form>
      <details className={s.post}>
        <summary>Archive circle</summary>
        <p>This permanently closes joins, new questions and workshop prompts. Members can still read, report, appeal, remove their question and leave. Existing private workshops continue.</p>
        <button disabled={busy} onClick={()=>act("archive")}>Confirm archive</button>
      </details></>}
    </details>}
  </>;
}

export function Safety({q,act,busy}:Actions&{q:CircleView["questions"][number]}){
  return <details className={s.safety}>
    <summary>Report or block</summary>
    <form method="post" onSubmit={e=>{e.preventDefault();act("report",e.currentTarget,{questionKey:q.id})}}>
      <label>Report this question<select name="category">
        {["Harassment","Private information","Spam","Circle rules"].map(t=><option key={t}>{t}</option>)}
      </select></label>
      <button disabled={busy}>Send for review</button>
    </form>
    <p>Blocking hides each other’s board questions across circles and cancels pending workshop invitations between you. Blocking also ends project conversations and erases their notes. Shared workshop membership stays unchanged.</p>
    <button disabled={busy} onClick={()=>act("block",undefined,{questionKey:q.id})}>Block {q.author}</button>
  </details>;
}

export function Reviews({view,act,busy}:Actions&{view:CircleView}){
  if(!view.reviews.length)return null;
  return <section className={s.box}>
    <h2>Question reviews</h2>
    <p>Reports and appeals use no speaking turns. A different eligible account reviews each appeal. Removing or replacing a question ends its review.</p>
    {view.reviews.map(r=>{
      const decide=(decision:string,reason:string)=><button disabled={busy} onClick={()=>act(r.task!,undefined,{decision,reason,caseId:r.id})}>{decision} · {reason}</button>;
      return <article className={s.post} key={r.id}>
        <strong>{r.category} · {r.outcome||r.decision||"Awaiting review"}</strong>
        {r.text&&<p>{r.text}</p>}
        {r.reason&&<p>Review reason — {r.reason}</p>}
        {r.appeal&&<p>Appeal — {r.appeal} · {r.explanation||"Awaiting independent review"}</p>}
        {r.waiting&&<p>Waiting for another eligible circle member. The question’s current visibility stays in effect.</p>}
        {r.task==="appeal"&&<form method="post" onSubmit={e=>{e.preventDefault();act("appeal",e.currentTarget,{caseId:r.id})}}>
          <label>Appeal reason<select name="reason"><option>Rule misapplied</option><option>Context missing</option><option>Wrong question</option></select></label>
          <button disabled={busy}>Appeal decision</button>
        </form>}
        {r.task==="decide"&&<div className={s.tools}>{decide("Keep","No violation")}{decide("Keep","Insufficient evidence")}{decide("Hide","Rule applies")}</div>}
        {r.task==="resolve"&&<div className={s.tools}>{decide("Restore","Rule misapplied")}{decide("Restore","Insufficient evidence")}{decide("Uphold","Rule confirmed")}</div>}
      </article>;
    })}
  </section>;
}
