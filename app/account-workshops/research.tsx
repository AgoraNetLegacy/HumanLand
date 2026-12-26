"use client";

import {useEffect,useState} from "react";
import {appendResearch,researchNote,type Material,type IncomingResearch} from "@/lib/issues/research";

export function useResearch(material?:Material) {
  const [hash,setHash]=useState("");
  useEffect(()=>{
    const read=()=>setHash(window.location.hash);
    read();
    window.addEventListener("hashchange",read);
    return ()=>window.removeEventListener("hashchange",read);
  },[]);
  if(!hash.startsWith("#research="))return undefined;
  return material ? researchNote(material,hash.slice(10)) : null;
}

export function workshopWithResearch(id:string,note:IncomingResearch){
  return "/account-workshops?w="+encodeURIComponent(id)+"&research="+encodeURIComponent(note.issue)+"."+note.edition+"#research="+note.code;
}

type Editor={body:string;append:(value:string)=>void};
export function ResearchPanel({note,workshops,editor}:{
  note:IncomingResearch;
  workshops?:{id:string;title:string;turn:string}[];
  editor?:Editor;
}){
  const [confirmed,setConfirmed]=useState(false);
  const result=appendResearch(editor?.body??"",note);
  return <section className="review-box" aria-label="Research note preview">
    <h2>{note.marker}</h2>
    <p>Check the sources, labels and disagreement. Anyone can change the selections in a link.</p>
    <a href={"/challenges/"+note.issue+"?edition="+note.edition+"#sources"} target="_blank" rel="noreferrer">Inspect this edition in a new tab →</a>
    <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginBlock:16}}>{note.text}</div>
    {result.error ? <p role="status">{result.error}</p> : workshops ? <>
      <p>Choose an open turn or create a workshop below. Nothing has been added to a draft.</p>
      {workshops.filter(w=>w.turn==="available").map(w=>
        <p key={w.id}><a href={workshopWithResearch(w.id,note)}>{w.title} →</a></p>)}
    </> : editor ? <>
      <p>Add your own reasoning in the editor. Check your draft storage preference before appending. You decide when to submit.</p>
      <p role="status">{result.remaining} characters remaining after adding this note.</p>
        <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
          I reviewed the note for this turn</label>
        <button type="button" disabled={!confirmed} onClick={()=>{
          if(confirmed && result.next){setConfirmed(false);editor.append(result.next);}
        }}>Append research to draft</button>
    </> : <p role="status">An available turn is required. Nothing has been added.</p>}
  </section>;
}
