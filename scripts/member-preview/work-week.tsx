import {useState} from "react";
import {compareWeek} from "./workforce";
import s from "./member.module.css";

export function WorkWeek(){
  const [gain,setGain]=useState(25);
  const [hours,setHours]=useState(36);
  const {capacity,hoursBack,fullTimeNeeded}=compareWeek(gain,hours);
  return <section className={s.card}>
    <small>Fictional repair shop · Try the numbers</small>
    <h3>Who gets the time AI saves?</h3>
    <p>100 people work 40 hours each. Keep everyone on the same weekly pay. Change the hours and the gain in good work per hour after human review.</p>
    <label>Productivity gain · {gain}%
      <input type="range" min={0} max={50} value={gain} onChange={e=>setGain(Number(e.target.value))}/>
    </label>
    <label>Hours per person each week · {hours}
      <input type="range" min={30} max={40} value={hours} onChange={e=>setHours(Number(e.target.value))}/>
    </label>
    <div aria-live="polite" aria-atomic="true">
      <p><strong>{capacity}% of original capacity</strong> with all 100 people. {capacity<100?"This falls short of the original workload.":capacity===100?"This matches the original workload.":"The team could use spare time for better service."}</p>
      <p><strong>{hoursBack} hours back</strong> per person over 52 identical weeks. That’s {hoursBack/8} eight-hour days.</p>
      <p>At 40 hours, {fullTimeNeeded} people could cover the original workload if tasks divide evenly.</p>
    </div>
    <p>This assumes output scales with hours. It cannot predict staffing needs across shifts, sales, stress or profit.</p>
    <button type="button" className={s.secondary} onClick={()=>{setGain(25);setHours(36)}}>Restore example</button>
  </section>;
}
