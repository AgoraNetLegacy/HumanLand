import {responseDecisions} from "@/lib/project-fields";
import s from "./projects.module.css";

type ResponseText={decision:string;reason:string;owner:string;phase:string|null;nextReview:string};
export function ResponseDetails({item}:{item:ResponseText}){
  return <div className={s.note}>
    <h3>{responseDecisions[item.decision]}</h3>
    <p>{item.reason}</p>
    <p><strong>Follow-up owner</strong> · {item.owner}</p>
    <p><strong>Next review</strong> · {item.nextReview}</p>
    <p>{item.phase?"Recommendation · Reopen "+item.phase:"Recommendation · Keep the workshop closed"}</p>
  </div>;
}
