// A fictional timetable exercise. The three totals mirror Housing edition 3.
// No recorded trips, member data or real transportation schedules enter it.
import {busListing as listing,simulationPath} from "./simulations/catalogue";
import {compare,proposal,score,type Model,type Proposal} from "./simulations/model";
export const lastBusPath=simulationPath(listing);
export const housingId=listing.issueId;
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

function run(plan:Plan,delay:Handover){
  const ready=delay+minutesToStop;
  const rows=areas.map(area=>{
    const walk=area.mode==="walk";
    const minutes=duration(area,plan.route);
    const skipped=minutes===null;
    const missed=!walk&&!skipped&&ready>plan.departure;
    const arrival=skipped||missed?null:minutes+(walk?delay:plan.departure);
    const reached=arrival!==null&&arrival<=deadline;
    const result=skipped?"Stop skipped":missed?"Missed bus":time(arrival!)+(reached?"":" · late");
    return {id:area.name,name:area.name,weight:area.homes,homes:area.homes,walk,minutes,arrival,reached,result,
      detail:area.homes+" homes"+(walk?" · walk":""),
      calculation:walk?undefined:area.name+" · "+(skipped?"No stop":minutes+" min after boarding")};
  });
  return {rows,ready,summary:"At the stop by "+time(ready)+" · "+(ready<=plan.departure?"Catches":"Misses")+" the "+time(plan.departure)+" bus."};
}

export const busModel:Model<Plan,Handover,ReturnType<typeof run>>={
  planKey:p=>p.route+"-"+p.departure,
  limit:"Counts homes within reach by 00:30. Actual ridership and lease availability are unknown.",
  listing,total,target,unit:"homes",initial:trial,conditions:handovers,
  conditionLabel:d=>d+" min handover",label,run,
  controls:[
    {legend:"Which route?",options:(Object.keys(routes) as Route[]).map(route=>({
      label:routes[route].name,detail:routes[route].detail,patch:{route}
    }))},
    {legend:"Last bus leaves the hospital",options:departures.map(departure=>({label:time(departure),patch:{departure}}))}
  ]
};

export const busProposal:Proposal<Plan,Handover>={
  filename:"HumanLand-Last-Bus.md",
  intro:"HumanLand · Housing HL-HOUSING-0001 · Edition 3 inspired this exercise. All neighbourhoods, times and route effects are invented.",
  describe:p=>routes[p.route].detail,
  assumptions:d=>"The shift ends at midnight. Handover takes "+d+" minutes. The walk to the bus takes five more minutes. Count homes reached by 00:30, including the final walk.",
  changes:"Handover changes",scenario:d=>d+" min",
  next:plan=>[
    "Ask the transit agency and hospital to check departure and handover times."+(plan.route==="bridge"?" Ask the town to confirm bridge hours and accessibility.":""),
    "Keep daytime service. Check weekend access and which stops lose service. Review with affected workers before changing any route.",
    "These counts describe possible trips to listings. They cannot establish lease availability, actual ridership, cost or accessibility."
  ]
};

// Keep the original public helpers and Markdown format for existing callers.
export const simulate=(plan:Plan,delay:Handover)=>score(busModel,plan,delay);
export const comparePlans=(plan:Plan,reference:Plan,delay:Handover)=>compare(busModel,plan,reference,delay);
export const trialNote=(plan:Plan,reference:Plan,delay:Handover)=>proposal(busModel,busProposal,plan,reference,delay);
