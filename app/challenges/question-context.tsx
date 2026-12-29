import {healthRecords} from "@/lib/investigations/health";
import {gamblingTopic} from "@/lib/investigations/gambling";
import s from "./categories.module.css";

export function QuestionContext({id,scoped}:{id:string;scoped:boolean}){
  const record=healthRecords.get(id);
  const snapshot=record&&<>
    <strong>{record.area} · {record.period}</strong>
    <p>{record.observation}</p>
    <p>{record.limit}</p>
    {scoped&&<p>The place filter changes the question. This comparison still covers the area shown above.</p>}
    <small>Historical record · Checked 29 December 2026</small>
    <a href={record.url} target="_blank" rel="noopener noreferrer">{record.publisher} · Source ↗</a>
  </>;
  if(id==="question-addiction-and-mental-health")return <div className={s.context}>
    <strong>Follow the question beyond crisis response</strong>
    <a href="#question-care-after-crisis">Mental health and follow-up →</a>
    <a href="#question-treatment-access">Addiction treatment access →</a>
  </div>;
  if(id===gamblingTopic)return <div className={s.context}>
    <strong>British Columbia · 2024/25</strong>
    <p>Follow the money from the lottery corporation to the province. Try a lower distribution and compare funding choices.</p>
    <a href="/challenges/gambling">Investigate gambling revenue →</a>
  </div>;
  if(id==="question-gambling-prevention"||id==="question-gambling-distress")
    return <div className={s.context}><a href="/challenges/gambling#health">Examine gambling harms and public income →</a></div>;
  if(id==="question-counselling-waits")return <div className={s.context}>
    {snapshot}
    <strong>Which wait counts?</strong>
    <p>CIHI measures the time from referral to a first scheduled session. Ask separately who attended, who is still waiting and whose referral was declined.</p>
    <a href="https://www.cihi.ca/en/indicators/wait-times-for-scheduled-ongoing-mental-health-counselling-in-the-community" target="_blank" rel="noopener noreferrer">CIHI measurement guide ↗</a>
  </div>;
  if(id==="question-treatment-access")return <div className={s.context}>
    {snapshot}
    <strong>Current openings unknown</strong>
    <p>Count licensed places, staffed places, openings for eligible applicants and actual starts separately. Check the provider, location, fees, eligibility and date. Flag expired or undated counts as unverified.</p>
  </div>;
  return null;
}

export function CollectionNote({title}:{title:string}){
  if(title==="Institutional Conflicts of Interest")return <p className={s.context}>
    Test the possibility of a conflict. Compare the mandate, financial interest, disclosures and actual decisions before drawing a conclusion.
  </p>;
  if(title!=="Mental Health & Wellbeing"&&title!=="Addiction, Recovery & Society")return null;
  return <div className={s.context}>
    <strong>Study services and conditions</strong>
    <p>Use public totals for the same place, population and period. Include missing data. Keep personal health details out of submissions. These questions offer no medical advice or treatment matching.</p>
    <a href="#question-addiction-and-mental-health">Revisit the crisis response question →</a>
  </div>;
}
