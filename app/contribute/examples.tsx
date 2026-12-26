import {examples} from "@/lib/circle-topics.mjs";
import {type PathId} from "@/lib/contribution-paths";
import {ReasoningMap} from "../components/reasoning-map";
import {Landscape} from "../circles/cards";
import s from "./contribute.module.css";

const practice:Record<PathId,[string,string,string,string][]> = {
  evidence:[
    ["water","Most homes are within a ten-minute walk of a public tap.","A ten-minute walk on a map can mean a half-hour trip if the bridge is closed.","Which routes would you walk yourself, and at what times?"],
    ["housing","Empty apartments are concentrated near the train station.","A dark apartment at night could belong to a shift worker.","What records could distinguish long vacancies from unusual working hours?"]
  ],
  assumption:[
    ["education","Every student who needs tutoring can stay after school.","The last school bus leaves before tutoring starts.","Whose schedule did the school use to choose that hour?"],
    ["governance","Publishing a council decision makes it clear who must deliver it.","Two agencies have funding, but neither owns the deadline.","What information would let a resident identify the responsible office?"]
  ],
  test:[
    ["health","Try evening appointments at one clinic for four weeks.","Evening appointments may simply shift visits from the morning.","How would you measure whether more people received care?"],
    ["energy","Pilot backup power at the library during the next planned outage.","A powered building helps little if the bus service stops.","What would count as success for residents who cannot drive?"]
  ]
};
export function Practice({path}:{path:PathId}){
  return <div className={s.examples}>{practice[path].map(([id,body,objection,question])=>{
    const circle=examples.find(c=>c.id===id)!;
    const items=[body,objection].map((text,i)=>({
      id:id+"-"+i,alias:i?"Fictional objection":"Fictional statement",body:text,phase:"Practice",cycleKey:id,
      kind:i?"RESPONSE":"PRIMARY",replyToId:i?id+"-0":null,sourceUrl:null,sourceRole:null,shared:true,
      claimType:i?"COUNTERARGUMENT":path==="evidence"?"EVIDENCE":path==="test"?"PROPOSAL":"ASSUMPTION",revisions:[]
    }));
    return <article className={s.card} key={id}>
      <div className={s.exercise}>
        <div className={s.art}><Landscape topic={circle.topic}/></div>
        <div><span className={s.kicker}>{circle.topic} · Fictional example</span>
          <h3>{body}</h3><p>{question}</p>
          <a href={"/circles?c="+id}>Visit {circle.name} →</a>
        </div>
      </div>
      <details><summary>Compare the two arguments</summary>
        <ReasoningMap question={question} items={items} lab initialMode="compare"/>
      </details>
    </article>;
  })}</div>;
}
