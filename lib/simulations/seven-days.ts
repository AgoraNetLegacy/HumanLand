import {registerListing} from "./catalogue";
import type {Model,Proposal} from "./model";

const policies={
  wait:{label:"Wait for both offices",detail:"Only publish a date both offices confirm."},
  meeting:{label:"Hold a joint meeting",detail:"Reserve staff time to settle both joint dates two days earlier."},
  fallback:{label:"Give the clerk a fallback",detail:"From day five, let the clerk set a public check-in when the offices have no agreed date."}
};
export type Policy={rule:keyof typeof policies};
export const delays=[0,1,2,3] as const;
export type Delay=typeof delays[number];
const cutoff=7;

// The office and reason must arrive before any date can count. Days,
// areas and policy effects are invented for this exercise.
const repairs=[
  {id:"roads",name:"Roads",weight:3,ready:2,agreed:2,joint:false},
  {id:"lights",name:"Lighting",weight:3,ready:4,agreed:4,joint:false},
  {id:"drains",name:"Drains",weight:2,ready:6,agreed:6,joint:false},
  {id:"bridge",name:"Footbridge",weight:1,ready:4,agreed:8,joint:true},
  {id:"crossing",name:"Crossing",weight:1,ready:5,agreed:9,joint:true}
];

function run({rule}:Policy,delay:Delay){
  const rows=repairs.map(r=>{
    const ready=r.ready+delay;
    const agreement=Math.max(ready,r.agreed+delay-(rule==="meeting"&&r.joint?2:0));
    const provisional=r.joint&&rule==="fallback"&&ready<=cutoff&&agreement>cutoff;
    const filed=provisional?Math.max(5,ready):agreement;
    const reached=filed<=cutoff;
    const result=ready>cutoff?"Details late":!reached?"No date":(provisional?"Clerk":"Agreed")+" · day "+filed;
    return {...r,ready,agreement,provisional,reached,result,
      detail:r.weight+(r.weight===1?" repair":" repairs")+(r.joint?" · joint":""),
      calculation:r.name+" · details on day "+ready+", agreement on day "+agreement};
  });
  const count=(provisional:boolean)=>rows.reduce((n,r)=>n+(r.reached&&r.provisional===provisional?r.weight:0),0);
  const checks=count(true),agreed=count(false);
  return {rows,agreed,checks,summary:agreed+" agreed · "+checks+" provisional · "+(10-agreed-checks)+" incomplete",
    warning:checks?"A clerk’s check-in gives residents a date. The two offices still need to agree.":undefined};
}

export const registerModel:Model<Policy,Delay,ReturnType<typeof run>>={
  planKey:p=>p.rule,
  limit:"A provisional check-in counts by day seven. It does not establish agreement or a completed repair.",
  listing:registerListing,initial:{rule:"wait"},conditions:delays,total:10,target:10,unit:"updates",
  conditionLabel:d=>d===0?"On schedule":d===1?"1 day late":d+" days late",label:p=>policies[p.rule].label,run,
  controls:[{legend:"Who sets the review date?",options:(Object.keys(policies) as Policy["rule"][]).map(rule=>({
    ...policies[rule],patch:{rule}
  }))}]
};

export const registerProposal:Proposal<Policy,Delay>={
  filename:"HumanLand-Seven-Days.md",resultVerb:"filed",
  intro:"HumanLand · Governance HL-GOVERNANCE-0001 · Edition 3 inspired this exercise. The repair groups, filing days and effects of each rule are fictional.",
  describe:p=>policies[p.rule].detail,
  assumptions:d=>"Every office is delayed by "+d+" days. Count updates with an office, a reason and a review date by day seven. A provisional check-in counts but is labelled separately.",
  changes:"Office delays",scenario:registerModel.conditionLabel,
  resultNotes:(a,b)=>["Your plan · "+a.summary,"Comparison · "+b.summary],
  next:p=>[
    p.rule==="meeting"?"Check whether both offices can spare staff for a joint meeting.":p.rule==="fallback"?
      "Confirm the clerk can set a check-in and tell residents when the offices actually agree.":"Decide who follows up if the offices still disagree on day seven.",
    "Ask residents whether the reason is meaningful and how they could challenge it. A filed update says nothing about the quality or completion of the repair."
  ]
};
