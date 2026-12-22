"use client";

type Evidence = {id:string;author:string;body:string;restricted:boolean;canView:boolean};

export function EvidencePicker({contributions,selected=[]}:{contributions:Evidence[];selected?:string[]}) {
  const available=contributions.filter(c=>c.canView&&!c.restricted);
  const missing=selected.some(id=>!available.some(c=>c.id===id));
  return <fieldset className="evidence-picker">
    <legend>Link contributions to this finding</legend>
    <p>Choose up to 20 contributions from this phase. Links stay in the private workshop, not the public export; they do not establish factual accuracy. If you have no supporting evidence, describe the gap in the finding.</p>
    {missing&&<p className="revisit-warning">A previous reference is no longer available or is restricted. Saving a revision will remove it while preserving the earlier version.</p>}
    {available.length?available.map(c=><label key={c.id} className="evidence-choice"><input type="checkbox" name="evidenceId" value={c.id} defaultChecked={selected.includes(c.id)}/><span><strong>{c.author}</strong> — {c.body.length>140?c.body.slice(0,140)+"…":c.body}</span></label>):<p>No available contributions to link.</p>}
  </fieldset>;
}

export function EvidenceReferences({ids,contributions}:{ids:string[];contributions:Evidence[]}) {
  if(!ids.length)return <p className="evidence-reference-note">No contributions linked to this finding.</p>;
  return <div className="evidence-references">
    <h4>Linked contributions ({ids.length})</h4>
    <ul>{ids.map(id=>{
      const c=contributions.find(c=>c.id===id);
      return <li key={id}>{c?.canView&&!c.restricted?<a href={"#contribution-"+id}>{c.author}: {c.body.length>100?c.body.slice(0,100)+"…":c.body}</a>:<span>Reference unavailable or restricted</span>}</li>;
    })}</ul>
  </div>;
}
