"use client";
import {confirmDecision} from "../components/confirm-decision";
import {useEffect,useRef,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {ProjectEditor} from "@/lib/institution-projects";
import {editionLabel,planFields} from "@/lib/project-fields";
import {InstitutionResponse} from "./institution-response";
import {Forecast} from "./forecast";
import {Introductions} from "./introductions";
import {EditionDetails} from "./edition";
import s from "./projects.module.css";

export default function Controls({state,handle}:{state:ProjectEditor;handle:string}){
  const {last,source,draft,workshopId,facilitator,volunteers}=state;
  const [ready,setReady]=useState(false);
  const [busy,start]=useTransition();
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const alert=useRef<HTMLParagraphElement>(null);
  const router=useRouter();
  useEffect(()=>setReady(true),[]);
  useEffect(()=>{if(error)alert.current?.focus()},[error]);
  const paused=!!source.invalidatedAt;
  const rebase=!!last&&last.sourceVersion!==source.version;
  const initialKind=!last?"PLAN":rebase?"CORRECTION":draft?.kind??"RESULT";
  const [kind,setKind]=useState(initialKind);
  const defaults=draft??last;
  const mine=volunteers.includes(handle);
  const canReview=draft&&!paused&&draft.sourceVersion===source.version;

  function send(action:string,extra:Record<string,unknown>={}){
    if(!ready||busy)return;
    setError("");setMessage("");
    start(async()=>{
      try{
        const decision={...extra,action,handle,workshopId,baseVersion:last?.version??0,
          draftId:draft?.id??null,sourceVersion:source.version};
        await confirmDecision("project",decision);
        const response=await fetch("/api/demo/projects",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify(decision)});
        const data=await response.json();
        if(!response.ok||!data.ok){setError(data.error||"Could not save. Please try again.");return}
        const notices:Record<string,string>={
          forecast:"Private forecast recorded.",
          "dispute-forecast":"Your private dispute was recorded.",
          "intro-report":"Report recorded locally. Volunteer blocked.",
          "intro-block":"Volunteer blocked. You can manage blocks in Circles.",
          "intro-decline":"Declined privately.",
          "intro-end":"Closed. Notes erased.",
          "intro-disable":"Introductions off. Notes erased."
        };
        setMessage(notices[action]??"Project updated.");
        router.refresh();
      }catch{setError("Could not confirm the change. Check the project before retrying.")}
    });
  }
  return <div className={s.controls}>
    <p role="status">{busy?"Saving…":message}</p>
    {error&&<p tabIndex={-1} ref={alert} role="alert" className={s.warning}>{error}</p>}
    {paused?<p className={s.warning}>The workshop reopened a phase. Wait for a revised finding before continuing.</p>:
      rebase&&<p className={s.warning}>The finding changed. Publish a reviewed correction before reporting another result.</p>}
    <fieldset disabled={!ready||busy}>
      <legend className={s.sr}>Manage institution project</legend>
      {draft&&<section className={s.card}>
        <small>Private workshop preview · {editionLabel[draft.kind]} · Finding {draft.sourceVersion}</small>
        <h2>Review version {draft.version}</h2>
        <EditionDetails item={draft}/>
        {canReview?<>
          <p>Approving allows this exact text to appear in the local public history alongside the finding. Check for names, private discussion and votes. You can change your decision until publication.</p>
          <p><strong>Your decision · {draft.mine==="APPROVE"?"Approved":draft.mine==="DECLINE"?"Declined":"Pending"}</strong></p>
          <div className={s.actions}>
            <button disabled={draft.mine==="APPROVE"} onClick={()=>send("approve")}>Approve this version</button>
            <button disabled={draft.mine==="DECLINE"} onClick={()=>send("decline")}>Decline this version</button>
          </div>
          <p>{draft.approved?"Everyone approved this version.":"All workshop members must approve before publication."}</p>
          {facilitator&&state.response&&!state.response.publishedAt&&<p className={s.warning}>Publishing this version will discard the unpublished response and its approvals on the previous result.</p>}
          {facilitator&&<button className={s.primary} disabled={!draft.approved} onClick={()=>send("publish")}>Publish project version</button>}
        </>:<p>This draft uses a historical finding. The facilitator must replace it.</p>}
        {facilitator&&<details><summary>Discard this draft</summary>
          <p>Discarding removes the preview, decisions and any forecasts on this draft.</p>
          <button onClick={()=>send("discard")}>Confirm discard</button></details>}
      </section>}
      <InstitutionResponse state={state} send={send}/>
      <Forecast state={state} send={send}/>
      {last&&<section className={s.card}>
        <small>Approved version {last.version}</small>
        <h2>{last.institution}</h2>
        <p>{last.metric} · {last.direction==="MIN"?"At least":"At most"} {last.target} · Review {last.reviewOn}</p>
        <a href={"/projects?record="+encodeURIComponent(workshopId)}>View public project history →</a>
        <h3>Volunteer for this project</h3>
        <p>Offer to help with the review. Your handle stays visible to unblocked workshop members across versions until you withdraw. This creates no external commitment.</p>
        <p>Volunteers · {volunteers.join(", ")||"None visible"}</p>
        {mine&&state.introductions?.key?<details><summary>Withdraw my offer</summary>
          <p>Withdrawing also ends project conversations and erases their notes.</p>
          <button onClick={()=>send("withdraw")}>Confirm withdrawal</button>
        </details>:mine?<button onClick={()=>send("withdraw")}>Withdraw my offer</button>:
          <button disabled={paused||rebase} onClick={()=>send("volunteer")}>Volunteer to help</button>}
      </section>}
      {mine&&state.introductions&&<Introductions space={state.introductions} send={send}/>}
      {!facilitator&&!draft&&<p>The facilitator can prepare a version for everyone to review.</p>}
      {facilitator&&!paused&&<details className={s.card} open={!draft}>
        <summary>{draft?"Replace the draft":last?"Report a result or correct the project":"Propose a project"}</summary>
        <p>Use fictional, public-safe text. Every member can see the draft. Preparing a replacement clears all prior decisions and forecasts on this draft.</p>
        <form method="post" autoComplete="off" onSubmit={e=>{
          e.preventDefault();
          send("prepare",{...Object.fromEntries(new FormData(e.currentTarget)),kind});
        }}>
          {last&&!rebase&&<label>Update type<select value={kind} onChange={e=>setKind(e.target.value)}>
            <option value="RESULT">Report a result</option><option value="CORRECTION">Publish a correction</option>
          </select></label>}
          {kind==="CORRECTION"&&<label>What changed and why?<textarea name="changeNote" required maxLength={600} defaultValue={draft?.changeNote??""}/></label>}
          {kind!=="RESULT"&&<>
            {Object.entries(planFields).map(([name,label])=><label key={name}>{label}
              <textarea name={name} required maxLength={600} rows={2} defaultValue={defaults?.[name as keyof typeof planFields]}/>
            </label>)}
            <div className={s.targets}>
              <label>Direction<select name="direction" defaultValue={defaults?.direction??"MIN"}>
                <option value="MIN">At least</option><option value="MAX">At most</option>
              </select></label>
              <label>Target<input required name="target" inputMode="decimal" maxLength={14} defaultValue={defaults?.target}/></label>
              <label>Review date<input type="date" required name="reviewOn" defaultValue={defaults?.reviewOn}/></label>
            </div>
          </>}
          {(kind==="RESULT"||last?.observed!=null)&&<>
            <label>Observed value<input name="observed" inputMode="decimal" maxLength={14} required defaultValue={draft?.observed??(kind==="CORRECTION"?last?.observed??"":"")}/></label>
            <label>What worked or failed? Include evidence.<textarea name="resultNote" required maxLength={600} defaultValue={draft?.resultNote??(kind==="CORRECTION"?last?.resultNote??"":"")}/></label>
          </>}
          <button className={s.primary} type="submit">{draft?"Replace and reset decisions":"Prepare for review"}</button>
        </form>
      </details>}
    </fieldset>
  </div>;
}
