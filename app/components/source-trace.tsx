"use client";

import {useState,type ReactNode} from "react";
import {traceWorkshop,type Citations,type Reading} from "../../lib/issues/workshop-origins";
import s from "./claim-examination.module.css";

export function SourceTrace({refs,example,overview}:{
  refs:Citations;example?:Reading;overview?:(result:ReturnType<typeof traceWorkshop>)=>ReactNode;
}){
  const [index,select]=useState(0);
  const [reading,setReading]=useState<Reading>({});
  const [target,setTarget]=useState("");
  const [reason,setReason]=useState("");
  const [objection,setObjection]=useState("");
  const ref=refs[index];
  if(!ref?.id||!refs.some(r=>r.selected))return null;
  const result=traceWorkshop(refs,reading);
  const current=result.links.find(l=>l.from===ref.id);
  const disputed=current?.status==="disputed";
  function inspect(i:number){
    select(i);setTarget("");setReason("");setObjection("");
  }
  function clear(){
    const next={...reading};
    delete next[ref.id];
    setReading(next);inspect(index);
  }
  const matched=result.origins.filter(id=>!id.startsWith("observation:"));
  const hypotheses=result.origins.length-matched.length;
  return <section className={s.card} aria-label="Source paths">
    <h3>Do the sources share an origin?</h3>
    {overview?<p>Trace links across this round. Choose an original observation, then link reports that draw on it. Your assumptions disappear when you leave this view.</p>:
      <p>Start with the selected wording. Compare its citations with other visible contributions in this round.</p>}
    {example&&<p>Imagine the news article and brief both quote the same survey. What would change?<br/>
      <button type="button" onClick={()=>{setReading(example);inspect(0)}}>Try one shared survey</button>
    </p>}
    {overview&&<button type="button" onClick={()=>{setReading({});inspect(0);}}>Clear assumptions</button>}
    <div className={s.traceStatus} role="status">
      <strong>{matched.length} matched source {matched.length===1?"record":"records"} · {hypotheses} reader {hypotheses===1?"hypothesis":"hypotheses"}</strong>
      <div>{result.unresolved.length} unresolved {result.unresolved.length===1?"step":"steps"} · Independence unknown</div>
      {result.shared.map(({origin,paths})=><div key={origin}>
        {result.titles.get(origin)} · {paths.length} visible {paths.length===1?"reference":"references"} to this origin
      </div>)}
    </div>
    {overview?.(result)}
    <details>
      <summary>Trace a citation</summary>
      <p>These choices stay in this view. Closing the reader clears them. No sites are contacted.</p>
      <label>Visible citation
        <select value={index} onChange={e=>inspect(Number(e.target.value))}>
          {refs.map((r,i)=><option key={r.id} value={i}>{overview?"":r.selected?"Selected · ":"Other · "}{r.title}</option>)}
        </select>
      </label>
      <div aria-live="polite">
        <strong><bdi>{ref.title}</bdi></strong>
        <p>{!overview&&<>{ref.selected} uses in the selected wording · </>}{ref.uses} in this round</p>
        {(ref.supports+ref.challenges+ref.context)>0&&<p>{ref.supports} supporting · {ref.challenges} challenging · {ref.context} for context</p>}
        {ref.record&&<>
          <p>{ref.record.finding}</p><p>{ref.record.method}</p><p><strong>Limit</strong> · {ref.record.limit}</p>
          <p>Matching text identifies a source record. It cannot authenticate the author or establish independence.</p>
        </>}
        {current?<div className={s.tracePath}>
          <strong>{disputed?"Disputed link":ref.record?"Bundled source":"Your proposed link"}</strong>
          <p>{result.titles.get(current.to)}</p>
          <p>{current.reason}</p>
          {!ref.record && reading[ref.id]?.reason && disputed&&<p>Original reason · {reading[ref.id].reason}</p>}
          {refs.some(r=>r.id===current.to)&&<button type="button" onClick={()=>inspect(refs.findIndex(r=>r.id===current.to))}>Follow this link</button>}
        </div>:<p>Origin unknown. Repeating a URL does not add another observation.</p>}
      </div>
      {!current?<div className={s.traceForm}>
        <label>What does it draw on?
          <select value={target} onChange={e=>setTarget(e.target.value)}>
            <option value="">Leave unresolved</option>
            <option value="original">This reports an original observation</option>
            {refs.filter(r=>r.id!==ref.id).map(r=><option value={r.id} key={r.id}>{r.title}</option>)}
          </select>
        </label>
        <label>Reason for this link
          <textarea value={reason} maxLength={240} rows={2} autoComplete="off" spellCheck={false} onChange={e=>setReason(e.target.value)}/>
        </label>
        <button type="button" disabled={!target||!reason.trim()} onClick={()=>{
          setReading({...reading,[ref.id]:{target,reason:reason.trim()}});inspect(index);
        }}>Test this link</button>
      </div>:disputed?<button type="button" onClick={()=>{
        if(ref.record)clear();
        else setReading({...reading,[ref.id]:{...reading[ref.id],dispute:undefined}});
      }}>Restore this link</button>:<div className={s.traceForm}>
        <label>Why might this link be wrong?
          <textarea value={objection} maxLength={240} rows={2} autoComplete="off" spellCheck={false} onChange={e=>setObjection(e.target.value)}/>
        </label>
        <button type="button" disabled={!objection.trim()} onClick={()=>{
          // Preserve the reader’s "original" choice. The resolved graph node
          // is a display target and cannot be submitted as a publication.
          const proposal=reading[ref.id]??{target:current.to,reason:current.reason};
          setReading({...reading,[ref.id]:{...proposal,dispute:objection.trim()}});
          setObjection("");
        }}>Dispute this link</button>
        {!ref.record&&<button type="button" onClick={clear}>Remove proposal</button>}
      </div>}
      {!overview&&<button type="button" onClick={()=>{setReading({});inspect(0);}}>Reset source paths</button>}
    </details>
  </section>;
}
