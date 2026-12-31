import {useState} from "react";
import {categories,matchingCategories,promptId} from "../../lib/investigations/categories";
import {inquiries} from "../../lib/investigations/topics";
import {Compare,TraceReports} from "../../app/investigations/[id]/compare";
import s from "./member.module.css";

export function Directory({query,search}:{query:string;search:(v:string)=>void}){
  const groups=matchingCategories(query);
  return <>
    <h1>World challenges</h1>
    <p>Explore {categories.length} categories, investigate a question or start a workshop in your demo.</p>
    <input type="search" aria-label="Search challenges" placeholder="Search housing, healthcare, energy…" value={query} onChange={e=>search(e.target.value)}/>
    <div className={s.row}><p role="status">{groups.reduce((n,g)=>n+g.issues.length,0)} questions</p>
      {query&&<button className={s.secondary} onClick={()=>search("")}>Clear search</button>}
      <a href="#/investigations">Try a simulation →</a></div>
    <div className={s.grid}>
      {groups.map(g=><details key={g.title+query} open={!!query} className={s.card}>
        <summary>{g.title} ({g.issues.length})</summary>
        <p>{g.preview}</p>
        {g.issues.map(([label,q])=><a className={s.line} key={label} href={"#/challenges/"+promptId(label)}><strong>{label}</strong><p>{q}</p></a>)}
      </details>)}
    </div>
    {!groups.length&&<p>No matches. Try a broader term or clear the search.</p>}
  </>;
}

export function Investigations({id}:{id?:string}){
  const item=inquiries.find(q=>q.id===id);
  if(!item)return <><h1>Practice investigations</h1><p>Try a comparison with fictional figures.</p><div className={s.grid}>
    {inquiries.map(q=><a className={s.card} href={"#/investigations/"+q.id} key={q.id}><small>{q.topic}</small><h3>{q.question}</h3><span>Compare scenarios →</span></a>)}
  </div></>;
  return <>
    <a href="#/investigations">← All investigations</a><h1>{item.question}</h1>
    <div className={s.columns}>
      <section className={s.card}><small>{item.topic} · Fictional investigation</small>
        <h2>What would you measure?</h2><p>{item.measure}. {item.limit}</p><TraceReports item={item}/>
        <h2>Which idea would you test?</h2><p>{item.proposal} {item.alternative}</p>
        <p>{item.tradeoff}</p><a href={"#/investigations/"+item.related}>{item.hypothesis} →</a>
      </section>
      <Compare item={item}/>
    </div>
  </>;
}

export function Verify(){
  const [edition,choose]=useState("5");
  const [result,check]=useState(false);
  return <><h1>Verify a record</h1>
    <section className={s.card}>
      <small>Practice comparison · No uploads</small><h2>Alder Bay water access</h2>
      <p>The town wants 90 of 100 homes within ten minutes of a tap. Compare your copy with the latest fictional survey.</p>
      <label>Saved record<select value={edition} onChange={e=>{choose(e.target.value);check(false)}}>
        <option value="5">Edition 5 · Planning map · 81 homes</option>
        <option value="6">Edition 6 · Walking survey · 72 homes</option>
      </select></label>
      <button onClick={()=>check(true)}>Compare records</button>
      {result&&<div role="status" className={s.notice}><h3>{edition==="5"?"A correction is available":"Your copy matches edition 6"}</h3>
        <p>A locked gate added a detour for nine homes. The revised shortfall is 18 homes. The survey covers one weekday and leaves wheelchair access unresolved.</p>
        <a href="#/account-workshops/water">Discuss the finding →</a>
      </div>}
    </section></>;
}

export function Bus(){
  const [minutes,change]=useState(15);
  const [route,pick]=useState("market");
  const stop=route==="market"?6:12;
  const gap=25-stop-minutes;
  return <><a href="#/projects">← Projects</a><h1>The Last Bus</h1>
    <section className={s.card}><small>Transit pilot · Fictional schedule</small>
      <h2>Can the night shift get home?</h2><p>Workers finish at 11 pm. The last bus leaves at 11:25 pm. Choose a stop and change the time needed for handover.</p>
      <label>Bus stop<select value={route} onChange={e=>pick(e.target.value)}><option value="market">Market · 6 minute walk</option><option value="library">Library · 12 minute walk</option></select></label>
      <label>Handover · {minutes} minutes<input type="range" min="5" max="35" value={minutes} onChange={e=>change(e.target.valueAsNumber)}/></label>
      <div role="status" className={s.notice}><h3>{gap>0?gap+" minutes to spare":gap===0?"No time to spare":"Missed the bus by "+Math.abs(gap)+" minutes"}</h3>
        <p>25 minutes − {minutes} minutes for handover − {stop} minutes to walk. What happens if the shift runs late?</p></div>
      <button className={s.secondary} onClick={()=>{change(15);pick("market")}}>Reset comparison</button>
    </section></>;
}

export function Help(){
  return <><h1>Help centre</h1><div className={s.stack}>
    {[
      ["Where do I start?","Try River’s water workshop, compare the two survey editions, then add a fictional contribution.","/account-workshops/water","Continue workshop"],
      ["How do I find a topic?","Search World challenges. Open a question and save it to your reading list or create a practice workshop.","/challenges","Browse challenges"],
      ["Who can see my actions?","Only this tab changes. No posts, votes or profile edits leave the demo. Reset or reload to restore the example account.","/passkeys","Review membership"],
      ["How can I follow a discussion?","Join a sample circle and look for its updates on your Explore page.","/circles","Choose a circle"]
    ].map(([q,a,href,label])=><details key={q} className={s.card}><summary>{q}</summary><p>{a}</p><a href={"#"+href}>{label} →</a></details>)}
  </div></>;
}
