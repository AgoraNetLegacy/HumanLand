import {baseline,cases,parts,price,simulate,trial,type Plan} from "./workforce";
import {Research} from "./research";
import s from "./member.module.css";
import w from "./work-week.module.css";

const dollars=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const money=(value:number)=>dollars.format(value);
const before=simulate(baseline);

type Props={plan:Plan;change:(plan:Plan)=>void;discuss:()=>void};
export function WorkWeek({plan,change,discuss}:Props){
  const result=simulate(plan);
  const {capacity,profit,hoursBack,sold,available,breakEven}=result;
  const delta=profit-before.profit;
  function slider(key:keyof Plan,label:string,min:number,max:number,step=1,format:(n:number)=>string=String){
    const value=format(plan[key]);
    return <label key={key}><span>{label} <b>{value}</b></span>
      <input type="range" min={min} max={max} step={step} value={plan[key]} aria-label={label} aria-valuetext={value}
        onChange={e=>change({...plan,[key]:e.target.valueAsNumber})}/>
    </label>;
  }
  const percent=(n:number)=>n+"%";
  const hours=(n:number)=>n+" h";
  const rows=[
    ["Jobs",baseline.jobs,plan.jobs],
    ["Weekly pay each",money(baseline.pay),money(plan.pay)],
    ["Hours worked each",baseline.hours,plan.hours+plan.spillover],
    ["Orders",baseline.orders,plan.orders],
    ["Repairs possible",before.available,available],
    ["Repairs sold",before.sold,sold],
    ["Revenue",money(before.revenue),money(result.revenue)],
    ["Payroll",money(before.payroll),money(result.payroll)],
    ["Parts",money(parts*before.sold),money(parts*sold)],
    ["Overhead",money(baseline.overhead),money(plan.overhead)],
    ["AI & training",money(baseline.tools),money(plan.tools)],
    ["Total costs",money(before.costs),money(result.costs)],
    ["Operating profit",money(before.profit),money(profit)],
    ["Real pay each",money(before.realPay),money(result.realPay)],
    ["Real payroll",money(before.realPayroll),money(result.realPayroll)]
  ];
  return <section className={s.card+" "+w.lab} aria-label="Workweek simulator" id="simulator" tabIndex={-1}>
    <div className={s.row}>
      <small>Fictional repair shop · Simulator</small>
      <div className={s.row}>
        <button type="button" className={w.jump} onClick={()=>{
          const research=document.getElementById("research") as HTMLDetailsElement;
          research.open=true;
          research.querySelector("summary")?.focus({preventScroll:true});
          research.scrollIntoView({block:"start"});
        }}>View evidence ↓</button>
        <button type="button" className={w.jump} onClick={discuss}>Discussion ↓</button>
      </div>
    </div>
    <h2>Who gets the time AI saves?</h2>
    <p>Start with 100 people working 40 hours a week for $1,000 each. Can the team work less, keep its pay and still cover costs?</p>
    <div className={w.split}>
      <div className={w.inputs}>
        {slider("gain","Productivity change after review",-20,50,1,percent)}
        {slider("hours","Weekly hours per person",30,40,1,hours)}
        <div className={w.snapshot} aria-hidden="true">{capacity}% capacity · {money(profit)} profit</div>
        <details>
          <summary>Jobs, pay, costs &amp; quality of life</summary>
          {slider("jobs","People employed",60,120)}
          {slider("pay","Weekly pay per worker",700,1400,25,money)}
          {slider("orders","Weekly customer orders",600,1600,25)}
          {slider("overhead","Weekly overhead",5000,35000,500,money)}
          {slider("tools","Weekly AI & training costs",0,20000,500,money)}
          {slider("prices","Household price change",-10,30,1,percent)}
          {slider("spillover","Extra admin hours after work",0,8,1,hours)}
          <p>Extra paperwork eats into free time without producing more repairs. Keep it separate from review time already included in productivity.</p>
        </details>
        <div className={w.presets} role="group" aria-label="Example scenarios">
          {cases.map(({label,plan:example})=><button type="button" key={label} className={s.secondary}
            aria-pressed={Object.entries(example).every(([key,v])=>plan[key as keyof Plan]===v)}
            onClick={()=>change(example)}>{label}</button>)}
        </div>
      </div>
      <div className={w.outcome} aria-live="polite" aria-atomic="true">
        <small>Your trial · weekly results</small>
        <h3>{capacity}% of original capacity</h3>
        <div className={w.track} aria-hidden="true"><div style={{width:capacity/1.8+"%"}}/></div>
        <small>Gold mark · original capacity</small>
        <p>{sold.toLocaleString("en-US")} repairs sold. {sold<plan.orders?(plan.orders-sold)+" orders go unfilled.":available>sold?"Capacity for "+(available-sold)+" more repairs goes unused.":"All available capacity is used."}</p>
        <dl>
          <div><dt>Operating profit</dt><dd>{money(profit)}</dd></div>
          <div><dt>Jobs</dt><dd>{plan.jobs} {plan.jobs===100?"held":plan.jobs>100?"(+"+(plan.jobs-100)+")":"("+(plan.jobs-100)+")"}</dd></div>
          <div><dt>Team buying power</dt><dd>{money(result.realPayroll)}</dd></div>
          <div><dt>Time per worker, yearly</dt><dd>{Math.abs(hoursBack)} hours {hoursBack<0?"lost":"back"}</dd></div>
        </dl>
        <p>{delta===0?"Profit is unchanged.":"Profit is "+money(Math.abs(delta))+(delta<0?" below":" above")+" the original $15,000."} {profit<0?"The shop needs "+breakEven+" sales to break even.":""}</p>
      </div>
    </div>
    <div className={w.facts}>
      <strong>Assumptions</strong> · {plan.jobs} jobs at {money(plan.pay)} a week, {plan.orders.toLocaleString("en-US")} orders, {money(plan.overhead)} overhead and {money(plan.tools)} for AI and training. Household prices change by {plan.prices}%. Extra admin takes {plan.spillover} hours each week per person.
    </div>
    <div className={s.row}>
      <button className={s.secondary} onClick={()=>change(trial)}>Restore example</button>
      <button onClick={discuss}>Discuss this plan ↓</button>
    </div>
    <details>
      <summary>Compare the two weeks &amp; check the math</summary>
      <table><caption>Weekly shop accounts · USD</caption>
        <thead><tr><th scope="col">Measure</th><th scope="col">Before</th><th scope="col">Trial</th></tr></thead>
        <tbody>{rows.map(([label,start,end])=><tr key={label}><th scope="row">{label}</th><td>{start}</td><td>{end}</td></tr>)}</tbody>
      </table>
      <h3>Can the business sustain it?</h3>
      <p>Each repair normally takes four hours. Multiply jobs by scheduled hours and the productivity factor, then divide by four. Only completed repairs with orders sell. Each brings in {money(price)} and uses {money(parts)} in parts. Subtract payroll, overhead and tool costs from the money left. Break-even takes {breakEven} repairs a week before taxes and financing.</p>
      <p>At this productivity, {result.fullTimeNeeded} people working 40 hours could cover the original 1,000 repairs if tasks divide evenly. Shifts, skills and peaks in demand could require more staff.</p>
      <h3>Who gains time and buying power?</h3>
      <p>Real pay divides wages by the household price index. Real payroll adds that buying power across current employees. We exclude benefits, taxes, other income and what happens to departing workers. Orders are a separate assumption. Local spending could change them.</p>
      <p>Time compares scheduled hours plus extra admin with 40 hours over 52 identical weeks. {Math.abs(hoursBack/8)} eight-hour days {hoursBack<0?"lost":"back"} per worker. Ask whether stress, sleep, caregiving or service quality actually improved. Hours alone cannot tell us.</p>
    </details>
    <Research/>
    <a href="#/challenges/question-productivity-gains">Read the partnership model &amp; draft compact →</a>
  </section>;
}
