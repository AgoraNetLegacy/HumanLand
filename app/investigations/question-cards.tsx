import type {ValueId} from "@/lib/values";
import {matchesValues,valueNames,inquiryValues} from "@/lib/values";
import {inquiries} from "@/lib/investigations/topics";
import s from "./shared.module.css";

export function QuestionCards({full=false,selected=[],preview=false}:{
  full?:boolean;selected?:ValueId[];preview?:boolean;
}) {
  const featured=["work","information","food"];
  const items=full||selected.length?inquiries.filter(i=>matchesValues(inquiryValues[i.id]?.ids??[],selected)):featured.map(id=>inquiries.find(item=>item.id===id)!);
  return <section tabIndex={-1} className={s.index} id={full?"practice":"topics"} aria-labelledby="topic-list">
    <div className={s.line}>
      <div><small>Canada &amp; United States · Fictional practice</small>
        <h2 id="topic-list">{full?"Practice investigations":"Which question matters to you?"}</h2></div>
      {!full&&<a href={preview?"#all":"/challenges#topics"}>{preview?"See all questions":"Browse categories"} →</a>}
    </div>
    {selected.length>0&&<p role="status">{items.length} matching practice {items.length===1?"question":"questions"}</p>}
    <div className={s.grid}>{items.map(item=><a key={item.id} href={(preview?"#question/":"/investigations/")+item.id}>
      <span>{item.topic} <b aria-hidden="true">↗</b></span>
      <strong>{item.question}</strong>
      <span>{valueNames(inquiryValues[item.id]?.ids??[])}</span>
      {selected.length>0&&<em>{inquiryValues[item.id]?.why}</em>}
      <em>Connected to {inquiries.find(other=>other.id===item.related)!.topic.toLowerCase()}</em>
    </a>)}</div>
    {full&&!preview&&<p>These are starting questions written for practice. No local data or community decisions are implied. <a href="#challenges">Browse the separate case archive ↓</a></p>}
  </section>;
}
