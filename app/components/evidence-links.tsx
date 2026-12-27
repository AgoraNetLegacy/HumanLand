"use client";

import {useState} from "react";
import {FindingCheck} from "./finding-check";
import { available as canReference, groupIdeas, type IdeaInput } from "@/lib/idea-map";
import { isSourceRole, SOURCE_ROLES } from "@/lib/claim-types";

type Evidence = IdeaInput & {author:string;restricted:boolean;canView:boolean};

export function ReviewGaps({contributions,selected}:{contributions:Evidence[];selected:string[]}){
  return <FindingCheck mode="review" contributions={contributions} selected={selected}/>;
}

type PickerProps={contributions:Evidence[];selected?:string[]};
export function EvidencePicker(props:PickerProps){
  const first=props.contributions[0];
  const scope=[first?.phase,first?.cycleKey];
  return <Picker key={JSON.stringify([scope,props.selected])} {...props}/>;
}
function Picker({contributions,selected=[]}:PickerProps){
  const [checked,setChecked]=useState(selected);
  const groups=groupIdeas(contributions);
  const missing=selected.some(id=>!contributions.some(c=>c.id===id&&canReference(c)));
  return <fieldset className="evidence-picker">
    <legend>Link contributions to this finding</legend>
    <p>Choose up to 20 contributions from this phase. Links stay in this workshop. Multiple accounts citing a source do not independently confirm it. If you have no supporting evidence, describe the gap in the finding.</p>
    {missing&&<p className="revisit-warning">A previous reference is no longer available or is restricted. Saving a revision will remove it while preserving the earlier version.</p>}
    {groups.length?groups.map(({first,originals})=>{
      const choices=originals.map(c=><label key={c.id} className="evidence-choice">
        <input type="checkbox" name="evidenceId" value={c.id} checked={checked.includes(c.id)}
          onChange={e=>setChecked(e.target.checked?[...checked,c.id]:checked.filter(id=>id!==c.id))}/>
        <span><strong>{c.author}</strong> — {c.body.length>140?c.body.slice(0,140)+"…":c.body}
          {c.sourceUrl&&<small> · {isSourceRole(c.sourceRole)?SOURCE_ROLES[c.sourceRole]:"Source"} · {c.sourceUrl}</small>}
        </span>
      </label>);
      return originals.length===1?choices[0]:
        <details key={first.id} open={originals.some(c=>selected.includes(c.id))||undefined}>
          <summary>Choose originals for “{first.body.slice(0,100)}{first.body.length>100?"…":""}”</summary>
          {choices}
        </details>;
    }):<p>No available contributions to link.</p>}
    <FindingCheck mode="draft" contributions={contributions} selected={checked}/>
  </fieldset>;
}

export function EvidenceReferences({ids,contributions}:{ids:string[];contributions:Evidence[]}) {
  if(!ids.length)return <p className="evidence-reference-note">No contributions linked to this finding.</p>;
  return <div className="evidence-references">
    <h4>Linked contributions</h4>
    <ul>{ids.map(id=>{
      const c=contributions.find(c=>c.id===id);
      return <li key={id}>{c&&canReference(c)?<a href={"#contribution-"+id}>{c.author}: {c.body.length>100?c.body.slice(0,100)+"…":c.body}</a>:<span>Reference unavailable or restricted</span>}</li>;
    })}</ul>
  </div>;
}
