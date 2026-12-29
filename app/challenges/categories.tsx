"use client";
import {useValues} from "@/app/components/value-browser";
import {ValueLinks} from "@/app/components/value-links";
import {promptValues} from "@/lib/prompt-values";
import {matchesValues} from "@/lib/values";
import {PilotPanel} from "./pilots";
import {pilots,pilotFor} from "@/lib/investigations/pilots";
import ps from "./pilots.module.css";
import {Evidence} from "./evidence";
import {coverage} from "@/lib/investigations/evidence";
import {PlacePicker} from "./place-picker";
import {noPlace,readPlace,savePlace,validatedPlace,scopedQuestion,type Place} from "@/lib/investigations/place";
import {useEffect,useState} from "react";
import {categories,matchingCategories,promptId} from "@/lib/investigations/categories";
import s from "./categories.module.css";

const withData=new Set([...coverage,...pilots.filter(p=>p.sources.length).map(p=>p.label)]);

export default function Categories(){
  const {selected}=useValues();
  const [query,setQuery]=useState("");
  const [place,setPlace]=useState(noPlace);
  const [storageError,setStorageError]=useState(false);
  useEffect(()=>{setPlace(readPlace()??noPlace)},[]);
  function change(next:Place){
    setPlace(next);
    setStorageError(!savePlace(next));
  }
  const scope=validatedPlace(place);
  const searching=!!query.trim();
  const [onlyEvidence,setOnlyEvidence]=useState(false);
  const [active,setActive]=useState("");
  function openPilot(label:string){
    setActive(label);
    requestAnimationFrame(()=>document.getElementById("pilot-panel")?.focus());
  }
  useEffect(()=>{
    const pilot=pilots.find(p=>location.hash==="#guide-"+promptId(p.label));
    if(pilot)openPilot(pilot.label);
  },[]);
  const matches=searching?matchingCategories(query):categories;
  const results=matches.map(group=>({
    ...group,issues:group.issues.filter(([label])=>(!onlyEvidence||withData.has(label)) &&
      matchesValues(promptValues.get(promptId(label))?.ids??[],selected))
  })).filter(group=>group.issues.length);
  const featured=pilots.filter(p=>results.some(group=>group.issues.some(([label])=>label===p.label)));
  const visiblePilot=featured.some(p=>p.label===active)?active:"";
  const dataCount=results.flatMap(g=>g.issues).filter(([label])=>withData.has(label)).length;
  const count=results.reduce((sum,group)=>sum+group.issues.length,0);
  return <section className={s.browser} aria-labelledby="category-title">
    <header>
      <div>
        <small>Canada &amp; United States</small>
        <h2 id="category-title">Browse by category</h2>
        <p>Choose an issue to explore a question or prepare a private demo workshop.</p>
      </div>
      <div className={s.search}>
        <label htmlFor="find-issue">Find a category or issue</label>
        <input id="find-issue" type="search" placeholder="Try housing, crime or AI" value={query}
          onChange={event=>{setActive("");setQuery(event.target.value)}} maxLength={100}/>
      </div>
    </header>
    <PlacePicker place={place} change={change} storageError={storageError}/>
    <div className={s.bar}>
      <label className={s.filter}><input type="checkbox" checked={onlyEvidence}
        onChange={e=>{setActive("");setOnlyEvidence(e.target.checked)}}/> With official statistics ({dataCount})</label>
      <span role="status">{results.length} {results.length===1?"category":"categories"} · {count} {count===1?"issue":"issues"}</span>
      {query&&<button type="button" onClick={()=>{setActive("");setQuery("");document.getElementById("find-issue")?.focus()}}>Clear search</button>}
      <a href="/challenges/dependencies">Who decides? →</a>
      <a href="/challenges/connections">Explore connections →</a>
      <a href="/challenges/review">Evidence review →</a>
      <a href="#practice">Practice investigations ↓</a>
      <a href="#challenges">Case archive ↓</a>
    </div>
    {featured.length>0&&<section className={ps.strip} aria-label="Guided investigations">
      <h3>Start with a local question</h3>
      <div className={ps.choices}>
        {featured.map(p=><button key={p.label} type="button" aria-expanded={visiblePilot===p.label}
          onClick={()=>active===p.label?setActive(""):openPilot(p.label)}>{p.title}</button>)}
      </div>
      <PilotPanel label={visiblePilot} place={scope??noPlace} usePlace={!!scope&&!storageError}/>
    </section>}
    {!count&&<p>No issues found. Try a shorter search or clear the filters.</p>}
    <div className={s.grid}>
      {results.map(group=><details className={s.card} key={group.title+query+onlyEvidence+selected.join()} open={searching||onlyEvidence||selected.length>0}>
        <summary>
          <span><strong>{group.title}</strong>
            <span className={s.preview}>{group.preview}</span>
            <span className={s.count}>{group.issues.length} {group.issues.length===1?"issue":"issues"}</span>
          </span>
        </summary>
        {group.issues.map(([label,question])=><details key={label} className={s.issue} open={searching&&count<=5}>
          <summary><span><span>{label}</span>{(withData.has(label))&&<span className={s.mark}>Data</span>}</span></summary>
          <p>{scope?scopedQuestion(question,scope):question}</p>
          <ValueLinks entry={promptValues.get(promptId(label))} why/>
          {pilotFor(label)&&<div><button className={ps.jump} type="button" onClick={()=>openPilot(label)}>Open guided investigation ↑</button></div>}
          <a href={"/challenges/connections?topic="+promptId(label)}>Explore connections →</a>
          <br/><a href={"/challenges/dependencies?topic="+promptId(label)}>Who decides? →</a>
          <Evidence label={label} place={scope??noPlace}/>
          <a href={"/challenges/review?topic="+promptId(label)+"#compose"}>Contribute evidence →</a><br/>
          <a href={"/account-workshops?topic="+promptId(label)+(scope&&!storageError?"#use-place":"")}>Prepare a workshop →</a>
        </details>)}
      </details>)}
    </div>
  </section>;
}
