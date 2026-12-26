"use client";
import type {ProjectEditor} from "@/lib/institution-projects";
import {PHASES} from "@/lib/discussion-steps";
import {meetsTarget,responseDecisions} from "@/lib/project-fields";
import {ResponseDetails} from "./response-details";
import s from "./projects.module.css";

export function InstitutionResponse({state,send}:{state:ProjectEditor;send:(action:string,extra:Record<string,unknown>)=>void}){
  const {last,source,response:r,facilitator}=state;
  if(!last||last.observed===null)return null;
  const current=!source.invalidatedAt&&source.version===last.sourceVersion;
  const act=(action:string,data:Record<string,unknown>={})=>send("response-"+action,{...data,responseId:r?.id??null});
  return <section className={s.card} aria-label="Institutional response">
    <small>Project {last.version} · Finding {last.sourceVersion}</small>
    <h2>What should {last.institution} do next?</h2>
    <p><strong>{meetsTarget(last.direction,last.target,last.observed)?"Target met":"Target missed"}</strong> · {last.metric} · Observed {last.observed} · Target {last.direction==="MIN"?"at least":"at most"} {last.target}</p>
    <p>{last.resultNote}</p>
    <p><strong>Authority</strong> · {last.authority}</p>
    <p><strong>Safeguards</strong> · {last.safeguards}</p>
    {r&&<>
      <strong>{r.publishedAt?"Published response":"Private response preview"}</strong>
      <ResponseDetails item={r}/>
    </>}
    {r?.reopenedAt&&<p>Workshop reopened · {r.phase} · <a href={"/account-workshops?w="+encodeURIComponent(state.workshopId)}>Open workshop</a></p>}
    {current&&r?.publishedAt&&r.phase&&!r.reopenedAt&&facilitator&&<details>
      <summary>Reopen the recommended phase</summary>
      <p>This starts a new discussion round, supersedes later phase reviews and marks published findings as historical. Project introductions will close.</p>
      <button type="button" onClick={()=>act("reopen",{confirmPhase:r.phase})}>Confirm reopening · {r.phase}</button>
    </details>}
    {current&&r&&!r.publishedAt&&<>
      <p>All participants must approve the exact response before publication. Check that the owner is a fictional role and the explanation contains no private details.</p>
      <p>Your response decision · {r.mine==="APPROVE"?"Approved":r.mine==="DECLINE"?"Declined":"Pending"}</p>
      <div className={s.actions}>
        <button disabled={r.mine==="APPROVE"} onClick={()=>act("approve")}>Approve response</button>
        <button disabled={r.mine==="DECLINE"} onClick={()=>act("decline")}>Decline response</button>
        {facilitator&&<button className={s.primary} disabled={!r.approved} onClick={()=>act("publish")}>Publish response</button>}
      </div>
    </>}
    {current&&!r?.publishedAt&&facilitator&&<details key={r?.id??"new"} open={!r}>
      <summary>{r?"Replace or discard response":"Propose an institutional response"}</summary>
      <p>Use fictional, public-safe details. Replacing this proposal resets its approvals. Publication records a recommendation. Reopening requires a separate confirmation.</p>
      <form autoComplete="off" method="post" onSubmit={e=>{
        e.preventDefault();act("prepare",Object.fromEntries(new FormData(e.currentTarget)));
      }}>
        <label>Institutional decision<select required name="decision" defaultValue={r?.decision??""}>
          <option value="" disabled>Choose an action</option>
          {Object.entries(responseDecisions).map(([key,title])=><option key={key} value={key}>{title}</option>)}
        </select></label>
        <label>Why take this action?<textarea name="reason" maxLength={600} required defaultValue={r?.reason}/></label>
        <label>Follow-up owner (fictional role)<input name="owner" required maxLength={120} defaultValue={r?.owner}/></label>
        <label>Next review date (UTC)<input name="nextReview" required type="date" defaultValue={r?.nextReview}/></label>
        <label>Should the workshop reopen?<select name="phase" required defaultValue={r?r.phase??"KEEP_CLOSED":""}>
          <option value="" disabled>Choose whether to reopen</option>
          <option value="KEEP_CLOSED">Keep closed</option>
          {PHASES.map(p=><option key={p} value={p}>Reopen · {p}</option>)}
        </select></label>
        <button className={s.primary}>{r?"Replace response and reset approvals":"Prepare response"}</button>
      </form>
      {r&&<button type="button" onClick={()=>act("discard")}>Discard response draft and approvals</button>}
    </details>}
    {current&&!facilitator&&!r&&<p>The facilitator can propose a response for everyone to review.</p>}
  </section>;
}
