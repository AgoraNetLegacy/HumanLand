"use client";

import {useNoteLibrary} from "../components/note-library";
import {useMemo,useState} from "react";
import {measurementsFor,measurementLine,type Relation} from "@/lib/issues/correction-impact";

export function MeasurementPicker({body,append}:{body:string;append:(text:string)=>void}){
  const editions=useNoteLibrary();
  const measurements=useMemo(()=>measurementsFor(editions),[editions]);
  const [selection,choose]=useState("");
  const [relation,setRelation]=useState<Relation>("Background");
  const [reason,explain]=useState("");
  const m=measurements.find(item=>item.digest+"."+item.field===selection);
  const line=m?measurementLine(m,relation,reason):"";
  const next=body+(body?"\n\n":"")+line;
  const duplicate=!!line&&body.split(/\r?\n/).includes(line);
  return <details>
    <summary>Cite a measurement</summary>
    <p>Choose a fictional record. The citation and your reason become part of your contribution when you submit it.</p>
    <label>Measurement to cite
      <select value={m?selection:""} onChange={e=>{choose(e.target.value);explain("");setRelation("Background");}}>
        <option value="">Choose an edition and field</option>
        {measurements.map(item=><option key={item.title} value={item.digest+"."+item.field}>{item.title}</option>)}
      </select>
    </label>
    {m&&<>
      {m.correction&&<p role="status">Edition {m.correction.edition} · {m.correction.reason} {m.status==="Unchanged"?"This field stayed the same.":""}</p>}
      <label>How you use this measurement
        <select value={relation} onChange={e=>setRelation(e.target.value==="Depends on"?"Depends on":"Background")}>
          <option value="Background">Background only</option>
          <option value="Depends on">My argument depends on it</option>
        </select>
      </label>
      <label>Why cite this number?
        <input type="text" maxLength={180} value={reason} onChange={e=>explain(e.target.value)}
          autoComplete="off" spellCheck={false} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault();}}/>
      </label>
      <button type="button" disabled={!line||duplicate||next.length>4000} onClick={()=>{
        append(next);choose("");explain("");setRelation("Background");
      }}>Add measurement to draft</button>
      {duplicate&&<p>Already in this draft.</p>}
      {next.length>4000&&<p>Shorten the draft to fit the citation within 4,000 characters.</p>}
    </>}
  </details>;
}
