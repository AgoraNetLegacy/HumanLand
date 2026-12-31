import {PublicDisclosure} from "../components/assistance";
import type { Workshop } from "./panel";
import { changeLabel, FindingHistory } from "../components/finding-history";

type Props={
 current:Workshop;
 disabled:boolean;
 canPrepare:boolean;
 act:(e:React.FormEvent<HTMLFormElement>,action:string,extra?:Record<string,unknown>)=>void;
};

export function PublicationPanel({current,disabled,canPrepare,act}:Props){
 const {publication:draft,findings}=current;
 const latest=findings[0],source=draft??latest;
 const mine=draft?.consents.find(c=>c.memberId===current.memberId);
 const version=latest?.version??null;
 const expectedDraftId=draft?.id??null;
 return <>
  {canPrepare&&<form id="prepare-preview" tabIndex={-1} method="post" className="review-box" key={JSON.stringify([current.id,version,expectedDraftId])}
   onSubmit={e=>act(e,"prepare",{baseVersion:version,expectedDraftId})}>
   <h3>{latest?"Update the public finding":"Prepare a public preview"}</h3>
   <p>The title, question and text below will become public after everyone consents and the facilitator publishes. Leave out names, votes and private discussion.</p>
   {draft&&<p>Preparing a replacement will reset all consent decisions.</p>}
   {latest&&<>
    <p>Version {version} will stay in the public history. A follow-up records progress and starts a new 30-day review period. A correction keeps the existing due date.</p>
    <label>Update type
     <select name="changeKind" required defaultValue={draft?.changeKind??(latest.invalidatedAt?"REVISED":"")}>
      {latest.invalidatedAt?<option value="REVISED">Revision after reopening</option>:<>
       <option value="">Choose an update</option>
       <option value="FOLLOW_UP">Follow-up</option>
       <option value="CORRECTION">Correction</option>
      </>}
     </select>
    </label>
    <label>Public change note
     <textarea name="changeNote" maxLength={1000} required defaultValue={draft?.changeNote??""} aria-describedby="change-guidance"/>
    </label>
    <p id="change-guidance">Describe what happened, what remains uncertain or what was wrong in the earlier version.</p>
   </>}
   <label>Public conclusion<textarea name="summary" required maxLength={4000} defaultValue={source?.summary??""}/></label>
   <PublicDisclosure/>
   <label>Disagreement and uncertainty<textarea name="dissent" required maxLength={4000} defaultValue={source?.dissent??""}/></label>
   <label>Next step<textarea name="nextStep" required maxLength={4000} defaultValue={source?.nextStep??""}/></label>
   <button disabled={disabled}>Prepare public preview</button>
  </form>}
  {draft&&<section id="consent" tabIndex={-1} className="review-box">
   <h3>Publication consent</h3>
   <p><strong>{current.title}</strong> — {current.question}</p>
   {draft.changeKind&&<>
    <p><strong>{changeLabel(draft.changeKind)}</strong>{draft.baseVersion&&<> · <a href={"#finding-"+draft.baseVersion}>Review version {draft.baseVersion}</a></>}</p>
    {draft.changeNote&&<p style={{whiteSpace:"pre-wrap"}}>{draft.changeNote}</p>}
    <p>{draft.changeKind==="CORRECTION"&&latest?.tracking?"The current follow-up date will stay in place.":"Follow-up will be due 30 days after publication."}</p>
   </>}
   <p style={{whiteSpace:"pre-wrap"}}>{draft.summary}</p>
   <p style={{whiteSpace:"pre-wrap"}}>Disagreement: {draft.dissent}</p>
   <p style={{whiteSpace:"pre-wrap"}}>Next step: {draft.nextStep}</p>
   <ul>{draft.consents.map(c=><li key={c.memberId}>{c.name} · {c.decision.toLowerCase()}</li>)}</ul>
   {mine&&<>
    <form method="post" onSubmit={e=>act(e,"consent",{draftId:draft.id,agree:true})}>
     <button disabled={disabled||mine.decision==="CONSENTED"}>I consent to this version</button>
    </form>
    <form method="post" onSubmit={e=>act(e,"consent",{draftId:draft.id,agree:false})}>
     <button disabled={disabled||mine.decision==="DECLINED"}>I do not consent</button>
    </form>
   </>}
   {canPrepare&&<form method="post" onSubmit={e=>act(e,"publish",{draftId:draft.id})}>
    <button disabled={disabled||draft.consents.some(c=>c.decision!=="CONSENTED")}>Publish approved finding</button>
   </form>}
  </section>}
  {latest&&<>
   <p><a href={"/api/finding?workshopId="+encodeURIComponent(current.id)}>Download public record</a> · <a href={"/public-record/"+encodeURIComponent(current.id)}>View published record</a> · <a href="/verify">Verify a record</a></p>
   <p id="project-options" tabIndex={-1}><a href={"/projects?w="+encodeURIComponent(current.id)}>Open institution project →</a></p>
   <p><a href={"/contracts?w="+encodeURIComponent(current.id)}>Propose or review a social contract →</a></p>
   <FindingHistory findings={findings} privateView/>
  </>}
 </>;
}
