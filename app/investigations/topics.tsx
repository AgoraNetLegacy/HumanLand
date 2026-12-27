import {inquiries} from "@/lib/investigations/topics";
import s from "./shared.module.css";

export function Topics({full=false}:{full?:boolean}) {
  const featured=["work","information","food"];
  const items=full?inquiries:featured.map(id=>inquiries.find(item=>item.id===id)!);
  return <section className={s.index} id="topics" aria-labelledby="topic-list">
    <div className={s.line}>
      <div><small>Canada &amp; United States · Fictional practice</small>
        <h2 id="topic-list">{full?"Explore by topic":"Which question matters to you?"}</h2></div>
      {!full&&<a href="/challenges#topics">All {inquiries.length} topics →</a>}
    </div>
    <div className={s.grid}>{items.map(item=><a key={item.id} href={"/investigations/"+item.id}>
      <span>{item.topic} <b aria-hidden="true">↗</b></span>
      <strong>{item.question}</strong>
      <em>Connected to {inquiries.find(other=>other.id===item.related)!.topic.toLowerCase()}</em>
    </a>)}</div>
    {full&&<p>These are starting questions written for practice. No local data or community decisions are implied. <a href="#challenges">Browse the separate case archive ↓</a></p>}
  </section>;
}
