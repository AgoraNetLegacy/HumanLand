"use client";
import {useEffect,useRef,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import type {ContractWorkspace} from "@/lib/contracts";
import type {contractActions} from "@/lib/contract-actions";
import {fields,reasons,sections,termKeys} from "@/lib/contract-terms";
import {categories,promptId,promptTemplate} from "@/lib/investigations/categories";
import {confirmDecision} from "../components/confirm-decision";
import {Related,TermsView,Compare,Source} from "./terms";
import s from "./contracts.module.css";

type Action=typeof contractActions[number];
type Send=(action:Action,extra?:Record<string,unknown>)=>void;
function composer(event:FormEvent<HTMLFormElement>,send:Send,topic?:string){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const terms=Object.fromEntries(termKeys.map(k=>[k,data.get(k)]));
  send("contract-propose",{topic:topic??data.get("topic"),terms});
}

function Write({state,send}:{state:ContractWorkspace;send:Send}){
  const {latest,published}=state;
  return <details className={s.card}>
    <summary>{latest?"Prepare a revised proposal":"Draft a social contract"}</summary>
    <p>Write in your own words using fictional details and public sources. Workshop members and the local operator can read the submission. Leave out private contributions, names and poll choices.</p>
    <p>Edits stay on this page until you submit. A new revision starts a separate review. Only you can release your text. Earlier public editions remain visible.</p>
    <form method="post" onSubmit={e=>composer(e,send,published?.topic)}>
      {published?<p>World Challenge · {promptTemplate(published.topic)?.title}</p>:
        <label>World Challenge<select required name="topic" defaultValue={latest?.topic??""}>
          <option value="">Choose the question behind this proposal</option>
          {categories.map(c=><optgroup label={c.title} key={c.title}>
            {c.issues.map(([label])=><option value={promptId(label)} key={label}>{label}</option>)}
          </optgroup>)}
        </select></label>}
      {sections.map(group=><section key={group.title}>
        <h3>{group.title}</h3>
        {group.keys.map(k=><label key={k}>{fields[k]}
          {k==="reviewOn"||k==="title"?<input type={k==="title"?"text":"date"} name={k} required
            maxLength={k==="title"?120:10} defaultValue={latest?.terms[k]??""}/>:
            <textarea name={k} rows={3} required maxLength={600} defaultValue={k==="change"?"":latest?.terms[k]??""}/>}
        </label>)}
      </section>)}
      <p>Choose a future review date (UTC). Check the wording and source before submitting.</p>
      <button className={s.primary}>Submit for workshop review</button>
    </form>
  </details>;
}

function Review({latest,send,author,paused}:{latest:NonNullable<ContractWorkspace["latest"]>;send:Send;author:boolean;paused:boolean}){
  const expired=latest.terms.reviewOn<=new Date().toISOString().slice(0,10);
  const [confirmed,setConfirmed]=useState(false);
  const draft=latest.state==="review";
  return <section className={s.card} aria-label="Workshop feedback">
    <h2>Discuss this proposal</h2>
    <p>Requests stay inside the workshop. You can disagree, suggest a change or write your own alternative. No response is required for publication.</p>
    <p aria-live="polite">Your response · {latest.mine==="request"?"Change requested":"No request"}</p>
    {latest.requests.length>0&&<>
      <h3>Open requests</h3>
      <ul>{latest.requests.map((r,i)=><li key={i}>{r.field} · {r.reason}</li>)}</ul>
    </>}
    {expired&&author&&draft&&<p className={s.warning}>Choose a new review date in a revised proposal before publishing.</p>}
    {!paused&&!expired&&<>
      <details className={s.compare}>
        <summary>Request a change</summary>
        <p>Members see the term and reason. A new request replaces your previous one.</p>
        <form method="post" onSubmit={event=>{
          event.preventDefault();
          const data=new FormData(event.currentTarget);
          send("contract-request",{field:data.get("field"),reason:data.get("reason")});
        }}>
          <label>Term to revisit<select name="field" required defaultValue=""><option value="">Choose a term</option>
            {termKeys.map(k=><option value={k} key={k}>{fields[k]}</option>)}</select></label>
          <label>Reason for change<select name="reason" required defaultValue=""><option value="">Choose a reason</option>
            {Object.entries(reasons).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
          <button>Send change request</button>
        </form>
      </details>
    </>}
    {latest.mine!=="pending"&&<button type="button" onClick={()=>send("contract-retract")}>Retract my response</button>}
    {author&&draft&&<>
      <h2>Publish for discussion</h2>
      <p>Anyone who can access this demo will see all the terms above, including the reason for revision, the challenge and public finding. Your handle and private review history stay out of the public record. Published editions remain visible.</p>
      <p>You speak for yourself. The affected community decides whether and how to adopt a proposal.</p>
      <label className={s.confirm}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
        I can publish these exact terms and have left out private material.</label>
      <button className={s.primary} type="button" disabled={paused||expired||!confirmed} onClick={()=>send("contract-publish",{publicTextConfirmed:confirmed})}>Publish proposal</button>
      <button type="button" onClick={()=>send("contract-withdraw")}>Withdraw draft from review</button>
    </>}
  </section>;
}

export function Editor({state,handle}:{state:ContractWorkspace;handle:string}){
  const router=useRouter();
  const [busy,start]=useTransition();
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const alert=useRef<HTMLParagraphElement>(null);
  useEffect(()=>setReady(true),[]);
  useEffect(()=>{if(error)alert.current?.focus()},[error]);
  const {latest,source,author,workshopId,previous,published}=state;
  const paused=!!source.invalidatedAt||state.count<2;
  const stale=!!latest&&(source.version!==latest.sourceVersion||!latest.sameRoster);
  const send:Send=(action,extra={})=>{
    if(!ready||busy)return;
    setError("");
    start(async()=>{
      const decision={action,handle,workshopId,sourceVersion:source.version,revisionId:latest?.id??null,
        sequence:latest?.sequence??0,state:latest?.state??"empty",...extra};
      try{
        await confirmDecision("project",decision);
      }catch{setError("Confirmation did not finish. No proposal change was sent.");return}
      try{
        const response=await fetch("/api/demo/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(decision)});
        const data=await response.json();
        if(!response.ok||!data.ok){setError(data.error||"Check the latest review and try again.");return}
        router.refresh();
      }catch{setError("Could not confirm the result. Reload to check before trying again.")}
    });
  };

  return <>
    <small>Workshop members · {author?"Your proposal":state.legacy?"Archive":"Member proposal"}</small>
    <h1>{state.title}</h1>
    <a href={"/account-workshops?w="+encodeURIComponent(workshopId)}>Return to the workshop →</a>
    <nav className={s.tabs} aria-label="Workshop proposals">
      <a href={"/contracts?w="+encodeURIComponent(workshopId)} aria-current={author?"page":undefined}>My proposal</a>
      {state.choices.filter(c=>!c.own).map(c=><a key={c.series} href={"/contracts?w="+encodeURIComponent(workshopId)+"&series="+c.series}
        aria-current={state.series===c.series?"page":undefined}>{c.series==="legacy"?"Archive":"Review"} · {c.title}</a>)}
    </nav>
    {state.legacy&&<p>Earlier workshop submissions are archived. Private drafts remain private. Start an independent proposal in your own words under My proposal.</p>}
    {published&&<a href={"/contracts?record="+encodeURIComponent(workshopId)+"&series="+state.series}>Read public edition {published.edition} →</a>}
    <Source workshopId={workshopId} {...source}/>
    {paused?<p className={s.warning}>{source.invalidatedAt?"The finding is under review. Wait for a revised publication.":"At least two active workshop members are needed."}</p>:
      stale&&<p className={s.warning}>The source or workshop membership changed. A new revision needs fresh review.</p>}
    {latest?<section>
      <small>{latest.state==="published"?"Published proposal":latest.state==="review"?"Private review":"Withdrawn"} · Revision {latest.revision} · Finding {latest.sourceVersion}</small>
      <h2>{latest.terms.title}</h2>
      {latest.sourceVersion!==source.version&&<a href={"/public-record/"+encodeURIComponent(workshopId)+"#finding-"+latest.sourceVersion}>Read the earlier source finding →</a>}
      <Related topic={latest.topic}/>
      {previous&&previous.topic!==latest.topic&&<p>Previous challenge · {promptTemplate(previous.topic)?.title}</p>}
      {previous&&previous.sourceVersion!==latest.sourceVersion&&<p>Previous source · Finding {previous.sourceVersion}</p>}
      {previous&&previous.requests.length>0&&<section className={s.card}>
        <h3>Requests from the previous revision</h3>
        <p>Check how the revised terms address each request. You can raise it again if it remains unresolved.</p>
        <ul>{previous.requests.map((r,i)=><li key={i}>{r.field} · {r.reason}</li>)}</ul>
      </section>}
      {previous&&<Compare before={previous.terms} after={latest.terms} label="Compare with the previous revision"/>}
      {published&&latest.state!=="published"&&<Compare before={published.terms} after={latest.terms} label="Compare with the public edition"/>}
      <TermsView terms={latest.terms}/>
    </section>:<p>{"Use the public finding to write your own proposal. Select another member’s proposal above to give feedback."}</p>}
    <p>Each action requires a fresh check in the standard demo. Refresh to see responses from other members.</p>
    <p role="status">{busy?"Checking the proposal…":""}</p>
    {error&&<p className={s.warning} role="alert" ref={alert} tabIndex={-1}>{error}</p>}
    <fieldset className={s.controls} disabled={!ready||busy}>
      <legend>Workshop actions</legend>
      {latest&&!state.legacy&&latest.state!=="withdrawn"&&<Review latest={latest} send={send} author={author} paused={paused||stale}/>}
      {author&&!paused&&<Write state={state} send={send}/>}
    </fieldset>
  </>;
}
