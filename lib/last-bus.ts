// A fictional timetable exercise. The three totals mirror Housing edition 3.
// No recorded trips, member data or real transportation schedules enter it.
export const lastBusPath="/projects/last-bus";
export const housingId="HL-HOUSING-0001";
export const routes={
  local:{name:"All stops",detail:"Keep the trial route and serve every stop."},
  express:{name:"Bypass Mill Row",detail:"Skip Mill Row to save 10 minutes for Northbank and Heights."},
  bridge:{name:"Open the footbridge",detail:"Keep all stops. A shorter walk saves Northbank 12 minutes."}
} as const;
export type Route=keyof typeof routes;
export const departures=[5,10,15,20] as const;
export const handovers=[0,5,10,15] as const;
export type Handover=typeof handovers[number];
export type Plan={route:Route;departure:typeof departures[number]};
export const trial:Plan={route:"local",departure:5};
export const minutesToStop=5;
export const deadline=30;
export const target=30;

// Mutually exclusive groups of listings. Minutes after boarding include
// the walk from the final stop. Station Lane is always reached on foot.
const areas=[
  {name:"Station Lane",homes:12,mode:"walk",minutes:12},
  {name:"Mill Row",homes:6,mode:"bus",minutes:10},
  {name:"Orchard",homes:6,mode:"bus",minutes:15},
  {name:"Northbank",homes:10,mode:"bus",minutes:27},
  {name:"Heights",homes:6,mode:"bus",minutes:34}
] as const;
export const total=areas.reduce((n,a)=>n+a.homes,0);
export const time=(minutes:number)=>"00:"+String(minutes).padStart(2,"0");
export const label=(p:Plan)=>routes[p.route].name+" · "+time(p.departure);

function duration(area:typeof areas[number],route:Route){
  if(route==="express"){
    if(area.name==="Mill Row")return null;
    if(area.name==="Northbank"||area.name==="Heights")return area.minutes-10;
  }
  if(route==="bridge"&&area.name==="Northbank")return area.minutes-12;
  return area.minutes;
}

export function simulate(plan:Plan,delay:Handover){
  const ready=delay+minutesToStop;
  const rows=areas.map(area=>{
    const walk=area.mode==="walk";
    const minutes=duration(area,plan.route);
    const skipped=minutes===null;
    const missed=!walk&&!skipped&&ready>plan.departure;
    const arrival=skipped||missed?null:minutes+(walk?delay:plan.departure);
    const reached=arrival!==null&&arrival<=deadline;
    const result=skipped?"Stop skipped":missed?"Missed bus":time(arrival!)+(reached?"":" · late");
    return {name:area.name,homes:area.homes,walk,minutes,arrival,reached,result};
  });
  const count=rows.reduce((sum,r)=>sum+(r.reached?r.homes:0),0);
  return {count,rows,ready,met:count>=target};
}

export function comparePlans(plan:Plan,reference:Plan,delay:Handover){
  const current=simulate(plan,delay),other=simulate(reference,delay);
  const rows=current.rows.map((r,i)=>{
    const previous=other.rows[i];
    const change=r.reached===previous.reached?"Same":r.reached?"Gained":"Lost";
    return {...r,previous:previous.result,change};
  });
  const gains=rows.filter(r=>r.change==="Gained");
  const losses=rows.filter(r=>r.change==="Lost");
  const count=(items:typeof rows)=>items.reduce((n,r)=>n+r.homes,0);
  return {current,other,rows,gains,losses,gained:count(gains),lost:count(losses)};
}

// Export only the fixed simulation choices and their derived results.
export function trialNote(plan:Plan,reference:Plan,delay:Handover){
  const {current,other,rows,gained,lost}=comparePlans(plan,reference,delay);
  return [
    "# The Last Bus · Fictional trial proposal",
    "HumanLand · Housing HL-HOUSING-0001 · Edition 3 inspired this exercise. All neighbourhoods, times and route effects are invented.",
    "## What to try",
    label(plan)+" compared with "+label(reference)+". "+routes[plan.route].detail,
    "The shift ends at midnight. Handover takes "+delay+" minutes. The walk to the bus takes five more minutes. Count homes reached by 00:30, including the final walk.",
    "## Model result",
    current.count+" of "+total+" homes reached compared with "+other.count+". Target "+target+". "+gained+" gained and "+lost+" lost.",
    ...rows.map(r=>"- "+r.name+" ("+r.homes+") · "+r.previous+" → "+r.result+" · "+r.change),
    "## Handover changes",
    ...handovers.map(d=>"- "+d+" min · "+simulate(plan,d).count+" of "+total+" reached"),
    "## Before a real trial",
    "Ask the transit agency and hospital to check departure and handover times."+(plan.route==="bridge"?" Ask the town to confirm bridge hours and accessibility.":""),
    "Keep daytime service. Check weekend access and which stops lose service. Review with affected workers before changing any route.",
    "These counts describe possible trips to listings. They cannot establish lease availability, actual ridership, cost or accessibility."
  ].join("\n\n")+"\n";
}
