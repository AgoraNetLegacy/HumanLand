"use client";
import {useState} from "react";
import {searchIssues,type indexIssue} from "@/lib/issues/search";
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

export default function Directory({items,full=false}:{items:ReturnType<typeof indexIssue>[];full?:boolean}){
  const [query,setQuery]=useState("");
  const results=searchIssues(items,query);
  const Heading=full?"h1":"h2";
  return <section className={s.directory} aria-labelledby="library-heading" id="challenges">
    <div className={s.head}>
      <div>
        <Heading id="library-heading">World challenges</Heading>
        <p>Explore a fictional case, question its evidence and decide what to try next.</p>
      </div>
      <label className={s.search}>
        <span className="sr-only">Search world challenges</span>
        <input type="search" autoComplete="off" placeholder="Search issues or evidence" value={query}
          onChange={e=>setQuery(e.target.value)} maxLength={100}/>
      </label>
    </div>
    <div role="status">{query&&<p>{results.length?results.length+" matching "+(results.length===1?"issue":"issues"):"No matching issues."} <button
      onClick={()=>setQuery("")}>Clear issue search</button></p>}</div>
    <div className={s.cards}>
      {results.map(item=><a key={item.id} className={s.tile} data-topic={item.topic} href={"/challenges/"+item.id}>
        <div className={s.tileTop}><span>{item.topic}</span><TopicArt topic={item.topic}/></div>
        <strong>{item.title}</strong>
        <p>{item.question}</p>
        <div className={s.foot}>Edition {item.version} · {item.kind}<span aria-hidden="true">→</span></div>
      </a>)}
    </div>
    {!full&&<a className={s.browse} href="/challenges">Browse the issue library →</a>}
  </section>;
}
