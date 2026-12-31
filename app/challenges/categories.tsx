"use client";
import {useValues} from "@/app/components/value-browser";
import {QuestionContext,CollectionNote} from "./question-context";
import {healthRecords} from "@/lib/investigations/health";
import {gamblingTopic} from "@/lib/investigations/gambling";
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
import {categories,matchingCategories,promptId,promptTemplate} from "@/lib/investigations/categories";
import s from "./categories.module.css";

const gamblingLabel=promptTemplate(gamblingTopic)!.title;
const withData=new Set([gamblingLabel,...Array.from(healthRecords.keys(),id=>promptTemplate(id)!.title),...coverage,...pilots.filter(p=>p.sources.length).map(p=>p.label)]);

export default function Categories(){
  const {selected,clear}=useValues();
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
  // A native fragment can open a parent <details> before hydration.
  // Mount question anchors after React has taken over the server markup.
  const [mounted,setMounted]=useState(false);
  const [focusRequest,setFocusRequest]=useState<{id:string}>();
  useEffect(()=>{
    setMounted(true);
    function jump(){
      const id=location.hash.slice(1);
      const pilot=pilots.find(p=>id==="guide-"+promptId(p.label));
      if(pilot){openPilot(pilot.label);return}
      if(!promptTemplate(id))return;
      // A linked question may be outside the current search. Restore the
      // directory without discarding the place selected for this tab.
      clear();setQuery("");setOnlyEvidence(false);setActive("");
      setFocusRequest({id});
    }
    jump();
    window.addEventListener("hashchange",jump);
    return ()=>window.removeEventListener("hashchange",jump);
  },[]);
  useEffect(()=>{
    if(!focusRequest)return;
    const item=document.getElementById(focusRequest.id);
    if(!(item instanceof HTMLDetailsElement))return;
    const parent=item.parentElement?.closest("details");
    if(parent)parent.open=true;
    item.open=true;
    item.querySelector("summary")?.focus({preventScroll:true});
    item.scrollIntoView({block:"start"});
  },[focusRequest]);
  const matches=searching?matchingCategories(query):categories;
  const results=matches.map(group=>({
    ...group,issues:group.issues.filter(([label])=>(!onlyEvidence||withData.has(label)) &&
      matchesValues(promptValues.get(promptId(label))?.ids??[],selected))
  })).filter(group=>group.issues.length);
  const featured=pilots.filter(p=>results.some(group=>group.issues.some(([label])=>label===p.label)));
  const showGambling=results.some(g=>g.issues.some(([label])=>label===gamblingLabel));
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
        <input id="find-issue" type="search" placeholder="Try housing, gambling or care" value={query}
          onChange={event=>{setActive("");setQuery(event.target.value)}} maxLength={100}/>
      </div>
    </header>
    {!searching&&!onlyEvidence&&!selected.length&&<nav className={s.quick} aria-label="Health and accountability">
      <strong>Start with</strong>
      <a href="#question-counselling-waits">Mental health</a>
      <a href="#question-treatment-access">Addiction and recovery</a>
      <a href="#question-regulator-independence">Institutional conflicts</a>
    </nav>}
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
    {(featured.length>0||showGambling)&&<section className={ps.strip} aria-label="Guided investigations">
      <h3>Guided investigations</h3>
      <div className={ps.choices}>
        {featured.map(p=><button key={p.label} type="button" aria-expanded={visiblePilot===p.label}
          onClick={()=>active===p.label?setActive(""):openPilot(p.label)}>{p.title}</button>)}
        {showGambling&&<a className={ps.feature} href="/challenges/gambling">Gambling revenue in B.C. →</a>}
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
        <CollectionNote title={group.title}/>
        {group.issues.map(([label,question])=><details id={mounted?promptId(label):undefined} key={label} className={s.issue} open={searching&&count<=5}>
          <summary><span><span>{label}</span>{(withData.has(label))&&<span className={s.mark}>Data</span>}</span></summary>
          <p>{scope?scopedQuestion(question,scope):question}</p>
          <ValueLinks entry={promptValues.get(promptId(label))} why/>
          <QuestionContext id={promptId(label)} scoped={!!scope}/>
          {pilotFor(label)&&<div><button className={ps.jump} type="button" onClick={()=>openPilot(label)}>Open guided investigation ↑</button></div>}
          <a href={"/challenges/connections?topic="+promptId(label)}>Explore connections →</a>
          <br/><a href={"/challenges/dependencies?topic="+promptId(label)}>Examine the system →</a>
          <Evidence label={label} place={scope??noPlace}/>
          <a href={"/challenges/review?topic="+promptId(label)+"#compose"}>Contribute evidence →</a><br/>
          <a href={"/account-workshops?topic="+promptId(label)+(scope&&!storageError?"#use-place":"")}>Prepare a workshop →</a>
        </details>)}
      </details>)}
    </div>
  </section>;
}
