"use client";

import {useNoteLibrary} from "./note-library";
import {useId,useState} from "react";
import {assistanceLabels,disclosure,isAssistance,type Assistance} from "@/lib/assistance";
import {inspectResearch} from "@/lib/issues/workshop-origins";

const options=Object.entries(assistanceLabels).map(([value,label])=><option key={value} value={value}>{label}</option>);

export function DraftDisclosure({value,change,disabled}:{value:Assistance;change:(value:Assistance)=>void;disabled:boolean}){
  const field=useId();
  return <>
    <label htmlFor={field}>Writing assistance (optional)</label>
    <select id={field} disabled={disabled} value={value} onChange={e=>{if(isAssistance(e.target.value))change(e.target.value)}}>{options}</select>
    <small>Describe your own contribution. Research suggestions carry separate labels. These statements are self-reported.</small>
  </>;
}

export function ResearchCheck({body,update}:{body:string;update?:(next:string)=>void}){
  const editions=useNoteLibrary();
  if(!body.includes("Research note · "))return null;
  const notes=inspectResearch(body,editions);
  const text=body.replace(/\r\n/g,"\n");
  return <>
    {notes.length!==(text.match(/^Research note · /gm)??[]).length&&<p>Incomplete research note. Check the original edition.</p>}
    {notes.map(n=>{
      const replace=(value:string)=>text.slice(0,n.start)+value+text.slice(n.end);
      return <div key={n.start} className="notice">
        <strong>{n.header}</strong>
        {n.matched?<p>{n.imported?"Note reports imported AI suggestions":"Note reports manual review"}
          {n.retained.length>0&&" · Retained suggestions "+n.retained.join(", ")}
          {n.question&&" · Retained AI question"} · Matches the cited edition. Origin unverified.</p>:n.unavailable?
          <p role="status">Research edition unavailable. Check the published library before relying on this note. No comparison was possible.</p>:<>
          <p role="status">{n.repair?"The original disagreement is missing.":"Unmatched research note. Check for changed or invented citations."}</p>
          {update&&n.repair&&<button type="button" disabled={replace(n.repair).length>4000}
            onClick={()=>update(replace(n.repair!))}>Restore original disagreement</button>}
          {update&&<button type="button" onClick={()=>{
            if(window.confirm("Remove this entire research block, including any edits inside it?"))update(replace(""));
          }}>Remove unmatched note</button>}
        </>}
      </div>;
    })}
  </>;
}

export function WritingLabel({value,body}:{value:unknown;body:string}){
  return <div><small>{disclosure(value)}</small><ResearchCheck body={body}/></div>;
}

export function RevisionFields({body,assistance,edit,guided=false}:{body:string;assistance:string;edit:boolean;guided?:boolean}){
  const [text,setText]=useState(edit?body:"");
  return <>
    <label>{edit?"Revised contribution":guided?"Correction (the original remains visible)":"Correction"}
      <textarea name="body" value={text} onChange={e=>setText(e.target.value)} required maxLength={4000} rows={3}/>
    </label>
    <label>{edit?"Assistance for revised wording":"Assistance for this correction"}
      <select name="assistance" defaultValue={edit?assistance:"UNDECLARED"}>{options}</select>
    </label>
    <ResearchCheck body={text} update={setText}/>
  </>;
}

// Public disclosure is deliberate, visible text in the exact consent preview.
// Do not derive it from private member metadata or change the receipt format.
export function PublicDisclosure(){
  const [status,setStatus]=useState("");
  return <details>
    <summary>Disclose assistance on this public finding</summary>
    <p>Only describe how the public finding was prepared. Everyone will review the wording before publication. Private workshop labels stay private.</p>
    <button type="button" onClick={e=>{
      const summary=e.currentTarget.form?.elements.namedItem("summary");
      if(!(summary instanceof HTMLTextAreaElement))return;
      const line="Workshop disclosure · AI assistance was used to prepare this finding.";
      if(summary.value.includes(line)){setStatus("Already included in the conclusion.");return}
      if(!summary.value.trim()){setStatus("Write a conclusion first.");return}
      const next=summary.value.trimEnd()+"\n\n"+line;
      if(next.length>summary.maxLength){setStatus("Shorten the conclusion to fit the disclosure.");return}
      summary.value=next;
      summary.dispatchEvent(new Event("input",{bubbles:true}));
      summary.focus();
      setStatus("Added to the public conclusion. Edit or remove it before preparing the preview.");
    }}>Add AI disclosure to conclusion</button>
    <p role="status">{status}</p>
  </details>;
}
