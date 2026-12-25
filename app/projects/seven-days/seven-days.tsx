"use client";
import {registerModel,registerProposal,type Policy,type Delay} from "../../../lib/simulations/seven-days";
import type {WorkshopOptions} from "../../../lib/simulations/trial";
import {Simulation} from "../simulations/view";

function TownHall(){
  return <svg viewBox="0 0 400 205" fill="none" aria-hidden="true">
    <circle cx="274" cy="83" r="68" fill="#ecb780"/>
    <path d="M0 133 62 86l30 20 79-53 94 76 66-36 69 33v50H0Z" fill="#655876"/>
    <path d="M0 153 70 121l56 17 48-18 58 18 88-24 80 18v42H0Z" fill="#413e62"/>
    {[50,86,301,342].map((x,i)=><g key={x} transform={"translate("+x+" "+(141+i%2*13)+")"}>
      <rect x="-2" width="4" height="35" fill="#201f3e"/>
      <ellipse cy="-11" rx="19" ry="29" fill={i%2?"#86bfa4":"#57928a"}/>
      <path d="M0 11v-32m0 23 10-12M0-3l-8-9" stroke="#244654" strokeWidth="2"/>
    </g>)}
    <path d="M20 176h360" stroke="#d6caac" strokeWidth="3"/>
    <path d="M122 165V87h150v78Z" fill="#222942"/>
    <path d="M170 67V38q27-48 54 0v29Z" fill="#e2b97e"/>
    <path d="M167 39q30-55 60 0Z" fill="#90cebc"/>
    <path d="M197 37V9" stroke="#90cebc" strokeWidth="3"/>
    <circle cx="197" cy="52" r="10" fill="#fff1cc"/>
    <path d="M197 46v6l5 3" stroke="#323454" strokeWidth="2"/>
    <path d="m99 91 98-37 98 37Z" fill="#f6deb4"/>
    <path d="m125 86 72-26 72 26Z" fill="#cd895d"/>
    <rect x="109" y="92" width="176" height="7" fill="#e0b685"/>
    {[119,149,179,209,239,269].map(x=><g key={x}>
      <rect x={x} y="100" width="8" height="57" fill="#ffebc7"/>
      <path d={"M"+(x-3)+" 103h14m-14 54h14"} stroke="#d2ae83" strokeWidth="5"/>
    </g>)}
    <path d="M108 163h178m-185 7h192" stroke="#f3ce9c" strokeWidth="6"/>
    <path d="M90 180h214m-220 7h226" stroke="#ada4bf" strokeWidth="2"/>
    <path d="M35 55h9m-4-4v9m304-25h7m-3-4v8m-232-17h6m-3-3v6" stroke="#f8dbb6" strokeWidth="2"/>
  </svg>;
}

export default function SevenDays({offline=false,workshop}:{offline?:boolean;workshop?:WorkshopOptions<Policy,Delay>}){
  return <Simulation workshop={workshop} model={registerModel} copy={registerProposal} offline={offline} art={<TownHall/>}
    topic="Governance & public works"
    question={<>Ten public repairs are overdue. Can every resident get <strong>an office, a reason and a review date by day seven</strong>?</>}
    heading="Set the reporting rule"
    intro="Two repairs need agreement from two offices. Try changing who sets the date, then see what happens when records arrive late."
    condition="Delay across all offices" conditionOption={d=>d===1?"1 day":d+" days"}
    conditionHelp="The delay shifts both the initial details and the agreement date. The seven-day deadline stays fixed."
    context={d=>d===0?"Both plans use the original filing schedule.":"Both plans include the same "+d+"-day delay."}
    metric="Complete updates by day seven" comparison="Which repairs have a date?" loss="No longer complete"
    table="Reporting results by repair group" column="Group"
    method="Check the filing days"
    rules="Day numbers show when the update is filed. A clerk’s check-in counts as a date but remains provisional. No rule can supply a missing office or reason. The two joint repairs normally get dates on days eight and nine."
    stress="What if the records arrive late?"
    takeaway={p=>p.rule==="fallback"?"A fallback can fill a missing date only after the responsible office and reason are known.":
      p.rule==="meeting"?"A joint meeting brings agreement forward. A delay can still push it past the deadline.":
        "Waiting keeps every published date confirmed. Residents may have to wait more than seven days for an update."}
    prompt={p=>registerProposal.next(p).join(" ")}
    limits="Governance edition 3 reported eight complete updates and two missing dates. The repair groups, timing and effects of the rules are invented."
  />;
}
