"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CLAIM_TYPES, SOURCE_ROLES, isClaimType, isSourceRole } from "@/lib/claim-types";
import { available, groupIdeas, type Idea, type IdeaInput } from "@/lib/idea-map";
import {SourceTrace} from "./source-trace";
import {amplification,citationRound,waterHypothesis} from "@/lib/amplification";
import {roundRepetition} from "@/lib/round-repetition";
import { compareText, branches, createReader } from "@/lib/reasoning";
import {useNoteLibrary} from "./note-library";
import {examineClaim} from "@/lib/claim-examination";
import {ExaminationDialog} from "./claim-examination";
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

type Examine=(id:string,opener:HTMLButtonElement)=>void;
function ExamineButton({entry,inspect}:{entry:Entry;inspect:Examine}){
  return <div className={styles.actions}>
    <button className={styles.inspect} type="button" aria-haspopup="dialog"
      onClick={e=>inspect(entry.id,e.currentTarget)}>Examine this claim</button>
  </div>;
}

function Branches({nodes,lab,inspect}:{nodes:Node[];lab:boolean;inspect:Examine}){
  const [branch,setBranch]=useState(all);
  const [selected,select]=useState("");
  const [disputed,setDisputed]=useState(new Set<string>());
  const [limit,setLimit]=useState(8);
  const categories=useMemo(()=>{
   const categories=new Map<string,Node[]>([[all,nodes]]);
  for(const node of nodes)for(const key of branches(node)){
    if(!categories.has(key))categories.set(key,[]);
    categories.get(key)!.push(node);
  }
   return categories;
  },[nodes]);
  const current=categories.has(branch)?branch:all;
  const list=categories.get(current)!;
  const focus=list.find(n=>n.first.id===selected)??list[0];
  const compare=useMemo(()=>createReader(nodes),[nodes]);
  const links=useMemo(()=>compare(focus),[compare,focus]);
  function navigate(branchName:string,id:string){
    setLimit(8);
    setBranch(branchName);
    select(id);
  }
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
        onClick={()=>navigate(key,"")}>{key} <span>{entries.length}</span></button>)}
    </div>
    <label>Explore a statement
      <select value={focus.first.id} onChange={e=>navigate(current,e.target.value)}>
        {list.map(({first:c},i)=><option value={c.id} key={c.id}>{i+1}. {c.body.slice(0,100)}{c.body.length>100?"…":""}</option>)}
      </select>
    </label>
    <div className={styles.focus} key={focus.first.id} aria-live="polite">
      <Point idea={focus} lab={lab}/>
      <ExamineButton entry={focus.first} inspect={inspect}/>
    </div>
    <p>Follow replies or compare shared terms. A suggested link can connect opposite claims. Challenges affect only this view and reset when you leave this round or close the map.</p>
    {!links.length&&<p role="status">No direct replies or suggested links here. Explore another statement or check the questions and challenges.</p>}
    <div className={styles.links}>
      {links.length>8&&<p role="status">Showing {Math.min(limit,links.length)} of {links.length} connections in discussion order.</p>}
      {links.slice(0,limit).map(({idea,label,hint})=>{
        const key=JSON.stringify([focus.first.id,idea.first.id].sort());
        const challenged=hint&&disputed.has(key);
        return <div key={key} className={styles.edge} data-challenged={!!challenged}>
          <div className={styles.tag} role="status">{challenged?"Link challenged":label}</div>
          {hint&&!challenged&&<div>Shared terms · {hint.shared.join(", ")}
            {hint.cautions.length>0&&<div className={styles.caution}>{hint.cautions.join(" · ")}</div>}
          </div>}
          <Point idea={idea} lab={lab}/>
          <div className={styles.actions}>
            <button type="button" onClick={()=>navigate(all,idea.first.id)}>Explore this idea</button>
            {hint&&<button type="button" onClick={()=>toggle(key)}>{challenged?"Restore suggestion":"Challenge link"}</button>}
          </div>
        </div>;
      })}
      {links.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+8)}>Show more connections</button>}
    </div>
  </>;
}

type Mode="amplification"|"repetition"|"map"|"compare"|"list";
type ReaderProps={entries:Entry[];lab:boolean};

function Statement({entry:c,lab}:{entry:Entry;lab:boolean}){
  return <>
    <strong>{typeName(c)}</strong>
    <p>{c.body}</p>
    {c.revisions.map((r,index)=>r.kind==="CORRECTION"&&
      <p key={index} className={styles.caution}>Author correction · {r.body||"See the original"}</p>)}
    {c.sourceUrl?<p><strong className={c.sourceRole==="DISPUTES"?styles.caution:undefined}>
      {isSourceRole(c.sourceRole)?SOURCE_ROLES[c.sourceRole]:"Source"}</strong><br/>{c.sourceUrl}</p>:<p>No source attached</p>}
    {lab?<small>{c.alias}</small>:<a href={"#contribution-"+c.id}>Open original</a>}
  </>;
}

function Amplification({entries,inspect,lab}:{entries:Entry[];inspect:Examine;lab:boolean}){
  const round=useMemo(()=>citationRound(entries,entries[0].phase,entries[0].cycleKey),[entries]);
  const [selection,setSelection]=useState("");
  if(!round.refs.length)return <p>No attached links to trace in this round. Use Check repetition to inspect wording.</p>;
  return <section aria-label="Amplification review">
    <p>{round.entries.length} of {entries.length} shared contributions attach a link. A shared source can reflect honest reuse. These patterns cannot establish coordination.</p>
    <SourceTrace refs={round.refs} key={JSON.stringify(round.refs)} example={lab?waterHypothesis(round.refs):undefined} overview={result=>{
      const family=result.shared.find(g=>g.origin===selection)??result.shared[0];
      if(!family)return <p>Choose <strong>Trace a citation</strong> to test a source link. Unresolved links stay outside the counts below.</p>;
      const data=amplification(round.entries,family.paths);
      return <>
        {result.shared.length>1&&<label>Origin to inspect
          <select value={family.origin} onChange={e=>setSelection(e.target.value)}>
            {result.shared.map(g=><option key={g.origin} value={g.origin}>{result.titles.get(g.origin)}</option>)}
          </select>
        </label>}
        <div className={styles.insight} role="status">
          <strong>Under this assumption</strong>
          <p>Links · {data.links} / Contributions · {data.uses} / Idea cards · {data.cards.length} / Disputing citations · {data.challenges}</p>
          <p>Repeated cards account for {data.repeated.reduce((n,c)=>n+c.originals.length,0)} of these {data.uses} contributions. Each card keeps its own wording and context.</p>
        </div>
        <details className={styles.origins}><summary>Which links are included?</summary>
          <ul>{family.paths.map(p=><li key={p.id}>{p.title} · {p.uses} uses</li>)}</ul>
        </details>
        {data.repeated.length>0&&<h4>Repeated wording citing this origin</h4>}
        {data.repeated.map(g=>{
          const dispute=g.originals.find(c=>c.sourceRole==="DISPUTES");
          return <div className={styles.edge} key={g.first.id}>
            <p>{g.first.body}</p>
            <p>Contributions · {g.originals.length} / Links · {g.sources.size}</p>
            <button type="button" onClick={e=>inspect((dispute??g.first).id,e.currentTarget)}>
              {dispute?"Inspect disputing citation":"Inspect wording"}
            </button>
          </div>;
        })}
        <p>Check whether these statements describe the same observation. Look for independent measurements, changes in scope and objections.</p>
      </>;
    }}/>
  </section>;
}

function Repetition({entries,inspect,lab}:{entries:Entry[];inspect:Examine;lab:boolean}){
  const data=useMemo(()=>roundRepetition(entries,entries[0].phase,entries[0].cycleKey),[entries]);
  const [selected,setSelected]=useState("");
  const groups=[
    ...data.repeats.map(g=>({id:"words-"+g.first.id,label:"Repeated wording · "+g.first.body,uses:g.originals})),
    ...data.reused.map(([url,uses])=>({id:"url-"+uses[0].id,label:"Reused URL · "+url,uses})),
    {id:"disputes",label:"All challenges and disputing citations",uses:data.challenges},
    {id:"questions",label:"Questions appearing once",uses:data.questions}
  ].filter(g=>g.uses.length);
  const group=groups.find(g=>g.id===selected)??groups[0];
  const [choice,setChoice]=useState("");
  const uses=group?.uses??[];
  const disputed=uses.filter(c=>c.sourceRole==="DISPUTES");
  const original=uses.find(c=>c.id===choice)??disputed[0]??uses[0];
  return <section className={styles.focus} aria-label="Repetition and dissent">
    <strong>What could repetition hide?</strong>
    <p>{data.total} shared contributions · {data.cards} idea cards · {data.urls} distinct {data.urls===1?"link":"links"}</p>
    <p>Matching words can express disagreement. Different links may repeat one study. These counts cannot establish agreement, independent evidence or coordination.</p>
    {group&&original?<>
      <label>What to inspect
        <select value={group.id} onChange={e=>{setSelected(e.target.value);setChoice("")}}>
          {groups.map(g=><option key={g.id} value={g.id}>{g.uses.length} · {g.label.slice(0,110)}</option>)}
        </select>
      </label>
      <div role="status">
        <strong>{group.label}</strong>
        <p>Contributions · {uses.length} / Distinct links · {new Set(uses.map(c=>c.sourceUrl).filter(Boolean)).size} / Disputing citations · {disputed.length}</p>
        {disputed.length>0&&<p className={styles.caution}>A citation challenges a claim here. Read the original before inferring support.</p>}
      </div>
      <label>Read a contribution
        <select value={original.id} onChange={e=>setChoice(e.target.value)}>
          {uses.map((c,i)=><option value={c.id} key={c.id}>{i+1} · {isSourceRole(c.sourceRole)?SOURCE_ROLES[c.sourceRole]:typeName(c)} · {c.body.slice(0,65)}</option>)}
        </select>
      </label>
      <Statement entry={original} lab={lab}/>
      <ExamineButton entry={original} inspect={inspect}/>
    </>:<p>No repeated cards, reused URLs, marked challenges or single questions found in this round. Paraphrases can still occur.</p>}
  </section>;
}

// Compare individual originals rather than collapsing matching wording. The same
// words can cite sources that disagree. The options come only from this cycle.
function Reader({entries,lab,nodes,initialMode,question}:{nodes:Node[];initialMode:Mode;question:string}&ReaderProps){
  const [examining,setExamining]=useState<string>();
  const opener=useRef<HTMLButtonElement|null>(null);
  const inspect:Examine=(id,target)=>{opener.current=target;setExamining(id)};
  // Store just the selection. Recompute against the current visible round so
  // a removed or restricted original cannot linger in an open dialog.
  const editions=useNoteLibrary();
  const claim=examining?examineClaim(entries,examining,lab,editions):undefined;
  useEffect(()=>{if(examining&&!claim)setExamining(undefined)},[examining,claim]);
  // Restore focus in the commit that removes the dialog. A later animation
  // frame can steal focus from the reader's next keyboard action.
  useLayoutEffect(()=>{
    if(examining || !opener.current)return;
    const target=opener.current;
    opener.current=null;
    if(target.isConnected)target.focus();
  },[examining]);
  function close(){setExamining(undefined)}
  const [mode,setMode]=useState<Mode>(initialMode);
  const [ids,setIds]=useState(["",""]);
  const left=entries.find(c=>c.id===ids[0])??entries[0];
  const right=entries.find(c=>c.id===ids[1]&&c!==left)??entries.find(c=>c!==left);
  const pair=right?[left,right]:[left];
  const hint=right?compareText(left.body,right.body):null;
  const current=!right&&mode==="compare"?"list":mode;
  function choose(side:number,id:string){
    const next=pair.map(c=>c.id);
    if(id===next[1-side])next[1-side]=next[side];
    next[side]=id;
    setIds(next);
  }
  return <>
    {claim&&<ExaminationDialog claim={claim} question={question} close={close}/>}
    <div className={styles.modes} role="group" aria-label="Reading format">
      <button type="button" aria-pressed={current==="map"} onClick={()=>setMode("map")}>Map</button>
      <button type="button" aria-pressed={current==="list"} onClick={()=>setMode("list")}>List view</button>
      <button type="button" aria-pressed={current==="repetition"} onClick={()=>setMode("repetition")}>Check repetition</button>
      <button type="button" aria-pressed={current==="amplification"} onClick={()=>setMode("amplification")}>Trace amplification</button>
      {right&&<button type="button" aria-pressed={current==="compare"} onClick={()=>setMode("compare")}>Compare arguments</button>}
    </div>
    {current==="amplification"?<Amplification entries={entries} lab={lab} inspect={inspect}/>:current==="repetition"?<Repetition entries={entries} lab={lab} inspect={inspect}/>:current==="map"?<Branches nodes={nodes} lab={lab} inspect={inspect}/>:current==="list"?
      <ol className={styles.flat} aria-label="Statements in discussion order">
        {entries.map(entry=><li key={entry.id}><Statement entry={entry} lab={lab}/><ExamineButton entry={entry} inspect={inspect}/></li>)}
      </ol>:<section aria-label="Argument comparison">
        <p>Choose any two originals from this round. Selecting the opposite argument swaps sides.</p>
        <div className={styles.pair}>
          {pair.map((entry,side)=><div className={styles.column} key={side}>
            <label>Argument {side===0?"A":"B"}
              <select value={entry.id} onChange={e=>choose(side,e.target.value)}>
                {entries.map((c,i)=><option key={c.id} value={c.id}>{i+1}. {typeName(c)} · {c.body.slice(0,90)}{c.body.length>90?"…":""}{c.sourceRole==="DISPUTES"?" · Disputing source":""}</option>)}
              </select>
            </label>
            <Statement entry={entry} lab={lab}/><ExamineButton entry={entry} inspect={inspect}/>
          </div>)}
        </div>
        <div className={styles.insight} role="status">
          <strong>What would distinguish these claims?</strong>
          {hint?.shared.length?<p>Shared terms · {hint.shared.slice(0,10).join(", ")}</p>:<p>No shared terms detected.</p>}
          {hint?.cautions.length?<p className={styles.caution}>{hint.cautions.join(" · ")}</p>:null}
          {right&&left.sourceUrl&&left.sourceUrl===right.sourceUrl&&<p>Both cite the same URL. Check for independent evidence.</p>}
          <p>These hints compare the original wording. Read corrections and sources before drawing a conclusion.</p>
        </div>
      </section>}
  </>;
}

export const ReasoningMap=memo(function ReasoningMap({items,question,lab=false,initialMode="map"}:{items:Entry[];question:string;lab?:boolean;initialMode?:Mode}){
  const [round,setRound]=useState("");
  // A native select can change before React is ready to swap the paired option.
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const scopes=useMemo(()=>{
  const scopes=new Map<string,Node[]>();
  for(const node of groupIdeas(items)){
    const key=JSON.stringify([node.first.phase,node.first.cycleKey]);
    if(!scopes.has(key))scopes.set(key,[]);
    scopes.get(key)!.push(node);
  }
  return scopes;
  },[items]);
  if(!scopes.size)return null;
  const scope=scopes.has(round)?round:[...scopes.keys()][lab?0:scopes.size-1];
  const nodes=scopes.get(scope)!;
  const entries=items.filter(c=>available(c)&&c.phase===nodes[0].first.phase&&c.cycleKey===nodes[0].first.cycleKey);
  return <section className={styles.map} aria-label="Reasoning map">
    <h3>Reasoning map</h3>
    <p>Only shared statements appear. Branches reflect author labels, disputing sources and question marks. An idea can appear on several branches. Repetition adds no weight.</p>
    <fieldset className={styles.controls} disabled={!ready} aria-label="Reasoning tools">
    <label>Discussion round
      <select value={scope} onChange={e=>setRound(e.target.value)}>
        {[...scopes].map(([key,group],i)=><option key={key} value={key}>{i+1} · {group[0].first.phase}</option>)}
      </select>
    </label>
    <div className={styles.root}>{question}</div>
    <Reader question={question} nodes={nodes} entries={entries} initialMode={initialMode} key={scope} lab={lab}/>
    </fieldset>
  </section>;
});
