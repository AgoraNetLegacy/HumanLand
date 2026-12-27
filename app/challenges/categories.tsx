"use client";
import {PlacePicker} from "./place-picker";
import {noPlace,readPlace,savePlace,validatedPlace,scopedQuestion,type Place} from "@/lib/investigations/place";
import {useEffect,useState} from "react";
import {categories,matchingCategories,promptId} from "@/lib/investigations/categories";
import s from "./categories.module.css";

export default function Categories(){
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
  const results=searching?matchingCategories(query):categories;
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
          onChange={event=>setQuery(event.target.value)} maxLength={100}/>
      </div>
    </header>
    <PlacePicker place={place} change={change} storageError={storageError}/>
    <div className={s.bar}>
      <span role="status">{results.length} {results.length===1?"category":"categories"} · {count} {count===1?"issue":"issues"}</span>
      {query&&<button type="button" onClick={()=>{setQuery("");document.getElementById("find-issue")?.focus()}}>Clear search</button>}
      <a href="#practice">Practice investigations ↓</a>
      <a href="#challenges">Case archive ↓</a>
    </div>
    {!count&&<p>No issues found. Try a shorter search or clear it to see every category.</p>}
    <div className={s.grid}>
      {results.map(group=><details className={s.card} key={group.title+query} open={searching}>
        <summary>
          <span><strong>{group.title}</strong>
            <span className={s.preview}>{group.preview}</span>
            <span className={s.count}>{group.issues.length} {group.issues.length===1?"issue":"issues"}</span>
          </span>
        </summary>
        {group.issues.map(([label,question])=><details key={label} className={s.issue} open={searching&&count<=5}>
          <summary>{label}</summary>
          <p>{scope?scopedQuestion(question,scope):question}</p>
          <a href={"/account-workshops?topic="+promptId(label)+(scope&&!storageError?"#use-place":"")}>Prepare a workshop →</a>
        </details>)}
      </details>)}
    </div>
  </section>;
}
