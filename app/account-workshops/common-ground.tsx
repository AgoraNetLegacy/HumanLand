"use client";
import {useState} from "react";
import type {IdeaInput} from "@/lib/idea-map";
import {revealedGoals} from "@/lib/investigations/common";

export function CommonGround({items,cycle}:{items:IdeaInput[];cycle:string}){
  const [pair,setPair]=useState<string[]>([]);
  const visible=revealedGoals(items,cycle);
  const selected=visible.filter(c=>pair.includes(c.id));
  if(visible.length<2)return null;
  return <details className="review-box">
    <summary>Look for common ground</summary>
    <p>Choose two revealed ideas. Compare their goals and trade-offs before replying. Your selection stays here and never counts as support.</p>
    {visible.map((c,i)=><button type="button" key={c.id} aria-pressed={pair.includes(c.id)}
      className={pair.includes(c.id)?"primary":"outline"}
      disabled={selected.length===2&&!pair.includes(c.id)}
      onClick={()=>setPair(pair.includes(c.id)?pair.filter(id=>id!==c.id):[...selected.map(x=>x.id),c.id])}>
      Idea {i+1} · {c.body.slice(0,65)}{c.body.length>65?"…":""}</button>)}
    {selected.length===2&&<div>
      {selected.map(c=><blockquote key={c.id} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",margin:"12px 0"}}>{c.body}</blockquote>)}
      <p>What outcome might both ideas support? Where do the trade-offs differ? Ask the authors to confirm or correct your reading in a reply. It is fine to find no overlap.</p>
      <button type="button" onClick={()=>setPair([])}>Clear comparison</button>
    </div>}
  </details>;
}
