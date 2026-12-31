"use client";
import {gamblingTopic} from "@/lib/investigations/gambling";
import {ValueLinks} from "@/app/components/value-links";
import {promptValues} from "@/lib/prompt-values";
import {useEffect,useState} from "react";
import {categories,promptId} from "@/lib/investigations/categories";
import {compareOptions,dependencyQuestions,type Option} from "@/lib/investigations/dependencies";
import type {issues} from "@/lib/investigations/review-targets";
import {readPlace,scopedQuestion,noPlace} from "@/lib/investigations/place";
import s from "./analysis.module.css";

const example:Option[]=[
  {name:"Online application",control:"A",usable:true},
  {name:"In-person application",control:"A",usable:true},
  {name:"Community alternative",control:"B",usable:true}
];
const groups=["A","B","C","D","E","F"];
function Exercise(){
  const [rows,setRows]=useState(example);
  const [lost,setLost]=useState("A");
  const result=compareOptions(rows,lost);
  function update(index:number,patch:Partial<Option>){
    setRows(rows.map((row,i)=>index===i?{...row,...patch}:row));
  }
  return <section className={s.exercise} aria-labelledby="experiment">
    <small>Fictional exercise · Edit the assumptions</small>
    <h2 id="experiment">How many choices would remain?</h2>
    <p>List ways to meet the same need. Give two options the same letter if the same decision maker can block both. Mark an option usable only if people can afford it and reach it in time.</p>
    {rows.map((row,i)=><div className={s.row} key={i}>
      <label>Option {i+1}<input type="text" autoComplete="off" maxLength={65} value={row.name} onChange={e=>update(i,{name:e.target.value})}/></label>
      <label>Decision maker<select aria-label={"Decision maker for option "+(i+1)} value={row.control} onChange={e=>update(i,{control:e.target.value})}>
        <option value="">Unknown</option>{groups.map(g=><option key={g}>{g}</option>)}
      </select></label>
      <label className={s.check}><input type="checkbox" aria-label={"Option "+(i+1)+" usable"} checked={row.usable} onChange={e=>update(i,{usable:e.target.checked})}/> Usable</label>
      <button aria-label={"Remove option "+(i+1)} onClick={()=>setRows(rows.filter((_,j)=>i!==j))}>Remove</button>
    </div>)}
    <div className={s.line}>
      <button disabled={rows.length>=6} onClick={()=>setRows([...rows,{name:"",control:"",usable:true}])}>Add option</button>
      <button onClick={()=>{setRows(example);setLost("A")}}>Reset example</button>
    </div>
    <div className={s.result}>
      <label>What if this decision maker becomes unavailable?
        <select value={lost} onChange={e=>setLost(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>
      </label>
      <div role="status">
        <h3>{result.affected} affected · {result.remaining} with a different decision maker</h3>
        <p>{result.usable} usable options · {result.groups} identified decision makers · {result.unknown} with unknown control</p>
      </div>
      <p>Blank and unusable options are excluded. Unknowns stay separate. Different decision makers may still rely on the same funding, network or supplier.</p>
    </div>
    <p>Try changing B to A, then imagine adding an independent alternative. These entries stay on this page and disappear when you leave. They never enter workshops or reviews.</p>
  </section>;
}

export default function Analysis({issue}:{issue:typeof issues[number]}){
  const [place,setPlace]=useState(noPlace);
  useEffect(()=>setPlace(readPlace()??noPlace),[]);
  const items=dependencyQuestions(issue.label);
  const [index,setIndex]=useState(0);
  const selected=items[index];
  return <main className={"content product-content "+s.main}>
    <a href={"/challenges#"+issue.topic}>← Back to the question</a>
    <h1>Who decides?</h1>
    <ValueLinks entry={promptValues.get(issue.topic)} why/>
    <p>Trace who has authority, who bears the cost and what might change if prevention succeeds.</p>
    <form action="/challenges/dependencies" className={s.line}>
      <label>Choose an issue<select name="topic" defaultValue={issue.topic}>
        {categories.map(group=><optgroup key={group.title} label={group.title}>
          {group.issues.map(([label])=><option key={label} value={promptId(label)}>{label}</option>)}
        </optgroup>)}
      </select></label>
      <button className={s.primary}>Explore</button>
    </form>
    <div className={s.intro}>
      <small>{issue.category}</small>
      <h2>{issue.label}</h2>
      <p>{scopedQuestion(issue.question,place)}</p>
      <a href={"/challenges/connections?topic="+issue.topic}>Explore connected issues →</a>
    </div>
    <h2>Examine the system</h2>
    <p>Pick a question. Compare the official mandate with actual decisions, including evidence that may undermine your explanation.</p>
    {issue.topic===gamblingTopic&&<a href="/challenges/gambling">Try a lower gambling distribution in B.C. →</a>}
    <div className={s.split}>
      <div className={s.choices} role="group" aria-label="Questions to investigate">
        {items.map((item,i)=><button key={item.key} aria-pressed={index===i} aria-controls="current-question"
          onClick={()=>{
            setIndex(i);
            if(window.matchMedia("(max-width:760px)").matches)
              document.getElementById("current-question")?.scrollIntoView({block:"nearest"});
          }}>{item.title}</button>)}
      </div>
      <section className={s.question} id="current-question">
        <div aria-live="polite">
          <small>Open question · {index+1} of {items.length}</small>
          <h2>{scopedQuestion(selected.question,place)}</h2>
          <p>{selected.check}</p>
        </div>
        <div className={s.line}>
          <a className={s.primary} href={"/account-workshops?topic="+selected.id+(place.country?"#use-place":"")}>Prepare a workshop</a>
          <a href={"/challenges/review?topic="+issue.topic+"&dependency="+selected.id+"#compose"}>Contribute evidence →</a>
        </div>
      </section>
    </div>
    <Exercise/>
  </main>;
}
