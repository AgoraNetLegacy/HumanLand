"use client";

import {useEffect,useState,type FormEvent} from "react";
import type {Board} from "@/lib/issues/review";
import type {File} from "@/lib/issues/archive";
import {labels,type Patch} from "@/lib/issues/correction-fields";
import s from "../../library.module.css";

type Card=Board["cards"][number];
type Props={board:Board;card?:Card};

function useReview({board,card}:Props){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function send(action:string,fields:Record<string,unknown>={}):Promise<File|undefined>{
    if(busy)return;
    setBusy(true);
    setError("");
    try{
      const response=await fetch("/api/demo/issue-reviews",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({issueId:board.issueId,handle:board.handle,base:board.base,
          id:card?.id,revision:card?.revision,digest:card?.digest,action,...fields})});
      const result=await response.json();
      if(!response.ok){setError(result.error??"Please reload and try again.");return}
      if(action==="preview")return result.file;
      if(result.version)window.location.replace("/challenges/"+board.issueId+"?edition="+result.version+"#comparison");
      else window.location.reload();
    }catch{setError("No confirmation received. Check the latest edition and review status before trying again.")}
    finally{setBusy(false)}
  }
  return {busy,error,send};
}

function Preview({file}:{file:File}){
  const r=file.record;
  const source=r.sources.at(-1)!;
  return <div className={s.proof}>
    <small>Public preview · Edition {r.version} · {r.date}</small>
    <h2>{r.title}</h2>
    <p><strong>{r.reason}</strong></p>
    <p>{r.measure?.observed} of {r.measure?.total} {r.measure?.unit} · Target {r.measure?.target}</p>
    <p>{r.impact}</p><p>{r.experiment}</p>
    <h3>New evidence · {source.title}</h3>
    <p>{source.date} · {source.finding}</p><p><b>Method</b> · {source.method}</p><p><b>Limitations</b> · {source.limit}</p>
    <h3>Preserved disagreement</h3><p>{r.dissent}</p>
    <h3>Next question</h3><p>{r.next}</p>
    <details className={s.source}><summary>Inspect the complete public JSON and checksum</summary>
      <pre>{JSON.stringify(file,null,2)}</pre>
    </details>
    <p>Publishing makes this edition readable and downloadable in the local demo. Copies may persist. Account details and review decisions stay private.</p>
  </div>;
}

function Confirmation({children}:{children:string}){
  return <label className={s.consent}><input type="checkbox" required/>{children}</label>;
}

function Editor({board,card}:Props){
  const {busy,error,send}=useReview({board,card});
  const [checked,setChecked]=useState<{file:File;patch:Patch}>();
  const prior=card?.file?.record;
  const source=prior?.sources.at(-1);
  const initial:Partial<Patch>=prior?{title:prior.title,reason:prior.reason,impact:prior.impact,experiment:prior.experiment,
    next:prior.next,sourceTitle:source?.title,method:source?.method,finding:source?.finding,limit:source?.limit}:
    {title:board.current.title,impact:board.current.impact,next:board.current.next};
  async function prepare(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const patch=Object.fromEntries(new FormData(event.currentTarget)) as Patch;
    const file=await send("preview",{patch});
    if(file)setChecked({file,patch});
  }
  return <>
    <form method="post" autoComplete="off" onSubmit={prepare} hidden={!!checked} className={s.editor}>
      <fieldset disabled={busy}>
        <legend>{card?"Revise the proposal":"Propose a correction"}</legend>
        <p>Use fictional data only. Leave out names, links, personal contact details, private votes and workshop text. Previewing does not save your changes.</p>
        {(Object.keys(labels) as (keyof typeof labels)[]).map(name=><label key={name}>{labels[name]}
          <textarea name={name} rows={2} maxLength={name==="title"||name==="sourceTitle"?120:500} defaultValue={initial[name]} required/>
        </label>)}
        <div className={s.inputs}>
          <label>Observed count (of {board.current.measure?.total})
            <input name="observed" type="number" required min={0} max={board.current.measure?.total}
              defaultValue={prior?.measure?.observed??board.current.measure?.observed??""}/>
          </label>
          <label>Source date<input type="date" name="sourceDate" max={board.day} required defaultValue={source?.date??board.day}/></label>
        </div>
        <button className={s.action}>Preview correction</button>
      </fieldset>
    </form>
    {checked&&<form className={s.editor} method="post" autoComplete="off" onSubmit={event=>{
      event.preventDefault();
      const {patch,file}=checked;
      const {reviewer,publisher}=Object.fromEntries(new FormData(event.currentTarget));
      void send(card?"revise":"submit",{patch,reviewer,publisher,confirm:true,confirmDigest:file.manifest.digest});
    }}>
      <Preview file={checked.file}/>
      <p>{card?"This revision keeps the same team and clears the earlier approval. Existing holds remain.":"Ready to share privately? Choose two active demo accounts. You can leave this preview without saving."}</p>
        {!card&&<div className={s.inputs}>
          <label>Reviewer handle<input required name="reviewer" maxLength={24}/></label>
          <label>Publisher handle<input required name="publisher" maxLength={24}/></label>
        </div>}

      <Confirmation>I authorize this exact fictional edition for review and local publication.</Confirmation>
      <button className={s.action} disabled={busy}>{card?"Send revision":"Send for review"}</button>
      <button className={s.secondary} type="button" disabled={busy} onClick={()=>setChecked(undefined)}>Back to editing</button>
    </form>}
    {error&&<p className={s.problem} role="alert">{error}</p>}
  </>;
}

function Decision({board,card}:{board:Board;card:Card}){
  const {busy,error,send}=useReview({board,card});
  const author=card.role==="author",reviewer=card.role==="reviewer";
  const held=card.reviewHold||card.publishHold;
  const canDecide=reviewer?!card.approved:card.approved&&!held;
  return <section className={s.panel}>
    <small>Your role · {card.role}</small>
    <h2>{!card.file?"Team unavailable":card.stale?"Superseded proposal":held?"Publication on hold":
      card.approved?"Evidence approved":"Awaiting evidence review"}</h2>
    {card.stale&&<p>Another edition was published. Only a new proposal against the latest edition can proceed.</p>}
    {card.reviewHold&&<p>The reviewer requested changes or raised a privacy concern. Only their fresh approval releases this hold.</p>}
    {card.publishHold&&<p>The publisher paused this proposal. Only the publisher can resume it.</p>}
    {card.file&&<Preview file={card.file}/>}
    {author?<>{card.file&&!card.stale&&<details className={s.source}><summary>Edit and resubmit</summary>
      <Editor board={board} card={card}/></details>}
      <form method="post" autoComplete="off" onSubmit={e=>{e.preventDefault();void send("withdraw")}}>
        <Confirmation>Discard this pending proposal and its private decisions.</Confirmation>
        <button disabled={busy} className={s.secondary}>Withdraw proposal</button>
      </form></>:!card.stale&&<>
      {canDecide&&<form method="post" autoComplete="off" onSubmit={e=>{e.preventDefault();void send(reviewer?"approve":"publish",{confirm:true})}}>
        <Confirmation>{reviewer?"I checked the evidence, limitations and permission to share this exact text.":"I checked this exact edition for private data and authorize its local publication."}</Confirmation>
        <button disabled={busy} className={s.action}>{reviewer?"Approve evidence":"Publish local edition"}</button>
      </form>}
      {!reviewer&&!card.approved&&<p>Approval by the evidence reviewer is required before you can publish.</p>}
      {!(reviewer&&card.reviewHold)&&<button disabled={busy} className={s.secondary}
        onClick={()=>send(reviewer?"hold":card.publishHold?"resume":"pause")}>
        {reviewer?"Request changes or hold for privacy":card.publishHold?"Resume review":"Pause publication"}
      </button>}
    </>}
    {error&&<p className={s.problem} role="alert">{error}</p>}
  </section>;
}

export default function BoardPanel({board}:{board:Board}){
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    setReady(true);
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)window.location.reload()};
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore);
  },[]);
  const m=board.current.measure;
  return <div className={s.review}>
    <header className={s.guide}>
      <small>Private review · Edition {board.current.version} · {board.issueId}</small>
      <h1>Correct the record</h1>
      <h2>{board.current.title}</h2>
      <p>{m?.observed} of {m?.total} {m?.unit} · Target {m?.target}</p>
      <p>{board.current.experiment}</p>
    </header>
    <div className={s.layout}>
      {ready?<div>
        {board.cards.map(card=><Decision key={card.revision} board={board} card={card}/>)}
        {!board.cards.some(c=>c.role==="author")&&<section className={s.panel}><Editor board={board}/></section>}
      </div>:<p>Loading private review controls. JavaScript is required.</p>}
      <aside className={s.panel}>
        <small>Local review policy</small><h2>Three accounts, three decisions</h2>
        <ol><li>Propose a correction. Choose two other active fictional handles.</li>
          <li>The reviewer inspects the source and can request changes.</li>
          <li>The publisher checks privacy and releases the approved edition.</li></ol>
        <p>Each account opens this same review page to see its assignments. Refresh after another account acts. No notifications are sent.</p>
        <p>A revision needs fresh approval. The original target, prior evidence and disagreement stay visible.</p>
        <p>Separate accounts can belong to the same person.</p>
        <a href={"/challenges/"+board.issueId+"/review"}>Refresh review status →</a>
      </aside>
    </div>
  </div>;
}
