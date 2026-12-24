import type {ProjectEditor} from "@/lib/institution-projects";
import {meetsTarget,planFields} from "@/lib/project-fields";
import s from "./projects.module.css";

type Edition=NonNullable<ProjectEditor["last"]>;
export function EditionDetails({item}:{item:Edition}){
  const {target,observed,direction}=item;
  return <>
    {item.changeNote&&<p className={s.note}><strong>What changed</strong> · {item.changeNote}</p>}
    <div className={s.readout}>
      <div><small>Expected</small><strong>{direction==="MIN"?"At least":"At most"} {target}</strong></div>
      <div><small>Observed</small><strong>{observed??"Awaiting results"}</strong></div>
      <div><small>Review date</small><strong>{item.reviewOn}</strong></div>
    </div>
    <p><strong>{item.metric}</strong>{observed!==null&&
      <span className={s.badge} data-missed={!meetsTarget(direction,target,observed)}>
        {meetsTarget(direction,target,observed)?"Target met":"Target missed"}
      </span>}</p>
    {item.resultNote&&<p className={s.note}>{item.resultNote}</p>}
    <dl className={s.facts}>
      {Object.entries(planFields).filter(([key])=>key!=="metric").map(([key,label])=>
        <div key={key}><dt>{label}</dt><dd>{item[key as keyof typeof planFields]}</dd></div>)}
    </dl>
  </>;
}
