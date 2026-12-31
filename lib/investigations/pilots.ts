import {nearby} from "./evidence";
import type {Place} from "./place";

type RecordSource = {
  country: Exclude<Place["country"],"">;
  period:string;
  observation:string;
  publisher:string;
  url:string;
};
export type Pilot = {
  label:string;
  title:string;
  question:string;
  progress:string;
  disputed:string;
  missing:string;
  task:string;
  experiment:string;
  sources:RecordSource[];
};

export const pilots:Pilot[]=[
  {
    label:"Housing affordability", title:"Rent on two incomes",
    question:"Could two full-time workers move into a two-bedroom home and cover essentials?",
    progress:"Historical rents give us a starting point. The cost of moving today is still open.",
    disputed:"An occupied unit may cost less than an available one. Hours worked, childcare and transport can also change the answer.",
    missing:"A current two-bedroom asking rent and an after-tax budget for the same city and period.",
    task:"Find one published asking rent. Include the date, bedroom count and whether utilities are included. Leave out street addresses and personal income.",
    experiment:"Compare a rental guide based on new leases with one based on occupied homes. Check both against the next survey of new leases.",
    sources:[] // The housing topic already supplies its CPI series and historical city rents.
  },
  {
    label:"Public healthcare", title:"A doctor this week",
    question:"Can someone without a regular provider get a routine appointment within seven days?",
    progress:"We have national context. A local appointment still needs checking.",
    disputed:"A clinic can accept new patients but have no appointments this week. Fees, hours and transport can also limit access.",
    missing:"A dated opening for a new patient, eligibility and the fee. An unpublished wait is unknown.",
    task:"Link a clinic’s public intake notice. Does it give a date for a routine visit? Don’t book a slot or share medical details.",
    experiment:"Try clearer clinic listings and count failed referrals before and after. Track actual waiting times separately.",
    sources:[
      {country:"Canada",period:"2025",observation:"83% of adults reported having a primary care provider.",publisher:"Canadian Institute for Health Information",url:"https://www.cihi.ca/en/primary-health-care-in-canada-access-experience-and-progress-2026/how-primary-health-care-is-working-for-canadians"},
      {country:"United States",period:"2025",observation:"6% of adults went without needed medical care because of cost.",publisher:"CDC · National Health Interview Survey",url:"https://www.cdc.gov/nchs/fastats/access-to-health-care.htm"}
    ]
  },
  {
    label:"Access to public records", title:"Records before a vote",
    question:"Could residents read the evidence while they still had time to respond?",
    progress:"Federal reports offer context. The local decision timeline is still open.",
    disputed:"A release can meet a legal deadline yet arrive after public comments close. An earlier copy or a deadline extension could change the timeline.",
    missing:"The first public release, the final comment deadline and the vote date for one decision.",
    task:"Link one council agenda or public notice. Identify the date you can verify and any amendments. Omit requester names.",
    experiment:"Try earlier publication. Compare days available to respond and how often public comments cite the evidence.",
    sources:[
      {country:"Canada",period:"2024–25",observation:"Justice Canada completed 188 of 352 closed requests within statutory timelines.",publisher:"Justice Canada · Access to Information Act report",url:"https://justice.canada.ca/eng/trans/atip-aiprp/rep-rap/a2024_25/index.html"},
      {country:"United States",period:"FY 2025",observation:"Five agencies received 84% of federal information requests. This describes workload concentration. Response times are a separate question.",publisher:"U.S. Department of Justice · FOIA summary",url:"https://www.justice.gov/index.php/oip/media/1450791/dl?inline=#page=4"}
    ]
  }
];

export function pilotFor(label:string){
  return pilots.find(p=>p.label===label);
}

export function localGuide(label:string,place:Place){
  const city=place.city.toLowerCase().trim().replace(/ +/g," ");
  const nw=place.country==="Canada"&&place.region==="British Columbia"&&city==="new westminster";
  const seattle=place.country==="United States"&&place.region==="Washington"&&city==="seattle";
  if(label==="Public healthcare"){
    if(nw)return {name:"Fraser Health · New Westminster",url:"https://www.fraserhealth.ca/your-community/North/new-westminster"};
    if(seattle)return {name:"King County health centres · check city boundaries",url:"https://kingcounty.gov/en/dept/dph/health-safety/disease-illness/tuberculosis/testing/federally-qualified-health-centers"};
  }
  if(label!=="Housing affordability" || !nearby(label,place))return;
  return nw ? {name:"BC general minimum wage · June 2026",url:"https://news.gov.bc.ca/releases/2026LBR0021-000581",wage:18.25,currency:"CAD"}
    : {name:"Seattle minimum wage · January 2026",url:"https://laborstandards.seattle.gov/2025/09/30/office-of-labor-standards-announces-seattles-2026-minimum-wage/",wage:21.30,currency:"USD"};
}

export function monthlyThreshold(wage:number,hours:35|40){
  return (2*wage*hours*52/12*0.30).toFixed(2);
}
