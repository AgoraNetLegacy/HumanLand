"use client";

import { useState } from "react";
import { CLAIM_TYPES, SOURCE_ROLES, isClaimType, isSourceRole } from "@/lib/claim-types";
import { groupIdeas, type Idea, type IdeaInput } from "@/lib/idea-map";
import { branches, connections } from "@/lib/reasoning";
import styles from "./reasoning-map.module.css";

type Entry=IdeaInput & {alias?:string};
type Node=Idea<Entry>;
const all="All ideas";
const typeName=(c:Entry)=>isClaimType(c.claimType)?CLAIM_TYPES[c.claimType]:"Contribution";

function Origins({idea,lab}:{idea:Node;lab:boolean}){
  return <details className={styles.origins}>
    <summary>Originals and sources ({idea.originals.length})</summary>
    <ul>{idea.originals.map((c,i)=><li key={c.id}>
      {lab?c.alias:<a href={"#contribution-"+c.id}>Open original {i+1}</a>}
      {c.sourceUrl&&<> · {isSourceRole(c.sourceRole)?SOURCE_ROLES[c.sourceRole]:"Source"} · {c.sourceUrl}</>}
    </li>)}</ul>
  </details>;
}

function Point({idea,lab}:{idea:Node;lab:boolean}){
  const c=idea.first;
  return <>
    <strong>{typeName(c)}</strong>
    {c.revisions.some(r=>r.kind==="CORRECTION")&&" · Corrected"}
    {idea.originals.some(o=>o.sourceRole==="DISPUTES")&&<strong className={styles.caution}> · Disputing source</strong>}
    <p>{c.body}</p>
    <Origins idea={idea} lab={lab}/>
  </>;
}

function Branches({nodes,lab}:{nodes:Node[];lab:boolean}){
  const [branch,setBranch]=useState(all);
  const [selected,select]=useState("");
  const [disputed,setDisputed]=useState(new Set<string>());
  const categories=new Map<string,Node[]>([[all,nodes]]);
  for(const node of nodes)for(const key of branches(node)){
    if(!categories.has(key))categories.set(key,[]);
    categories.get(key)!.push(node);
  }
  const current=categories.has(branch)?branch:all;
  const list=categories.get(current)!;
  const focus=list.find(n=>n.first.id===selected)??list[0];
  const links=connections(focus,nodes);
  function toggle(key:string){
    setDisputed(previous=>{
      const next=new Set(previous);
      if(!next.delete(key))next.add(key);
      return next;
    });
  }
  return <>
    <div className={styles.tree} role="group" aria-label="Browse by reasoning role">
      {[...categories].map(([key,entries])=><button type="button" key={key} aria-pressed={current===key}
        onClick={()=>{setBranch(key);select("")}}>{key} <span>{entries.length}</span></button>)}
    </div>
    <label>Explore a statement
      <select value={focus.first.id} onChange={e=>select(e.target.value)}>
        {list.map(({first:c},i)=><option value={c.id} key={c.id}>{i+1}. {c.body.slice(0,100)}{c.body.length>100?"…":""}</option>)}
      </select>
    </label>
    <div className={styles.focus} key={focus.first.id} aria-live="polite">
      <Point idea={focus} lab={lab}/>
    </div>
    <p>Follow replies or compare shared terms. A suggested link can connect opposite claims. Challenges affect only this view and reset when you leave this round or close the map.</p>
    {!links.length&&<p role="status">No direct replies or suggested links here. Explore another statement or check the questions and challenges.</p>}
    <div className={styles.links}>
      {links.map(({idea,label,hint})=>{
        const key=JSON.stringify([focus.first.id,idea.first.id].sort());
        const challenged=hint&&disputed.has(key);
        return <div key={key} className={styles.edge} data-challenged={!!challenged}>
          <div className={styles.tag} role="status">{challenged?"Link challenged":label}</div>
          {hint&&!challenged&&<div>Shared terms · {hint.shared.join(", ")}
            {hint.cautions.length>0&&<div className={styles.caution}>{hint.cautions.join(" · ")}</div>}
          </div>}
          <Point idea={idea} lab={lab}/>
          <div className={styles.actions}>
            <button type="button" onClick={()=>{setBranch(all);select(idea.first.id)}}>Explore this idea</button>
            {hint&&<button type="button" onClick={()=>toggle(key)}>{challenged?"Restore suggestion":"Challenge link"}</button>}
          </div>
        </div>;
      })}
    </div>
  </>;
}

export function ReasoningMap({items,question,lab=false}:{items:Entry[];question:string;lab?:boolean}){
  const [round,setRound]=useState("");
  const scopes=new Map<string,Node[]>();
  for(const node of groupIdeas(items)){
    const key=JSON.stringify([node.first.phase,node.first.cycleKey]);
    if(!scopes.has(key))scopes.set(key,[]);
    scopes.get(key)!.push(node);
  }
  if(!scopes.size)return null;
  const scope=scopes.has(round)?round:[...scopes.keys()][lab?0:scopes.size-1];
  const nodes=scopes.get(scope)!;
  return <section className={styles.map} aria-label="Reasoning map">
    <h3>Reasoning map</h3>
    <p>Only shared statements appear. Branches reflect author labels, disputing sources and question marks. An idea can appear on several branches. Repetition adds no weight.</p>
    <label>Discussion round
      <select value={scope} onChange={e=>setRound(e.target.value)}>
        {[...scopes].map(([key,group],i)=><option key={key} value={key}>{i+1} · {group[0].first.phase}</option>)}
      </select>
    </label>
    <div className={styles.root}>{question}</div>
    <Branches nodes={nodes} key={scope} lab={lab}/>
  </section>;
}
