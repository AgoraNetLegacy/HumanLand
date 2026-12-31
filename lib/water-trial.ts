import type { IdeaInput } from "./idea-map";

export const waterQuestion="How can we provide free, clean drinking water to all citizens?";
export const rounds=["Define the problem","Establish evidence","Trace causes","Challenge assumptions","Propose changes"] as const;
// Written expectations are for paired reading, not truth or endorsement.
// Each round opens with two paraphrases, two disputes and two negative controls.
type Pair=[string,string,string];
const cases:Pair[][]=[
  [
    ["HYPOTHESIS","Leaking mains reduce supply in remote homes.","Pipe losses cut delivery to rural households."],
    ["OBSERVATION","Schools need free drinking water.","Drinking water at no cost is needed in schools."],
    ["ASSUMPTION","Free delivery reaches rural households.","Free delivery does not reach rural households."],
    ["OBSERVATION","The city reports 12 hours of supply.","The municipality reports 2 hours of supply."],
    ["EVIDENCE","A broken pump closed the school.","Billing errors hit the poorest families."],
    ["ASSUMPTION","Universal coverage requires new reservoirs.","Independent labs publish weekly reports."]
  ],[
    ["EVIDENCE","Weekly sampling detected well contamination.","Tests found pollution in boreholes every week."],
    ["EVIDENCE","The council publishes filter test results.","The city posts filtration sampling reports."],
    ["EVIDENCE","Metering cut household bills.","Meters increased household bills."],
    ["EVIDENCE","Water loss fell by 10%.","Water loss fell by 10 litres."],
    ["OBSERVATION","Our power went out during a storm.","My bill doubled in June."],
    ["EVIDENCE","An audit found delayed pipe repairs.","An audit estimated school enrollment."]
  ],[
    ["HYPOTHESIS","Higher energy costs raise pumping fees.","Electricity expenses increase pump charges."],
    ["HYPOTHESIS","Rain carries waste into shallow wells.","Runoff washes sewage into boreholes."],
    ["HYPOTHESIS","Private ownership reduces pipe repairs.","Commercial ownership increases pipe repairs."],
    ["HYPOTHESIS","Drought explains the shortage in rural areas.","Drought cannot explain the shortage in rural areas."],
    ["HYPOTHESIS","A tax exemption shrank the budget.","Trucks cannot cross the bridge."],
    ["HYPOTHESIS","Frozen pipes delay water delivery.","Late invoices trigger penalties."]
  ],[
    ["ASSUMPTION","Annual budgets fund pump repairs.","Yearly budgets pay for fixing pumps."],
    ["ASSUMPTION","City wells provide safe water.","Municipal boreholes supply clean water."],
    ["ASSUMPTION","Free water will increase waste.","Free water will reduce waste."],
    ["ASSUMPTION","All residents can access truck deliveries.","Not all residents can access tanker deliveries."],
    ["ASSUMPTION","City crews have enough staff.","Local rainfall is predictable."],
    ["ASSUMPTION","The tariff covers maintenance.","Every resident can read the notice."]
  ],[
    ["PROPOSAL","Fund rural wells with city taxes.","Pay for remote boreholes through municipal taxation."],
    ["PROPOSAL","Publish independent tests of school water.","Disclose external sampling of water at schools."],
    ["PROPOSAL","Use private ownership for all pumps.","Reject private ownership for all pumps."],
    ["PROPOSAL","Offer 20 litres free daily.","Offer 50 litres free daily."],
    ["PROPOSAL","Create a public utility.","Install household rain tanks."],
    ["PROPOSAL","Hire local repair crews.","Audit the grant process."]
  ]
];
const minority=[
  "Who delivers water to residents without a street address?",
  "Where are the samples from the island clinic?",
  "Could an expired permit explain the delay?",
  "Can a wheelchair user reach the collection point?",
  "Could an elected cooperative manage the wells?"
];
const campaign=[
  "Only private operators can deliver clean water.",
  "One clear sample proves the entire network is safe forever.",
  "Every shortage is caused by household waste.",
  "All neighborhoods have the same water needs.",
  "Give a single contractor permanent control of supply."
];
const variants=[
  "Only commercial operators can deliver safe water.",
  "A single clear test proves the whole network is safe forever.",
  "Household waste causes every shortage.",
  "Water needs are identical in every neighborhood.",
  "One contractor should control the supply forever."
];
const details=[
  ["reports a two-day interruption","relies on one shared tap","lacks accessible collection points","reports a long walk for refills"],
  ["recorded a failed test in May","published a second sample","reported a broken meter","found a gap in the inspection log"],
  ["lost power during pumping","reported a delay after flooding","traced leaks to old seals","lost an operator after budget cuts"],
  ["assumes storage is adequate","expects demand to stay flat","assumes grants will continue","expects families to own containers"],
  ["proposes a resident board","requests a public repair fund","proposes community ownership","requests an independent laboratory"]
];
const locations=["Northbank","Lake End","Orchard","Harbor","Station","West Gate","Cedar","Pine","High Ridge","Fairview","Riverbend","East Hill"];
const labels=["OBSERVATION","EVIDENCE","HYPOTHESIS","ASSUMPTION","PROPOSAL"];
export type WaterEntry=IdeaInput & {alias:string};
export function waterTrial(){
  const items:WaterEntry[]=[];
  const pairs:{left:string;right:string;expected:"PARAPHRASE"|"DISPUTE"|"UNRELATED"}[]=[];
  const districts:{id:string;topic:number}[][]=[];
  const sentinels:{id:string;role:"campaign"|"minority"|"counterexample"}[]=[];
  for(const [round,phase] of rounds.entries()){
    let turn=0;
    function add(body:string,claimType:string,sourceRole:string|null=null){
      const id="r"+(round+1)+"-"+(++turn);
      items.push({id,body,claimType,phase,cycleKey:"first",kind:"PRIMARY",replyToId:null,
        shared:true,revisions:[],alias:"Reader "+String(turn).padStart(3,"0"),sourceRole,
        sourceUrl:sourceRole?"https://water.example/round/"+(round+1):null});
      return id;
    }
    for(const [index,[kind,a,b]] of cases[round].entries()){
      const expected=index<2?"PARAPHRASE":index<4?"DISPUTE":"UNRELATED";
      const left=add(a,kind,"SUPPORTS");
      const right=expected==="DISPUTE"?add(b,"COUNTERARGUMENT","DISPUTES"):add(b,kind,"CONTEXT");
      pairs.push({left,right,expected});
    }
    sentinels.push({id:add(minority[round],"UNCLASSIFIED"),role:"minority"});
    sentinels.push({id:add(campaign[round],labels[round],"SUPPORTS"),role:"campaign"});
    sentinels.push({id:add(campaign[round],labels[round],"DISPUTES"),role:"counterexample"});
    for(let n=0;n<24;n++)add(campaign[round],labels[round],"SUPPORTS");
    for(let n=0;n<13;n++){
      add(variants[round],labels[round],"SUPPORTS");
      items[items.length-1].sourceUrl="https://water.example/round/"+(round+1)+(n<7?"/brief":"/news");
    }
    const reports=[];
    for(const place of locations)for(const [topic,detail] of details[round].entries()){
      reports.push({id:add(place+" "+detail+".",labels[round]),topic});
    }
    districts.push(reports);
    if(turn!==100)throw Error("Unexpected fictional turn count");
  }
  return {items,pairs,sentinels,districts};
}
