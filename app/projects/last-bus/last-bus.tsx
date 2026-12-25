"use client";
import {busModel,busProposal,handovers,target,type Plan,type Handover} from "../../../lib/last-bus";
import type {WorkshopOptions} from "../../../lib/simulations/trial";
import {Simulation} from "../simulations/view";
import {Night} from "./night";

export default function LastBus({offline=false,workshop}:{offline?:boolean;workshop?:WorkshopOptions<Plan,Handover>}){
  return <Simulation workshop={workshop} model={busModel} copy={busProposal} offline={offline} art={<Night/>}
    topic="Housing & transit"
    question={<>A hospital shift ends at midnight. Can you get workers to at least <strong>30 of 40 homes by 00:30</strong> without leaving a neighbourhood behind?</>}
    heading="Design a night service"
    intro="Try moving the last bus 15 minutes later. Then change the route or the time it takes to finish a shift."
    condition="Time spent handing over the shift" conditionOption={d=>d+" min"}
    conditionHelp="Allow another five minutes to walk to the stop. The deadline stays at 00:30 for everyone."
    context={d=>"Both use the same "+d+"-minute handover."}
    metric="Homes within reach" comparison="Who gets home in time?" loss="Lost access"
    table="Arrival times by neighbourhood" column="Area"
    method="Check the travel times"
    rules="Station Lane takes 12 minutes on foot after handover. For every other area, boarding at departure counts. Add riding and walking time to the departure time. A 00:30 arrival qualifies."
    stress="What if the shift runs late?"
    takeaway={(_,counts)=>{
      const best=handovers.filter((_,i)=>counts[i]>=target).at(-1);
      return best===undefined?"This schedule misses the target even with no handover.":best===0?
        "Only an immediate departure from the ward meets the target in these scenarios.":
        "This plan meets the target through a "+best+"-minute handover in the scenarios below.";
    }}
    prompt={p=>(p.route==="bridge"?"Who could keep the bridge open and accessible at night?":p.route==="express"?
      "How would Mill Row workers get home if the bus skipped their stop?":"Could the hospital and transit agency coordinate handover and departure times?")+
      " Check weekend service and keep daytime trips running."}
    limits="Housing edition 3 reported 24 reachable listings, up from 12. The area names, travel times and route choices here are invented to explore alternatives. The model cannot show lease availability, costs or actual ridership."
  />;
}
