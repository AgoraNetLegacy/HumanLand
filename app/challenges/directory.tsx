"use client";
import {useValues} from "@/app/components/value-browser";
import {ValueLinks} from "@/app/components/value-links";
import {matchesValues,circleValues,caseValues,inquiryValues} from "@/lib/values";
import {simulationFor,simulationPath} from "@/lib/simulations/catalogue";
import {inquiryPath} from "@/lib/issues/claim-review";
import {useEffect,useState} from "react";
import {areas,defaults,discover,initialPreferences,regions,suggestCircles,type Filters,type Preferences} from "@/lib/explore";
import {topics,examples} from "@/lib/circle-topics.mjs";
import type {MemberHome} from "@/lib/member-profile";
import {Cards} from "../circles/cards";
import d from "./discovery.module.css";
import type {GuestExample} from "../components/welcome";
import type {indexIssue} from "@/lib/issues/search";
import s from "./library.module.css";

function TopicArt({topic}:{topic:string}){
  return <svg viewBox="0 0 96 96" width="68" height="68" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="48" cy="48" r="42" fill="white" stroke="none" opacity=".52"/>
    {topic==="Water"?<>
      <path d="M48 16C42 27 29 37 29 48a19 19 0 0 0 38 0C67 37 54 27 48 16Z" fill="currentColor" fillOpacity=".13"/>
      <path d="M37 47c0 6 3 10 8 11M26 64c-12 1-13 5-2 8 15 5 34 5 49 0 9-3 9-6-3-8"/>
    </>:topic==="Housing"?<>
      <path d="M21 45 48 22l27 23M28 39v33h40V39M49 72V51h12v21M35 48h8v9h-8Z"/>
      <path d="M18 72h60M59 31V21h7v16M28 40l20-17 20 17v4L48 28 28 45Z" fill="currentColor" fillOpacity=".14"/>
    </>:<>
      <path d="M20 38 48 21l28 17v4H20Z" fill="currentColor" fillOpacity=".13"/>
      <circle cx="48" cy="33" r="3"/>
      <path d="M19 74h58M23 68h50M27 63h42M29 47v16m5-16v16m11-16v16m6-16v16m11-16v16m5-16v16"/>
    </>}
  </svg>;
}

type Member={handle:string;preferences:Preferences;interests:string[];muted:string[];circles:MemberHome["circles"];activity:{id:string;posted:string}[]};
type Item=ReturnType<typeof indexIssue>;
const views=[
  {name:"Overview",field:"question",link:"",action:"Read case"},
  {name:"Needs your perspective",field:"next",link:"#next",action:"Take part"},
  {name:"Challenge an assumption",field:"assumption",link:"#assumptions",action:"Inspect the claim"},
  {name:"Help build a solution",field:"proposal",link:"#experiment",action:"Examine the trial"},
  {name:"What we’ve learned",field:"reason",link:"#comparison",action:"Compare editions"}
] as const;

function settings({topics,region,newest}:Filters){return {topics,region,newest}}

export default function Directory({items,full=false,member,example}:{items:Item[];example?:GuestExample;full?:boolean;member?:Member}){
  const {selected,clear}=useValues();
  const [query,setQuery]=useState("");
  const [saved,setSaved]=useState(member?.preferences??initialPreferences);
  const [filters,setFilters]=useState<Filters>(settings(saved));
  const [view,setView]=useState<typeof views[number]>(views[0]);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const results=discover(items,query,filters).filter(item=>matchesValues(caseValues[item.id]?.ids??[],selected));
  const showExample=example && matchesValues(inquiryValues.housing.ids,selected) && !filters.region && (!filters.topics.length||filters.topics.includes(example.topic))
    && query.trim().toLowerCase().split(/\s+/).every(term=>
      [example.topic,example.question,example.prompt].join(" ").toLowerCase().includes(term));
  const circles=suggestCircles([...(member?.circles??[]),...examples].filter(c=>matchesValues(circleValues(c),selected)),filters.topics,member?.interests??[],member?.muted??[],member?.activity);
  const pin=items.find(i=>i.id===saved.pinnedIssue);
  const changed=filters.region!==saved.region||filters.newest!==saved.newest||
    filters.topics.length!==saved.topics.length||filters.topics.some(t=>!saved.topics.includes(t));
  const Heading="h2";

  useEffect(()=>{
    const restore=(e:PageTransitionEvent)=>{if(e.persisted&&member)window.location.reload()};
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore);
  },[member]);

  function update(next:Partial<Filters>){
    setFilters(f=>({...f,...next}));
    setNotice("");
  }
  async function persist(action:"filters"|"clear"|"pin"|"unpin",item?:Item){
    if(!member||busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/demo/explore",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({handle:member.handle,revision:saved.revision,action,
          filters:action==="filters"?filters:undefined,issueId:item?.id,version:item?.version})});
      const responseBody=await response.json();
      if(!response.ok){setError(responseBody.error??"Could not confirm your settings.");return}
      const confirmed:Preferences=responseBody.preferences;
      setSaved(confirmed);
      if(action==="clear"||action==="filters")setFilters(settings(confirmed));
      setNotice({filters:"Explore preferences saved privately.",clear:"Saved filters cleared.",pin:"Edition bookmarked.",unpin:"Bookmark removed."}[action]);
    }catch{setError("No confirmation received. Reload before retrying.")}
    finally{setBusy(false)}
  }
  function reset(){
    clear();setQuery("");setView(views[0]);update(defaults);
  }
  return <>
    <section className={s.directory} aria-labelledby="library-heading" id="challenges">
      {member&&pin&&saved.pinnedVersion&&<div className={d.resume}>
        <span>Private bookmark</span>
        <a href={"/challenges/"+pin.id+"?edition="+saved.pinnedVersion}>Resume {pin.topic} · Edition {saved.pinnedVersion} →</a>
        {pin.version>saved.pinnedVersion&&<a href={"/challenges/"+pin.id+"?edition="+pin.version+"&compare="+saved.pinnedVersion+"#comparison"}>Compare the newer edition →</a>}
        <button disabled={busy} onClick={()=>persist("unpin")}>Remove bookmark</button>
      </div>}
      <div className={s.head}>
        <div>
          <Heading id="library-heading">{full?"Practice archive":"World challenges"}</Heading>
          <p>Fictional cases. See what changed, then choose a question to work on.</p>
          {matchesValues(caseValues["HL-WATER-0001"].ids,selected)&&<a className={s.inquiry} href={inquiryPath}>Examine a claim · Can 81 homes reach a tap? →</a>}
        </div>
        <label className={s.search}>
          <span className="sr-only">Search world challenges</span>
          <input type="search" autoComplete="off" placeholder="Search issues or evidence" value={query}
            onChange={e=>setQuery(e.target.value)} maxLength={100}/>
        </label>
        {full&&<a href="#downloads">Offline copies ↓</a>}
      </div>
      {!full&&<fieldset className={d.filters} disabled={busy}>
        <legend>What matters to you?</legend>
        <div className={d.chips}>
          {topics.map(t=><button key={t} type="button" aria-label={t} aria-pressed={filters.topics.includes(t)}
            onClick={()=>update({topics:filters.topics.includes(t)?filters.topics.filter(i=>i!==t):[...filters.topics,t]})}>{t}</button>)}
        </div>
        <div className={d.controls}>
          <label>Near you
            <select aria-label="Fictional region" value={filters.region??""} onChange={e=>update({region:e.target.value||null})}>
              <option value="">All regions</option>
              {areas.map(a=><option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label>Order
            <select aria-label="Order" value={filters.newest?"newest":"original"} onChange={e=>update({newest:e.target.value==="newest"})}>
              <option value="original">Library order</option><option value="newest">Newest first</option>
            </select>
          </label>
          <button type="button" onClick={reset}>Reset view</button>
          {member&&<button className={d.save} disabled={!changed} onClick={()=>persist("filters")}>Save preferences</button>}
          {member&&(saved.topics.length>0||saved.region||saved.newest)&&<button onClick={()=>persist("clear")}>Clear saved filters</button>}
        </div>
        <p>Regions are fictional and apply to cases only. No location is detected. {member?
          "Save topics, region and order here without changing your profile or follows.":"Your choices last only on this page."}</p>
      </fieldset>}
      {example&&showExample&&<aside className={s.example} aria-label="Separate practice exercise">
        <div><small>Fictional practice · Separate from the case archive</small>
          <a href={example.href}>{example.question} →</a></div>
        <a href={example.source}>Sample source</a>
      </aside>}
      <div role="status" aria-live="polite">
        {notice&&<p>{notice}</p>}
        {(selected.length>0||query||filters.topics.length>0||filters.region)&&<p>{results.length?results.length+" matching "+(results.length===1?"issue":"issues"):(showExample?"No matching archived cases. Try the separate exercise above.":"No matching issues.")}
          {query&&<button onClick={()=>setQuery("")}>Clear issue search</button>}</p>}
      </div>
      {error&&<p role="alert">{error}</p>}
      {!full&&results.length>0&&<div className={d.modes} role="group" aria-label="Explore a case by activity">
        {views.map(v=><button aria-pressed={v===view} key={v.field} onClick={()=>setView(v)}>{v.name}</button>)}
      </div>}
      {!results.length&&!full&&<div className={d.empty}>
        <strong>{circles.length?"Try a related circle below.":"Try another topic or region."}</strong>
        <button onClick={reset}>Show all cases</button>
      </div>}
      <div className={s.cards}>
        {results.map(item=>{
          const exercise=simulationFor(item.id,item.version);
          const pinned=saved.pinnedIssue===item.id&&saved.pinnedVersion===item.version;
          return <article key={item.id} className={s.tile} data-topic={item.topic}>
            <a className={d.caseLink} aria-label={item.title+" · "+view.action} href={"/challenges/"+item.id+view.link}>
              <div className={s.tileTop}><span>{item.topic} · {regions[item.id]}</span><TopicArt topic={item.topic}/></div>
              <strong>{item.title}</strong>
              <p>{item[view.field]}</p>
              {view.field==="question"&&<div className={s.brief}>
                <div><b>{item.kind==="Correction"?"Corrected result":"Trial progress"}</b>{item.progress}</div>
                <div><b>Where you can help</b>{item.next}</div>
              </div>}
              <div className={d.why}>
                <time dateTime={item.date}>{item.date}</time> · Edition {item.version}
                {(filters.topics.length>0||filters.region||query||filters.newest)&&<div>
                  {filters.topics.length?"Chosen topic · ":""}{filters.region?"Chosen region · ":""}{query?"Search match":filters.newest?"Newest first":"Library order"}
                </div>}
              </div>
              <div className={s.foot}>{view.action}<span aria-hidden="true">→</span></div>
            </a>
            <div className={d.valueInfo}><ValueLinks entry={caseValues[item.id]} why={selected.length>0}/></div>
            {exercise&&<a className={s.simulation} href={simulationPath(exercise)}>Try {exercise.title} →</a>}
            {member&&<button className={d.pin} aria-pressed={pinned} disabled={busy} onClick={()=>persist(pinned?"unpin":"pin",item)}>
              {pinned?"Bookmarked":pin?"Move bookmark to":"Bookmark"} {item.topic} · Edition {item.version}
            </button>}
          </article>;
        })}
      </div>
      {full&&<aside id="downloads" tabIndex={-1} className={s.archive} aria-label="Library downloads">
        <div><strong>Keep a copy of the library</strong>
          <p>Read every published edition offline. Keep the JSON snapshot to check changes or restore the library.</p>
        </div>
        <a className="primary" download href="/challenges/offline">Save offline reader (HTML)</a>
        <a download href="/challenges/archive">Download snapshot (JSON)</a>
        <a href="/verify#library">Check saved files →</a>
      </aside>}
      {!full&&<a className={s.browse} href="/challenges">Browse the issue library →</a>}
    </section>
    {!full&&<section className={d.circles} aria-labelledby="open-circles">
      <div className={s.head}>
        <h2 id="open-circles">{member?"Your circles and suggestions":"Find your circle"}</h2>
        <a className="directory-link" href="/circles">See all circles →</a>
      </div>
      {member&&<div className={d.links}>
        <a href="/circles?view=Saved">Private saves · {member.circles.filter(c=>c.saved).length}</a>
        <a href="/circles?view=Joined">Joined · {member.circles.filter(c=>c.joined).length}</a>
      </div>}
      {circles.length?<Cards items={circles}/>:<p>No available circles match these filters.</p>}
    </section>}
  </>;
}
