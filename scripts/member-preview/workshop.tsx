import {WorkWeek} from "./work-week";
import {workforceSteps,trial,type Plan} from "./workforce";
import {useState} from "react";
import {PHASES,PHASE_OBJECTIVES} from "../../lib/discussion-steps";
import {Avatar} from "../../app/profile/avatar";
import {PhasePath} from "../../app/components/phase-path";
import s from "./member.module.css";

export type Session={phase:number;notes:string[];vote?:string;plan?:Plan;finished?:boolean};
export const fresh=():Session=>({phase:0,notes:[]});
export const water="Can everyone reach a public tap in ten minutes?";
const observations=[
  ["The town promised 90 of 100 homes a ten-minute walk to drinking water. Who still has to walk farther?","Include the homes across the railway. A straight line on a map misses the crossing."],
  ["The planning map counts 81 homes. When we walked the routes, a locked gate cut that number to 72.","We checked one weekday. We haven’t tested weekend access or wheelchair routes."],
  ["The shortcut through the park saves a six-minute detour for nine households.","Even with the gate open, another nine homes would still fall short of the target."],
  ["Opening the gate may help walkers, but the path has stairs.","Can we test an accessible route before spending the entire budget on a new tap?"],
  ["Try opening the gate during daylight for a month and record walking times.","I’d also test a temporary refill station west of the railway."],
  ["The gate is cheaper to test. The extra tap could reach people who can’t use the steps.","Record both time and accessibility for each route. The averages may hide the longest trips."],
  ["Ask the parks office to run a four-week trial, then compare the same routes.","Keep the stairs objection in the report until someone checks an accessible route."]
];
const prompts=[
  "Who should be included in the question?",
  "What evidence is still missing?",
  "What could explain the gap?",
  "Whose experience might change the conclusion?",
  "Which small change would you test?",
  "How would you compare the options?",
  "What should the review keep on record?"
];
export function Workshop({topic,session,set,handle,avatar,example,workforce=false}:{topic:string;session:Session;set:(next:Session)=>void;handle:string;avatar:string;example:boolean;workforce?:boolean}){
  const [draft,edit]=useState("");
  const {phase,notes,finished,vote}=session;
  const plan=session.plan??trial;
  function jump(id:string){
    const target=document.getElementById(id);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:"start"});
  }
  const step=workforce?workforceSteps[phase]:undefined;
  const options=workforce?["Trial a shorter week at full pay","Keep hours and improve service","Wait for more evidence"]:example?["Open the park gate","Test a temporary tap","Gather more evidence"]:["Test a proposal","Gather more evidence","Keep the question open"];
  const posts=step?step.posts:example?observations[phase]:["Let’s write down what would change our minds before we settle on an answer.","I’d like to hear from someone directly affected by this decision."];
  return <>
    <a href="#/account-workshops">← My workshops</a>
    <h1>{workforce?"Shared Prosperity":topic}</h1>
    {workforce&&<WorkWeek plan={plan} change={next=>set({...session,plan:next})} discuss={()=>jump("discussion")}/>}
    <div className={s.columns}>
      <div className={s.stack}>
        <section className={s.card} tabIndex={-1} id="discussion" style={{scrollMarginTop:130}}>
          {workforce&&<div className={s.row}>
            <strong>Your trial · {plan.jobs} jobs · {plan.hours} h · {plan.gain}% productivity change</strong>
            <button className={s.secondary} onClick={()=>jump("simulator")}>↑ Simulator &amp; evidence</button>
          </div>}
          <small>Fictional workshop · Phase {phase+1} of 7</small>
          <h2>{PHASES[phase]}</h2><p>{PHASE_OBJECTIVES[PHASES[phase]]}</p>
          {posts.map((post,i)=><div key={i} className={s.post}>
            <Avatar name={i?"Summit":"Sunrise"} handle={i?"Jules":"Mira"} size={38}/>
            <div><strong>{i?"Jules":"Mira"}</strong><p>{post}</p></div></div>)}
          {notes[phase]&&<div className={s.post}><Avatar handle={handle} name={avatar} size={38}/><div><strong>{handle} · Your turn</strong><p>{notes[phase]}</p></div></div>}
          {finished?<p role="status">Workshop complete. The result is visible only in your demo. <a href="#/progress">Review your progress →</a></p>:
            !notes[phase]&&<div className={s.composer}>
              <label>{step?.prompt??prompts[phase]}<textarea autoComplete="off" maxLength={500} rows={3} value={draft} placeholder="Try a fictional contribution. Leave out personal details." onChange={e=>edit(e.target.value)}/></label>
              <button type="button" disabled={!draft.trim()} onClick={()=>{const next=[...notes];next[phase]=draft.trim();set({...session,notes:next});edit("")}}>Add demo contribution</button>
            </div>}
        </section>
        {phase>=5&&<section className={s.card}><small>Practice poll · No real votes</small><h2>Which step would you support?</h2>
          {options.map((o,i)=><button key={o} className={s.choice} aria-pressed={vote===o} disabled={finished}
            onClick={()=>set({...session,vote:o})}>{o}<span>{[3,2,1][i]+Number(vote===o)} votes</span></button>)}
          <p role="status">{vote?"Your demo vote · "+vote:"Choose an option to try voting."}</p>
        </section>}
        {!finished&&<div className={s.row}>
          {phase>0&&<button className={s.secondary} disabled={!!draft.trim()} onClick={()=>{set({...session,phase:phase-1});edit("");if(workforce)jump("discussion")}}>Previous phase</button>}
          <button disabled={!!draft.trim()} onClick={()=>{set(phase===6?{...session,finished:true}:{...session,phase:phase+1});edit("");if(workforce)jump("discussion");else window.scrollTo(0,0)}}>
            {phase===6?"Finish demo workshop":notes[phase]?"Next phase →":"Pass and continue →"}</button>
        </div>}
      </div>
      <aside className={s.stack}>
        <PhasePath current={finished?null:PHASES[phase]} completed={PHASES.slice(0,finished?7:phase)}/>
        {example&&<section className={s.card}><small>Evidence · Alder Bay</small><h3>Why the count changed</h3>
          <p>81 homes on the map, 72 on foot. What did the first survey miss?</p><a href="#/verify">Compare records →</a></section>}
      </aside>
    </div>
  </>;
}
