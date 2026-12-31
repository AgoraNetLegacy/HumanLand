import {values,valueHash,type Association,type ValueId} from "@/lib/values";
import s from "./values.module.css";

// Links are outside historical records and never change a workshop template.
export function ValueLinks({entry,to="/circles",why=false}:{
  entry?:Association;to?:"/circles"|"/challenges";why?:boolean;
}){
  if(!entry?.ids.length)return null;
  return <div className={s.links}>
    <ValueTags ids={entry.ids} to={to}/>
    {why&&<span className={s.reason}>{entry.why}</span>}
  </div>;
}

export function ValueTags({ids,to}:{ids:ValueId[];to:"/circles"|"/challenges"}){
  if(!ids.length)return null;
  return <div className={s.tags}>
    <span>{to==="/circles"?"Related Circles":"Related challenges"}</span>
    {ids.map(id=><a key={id} href={to+valueHash([id])}>{values[id].name}</a>)}
  </div>;
}
