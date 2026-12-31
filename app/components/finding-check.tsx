"use client";

import {useState} from "react";
import {findingEvidence} from "@/lib/finding-evidence";
import type {IdeaInput} from "@/lib/idea-map";
import {useNoteLibrary} from "./note-library";
import {SourceTrace} from "./source-trace";
import s from "./finding-check.module.css";

export function FindingCheck({contributions,selected,mode}:{contributions:IdeaInput[];selected:string[];mode:"draft"|"review"|"lab"}){
 const extra=useNoteLibrary();
 if(!selected.length&&mode==="draft")return null;
 const r=findingEvidence(contributions,selected,extra);
 if(!selected.length&&!r.unlinkedChallenges.length)return null;
 const repeated=r.groups.filter(g=>g.originals.length>1);
 const reused=[...r.urls.map(r=>({...r,label:"URL"})),...r.records.map(r=>({...r,label:"research record"}))].filter(row=>row.uses>1);
 const snippet=(c:IdeaInput)=>c.body.length>130?c.body.slice(0,130)+"…":c.body;
 return <aside className={s.box} aria-label="Evidence to check">
  <h4>{mode==="review"?"Before approving this finding":"What supports this finding?"}</h4>
  <p role="status"><strong>{r.linked.length} linked</strong> · {r.groups.length} discussion {r.groups.length===1?"card":"cards"} · {r.urls.length} distinct {r.urls.length===1?"URL":"URLs"} · {r.records.length} matched research {r.records.length===1?"record":"records"}</p>
  {r.missing&&<p>Unavailable references are excluded. Recheck the selection.</p>}
  {r.unresolved&&<p>Some research notes could not be matched. Check the originals.</p>}
  {repeated.map(g=><p key={g.first.id}><strong>{g.originals.length} use the same wording</strong> · “{snippet(g.first)}”</p>)}
  {reused.map((row,i)=><p key={i}><strong>{row.uses} cite the same {row.label}</strong> · {row.title}</p>)}
  {r.urls.filter(u=>u.supports&&u.challenges).map(u=><p key={u.id}>
   <strong>Same link, different uses</strong> · {u.supports} marked as support, {u.challenges} as a challenge. Compare the claims citing {u.title}.
  </p>)}
  {r.disputes.length>0&&<p><strong>Included challenges · {r.disputes.length}</strong> Check how each linked objection affects the finding.</p>}
  {r.unlinkedChallenges.length>0&&<div className={s.caution}>
    <strong>Challenges outside the selection</strong>
    <p>Address these in the finding or explain what remains uncertain.</p>
    <ul>{r.unlinkedChallenges.map(c=><li key={c.id}>
      {mode==="lab"?snippet(c):<a href={"#contribution-"+c.id}>{snippet(c)}</a>}
      {c.sourceRole==="DISPUTES"&&<strong> · Challenges the claim</strong>}
      {c.sourceUrl&&<div>{c.sourceUrl}</div>}
    </li>)}</ul>
  </div>}
  <p>These counts overlap. Repetition and different links cannot establish independent evidence or agreement. Check who collected the original observations.</p>
  {mode==="review"&&r.refs.length>0&&<details>
   <summary>Check whether the sources share an origin</summary>
   <SourceTrace key={JSON.stringify(r.refs)} refs={r.refs}/>
  </details>}
 </aside>;
}

export function FindingExercise({items}:{items:IdeaInput[]}){
 const [include,setInclude]=useState(false);
 const selected=items.filter(c=>include||c.sourceRole!=="DISPUTES").map(c=>c.id);
 return <section id="finding-check" className="review-box" aria-label="Finding exercise">
  <h2>Do twelve references mean twelve confirmations?</h2>
  <p>A fictional facilitator chose twelve statements about private water operators. Another reader used the same words and link to challenge the claim.</p>
  <button type="button" className="outline" aria-pressed={include} onClick={()=>setInclude(!include)}>
   {include?"Return to the original selection":"Include the challenge"}
  </button>
  <FindingCheck mode="lab" contributions={items} selected={selected}/>
  {include&&<p><strong>What can we say?</strong> Readers disagree about one report. To compare operators, ask for independent service records from comparable communities.</p>}
 </section>;
}
