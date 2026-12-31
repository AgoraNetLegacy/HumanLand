// Editorial prompts for practice only. These never enter the signed library.
// The two counts model one fixed group under different assumptions.
export type Inquiry = {
  id:string; topic:string; question:string; group:string;
  measure:string; counts:[number,number,number]; limit:string;
  proposal:string; alternative:string; tradeoff:string;
  related:string; hypothesis:string; challenge:string;
};

export const inquiries: Inquiry[] = [
  {
    id:"housing",topic:"Housing",question:"Does cheaper rent mean a cheaper life?",group:"Shift workers looking for a home",
    measure:"Homes within a rent and travel budget",counts:[12,7,20],limit:"An advertised unit may already be taken.",
    proposal:"Include the last bus in the travel budget.",alternative:"Compare a shuttle from the workplace.",tradeoff:"Lower rent may mean a longer journey.",
    related:"work",hypothesis:"Late shifts could make low-rent homes harder to reach.",challenge:"Compare identical homes for day and night shifts on the same routes."
  },
  {
    id:"money",topic:"Money and banking",question:"Who can pay a bill during an outage?",group:"Residents who usually pay online",
    measure:"Residents with a working backup",counts:[9,15,20],limit:"A listed payment option may charge a fee.",
    proposal:"Keep a walk-in payment desk.",alternative:"Offer a phone payment service.",tradeoff:"A staffed desk costs money and has limited hours.",
    related:"technology",hypothesis:"Two payment options might depend on one provider.",challenge:"Check whether the backup works independently during a planned drill."
  },
  {
    id:"food",topic:"Food",question:"What keeps fresh food within reach?",group:"Households without a car",
    measure:"Homes within a short walk of fresh produce",counts:[24,31,40],limit:"Proximity alone says nothing about prices.",
    proposal:"Try a weekly produce stall.",alternative:"Compare a pooled delivery route.",tradeoff:"Shorter journeys can come with fewer choices.",
    related:"energy",hypothesis:"Cold storage interruptions could shrink the available selection.",challenge:"Compare stock records during normal service and planned maintenance."
  },
  {
    id:"health",topic:"Healthcare",question:"Can people get care after work?",group:"Workers seeking routine appointments",
    measure:"Requests matched to an appointment outside work hours",counts:[18,27,36],limit:"A booking does not establish that care was received.",
    proposal:"Move one clinic session to evenings.",alternative:"Compare a Saturday session.",tradeoff:"Evening hours may reduce daytime capacity.",
    related:"community",hypothesis:"An evening appointment may still require help with childcare.",challenge:"Compare availability with and without an optional childcare service."
  },
  {
    id:"government",topic:"Government",question:"Who follows up on a public promise?",group:"Residents waiting for repairs",
    measure:"Requests with a named owner and a next review date",counts:[11,17,25],limit:"A complete update cannot prove the repair was made.",
    proposal:"Publish a weekly repair register.",alternative:"Send a dated update to each requester.",tradeoff:"Detailed records may identify a household.",
    related:"liberties",hypothesis:"Reporting at street level may reveal who filed a complaint.",challenge:"Check whether district totals preserve accountability with less detail."
  },
  {
    id:"information",topic:"Information",question:"Are several reports repeating one source?",group:"Readers checking local news",
    measure:"Reports backed by a distinct original observation",counts:[8,3,10],limit:"Independent observations can still be mistaken.",
    proposal:"Trace each report to its first measurement.",alternative:"Commission a second measurement.",tradeoff:"A careful review can delay a useful update.",
    related:"government",hypothesis:"Several updates may simply repeat one office’s release.",challenge:"Compare the underlying dates, methods and datasets."
  },
  {
    id:"technology",topic:"Technology",question:"Can essential services work offline?",group:"Residents without reliable internet",
    measure:"Service requests completed without a web login",counts:[6,13,18],limit:"A successful trial may miss less common access needs.",
    proposal:"Test a staffed phone line.",alternative:"Offer a paper application.",tradeoff:"A phone line may exclude some residents.",
    related:"money",hypothesis:"An online-only fee could block an otherwise offline process.",challenge:"Trace the application from first contact to a completed payment."
  },
  {
    id:"work",topic:"Employment",question:"How much notice do workers need?",group:"People on changing shifts",
    measure:"Shifts announced at least a week ahead",counts:[16,25,32],limit:"The schedule may change after it is posted.",
    proposal:"Pilot earlier shift posting.",alternative:"Compare voluntary shift exchanges.",tradeoff:"Predictability may reduce flexibility for last-minute changes.",
    related:"health",hypothesis:"Short notice could make booked appointments harder to keep.",challenge:"Compare scheduling conflicts at different notice periods."
  },
  {
    id:"education",topic:"Education",question:"Can students check a claim for themselves?",group:"Students evaluating competing explanations",
    measure:"Practice answers identifying the original source",counts:[10,19,24],limit:"Finding a source does not establish understanding.",
    proposal:"Practice tracing one claim each week.",alternative:"Compare peer review of two conflicting reports.",tradeoff:"More time on one case leaves less time for other material.",
    related:"information",hypothesis:"Repeated headlines could look like independent confirmation.",challenge:"Use two sets of articles with different numbers of underlying observations."
  },
  {
    id:"energy",topic:"Energy",question:"Which homes benefit from energy upgrades?",group:"Renters in older buildings",
    measure:"Homes with lower total monthly costs",counts:[14,9,22],limit:"Weather and changes in rent can affect the comparison.",
    proposal:"Include rent changes alongside energy bills.",alternative:"Compare a smaller weatherproofing project.",tradeoff:"Savings may arrive after an upfront cost.",
    related:"housing",hypothesis:"A rise in rent could offset utility savings.",challenge:"Compare total costs over matching seasons and similar homes."
  },
  {
    id:"liberties",topic:"Civil liberties",question:"How much information does a public form need?",group:"People requesting a public service",
    measure:"Requests handled without collecting an address",counts:[8,14,16],limit:"Some requests require delivery to a specific location.",
    proposal:"Explain why each field is needed.",alternative:"Collect location only when delivery is requested.",tradeoff:"Less information can make follow-up harder.",
    related:"technology",hypothesis:"A form may inherit unnecessary fields from shared software.",challenge:"Compare the fields on paper and digital versions of the same request."
  },
  {
    id:"community",topic:"Community",question:"Who can still reach a neighbourhood meeting?",group:"Residents needing flexible meeting times",
    measure:"Invited households able to attend a session",counts:[18,26,35],limit:"Attendance alone cannot show whose ideas influenced a decision.",
    proposal:"Rotate the meeting time.",alternative:"Try a second session at a library.",tradeoff:"More meetings require more volunteer time.",
    related:"education",hypothesis:"A school venue may be easier for families to reach.",challenge:"Compare travel times at the same hour for two available venues."
  }
];

export function inquiry(id:unknown) {
  return inquiries.find(item=>item.id===id);
}
export function inquiryTemplate(id:unknown) {
  const item=inquiry(id);
  if(!item)return;
  return {title:item.topic+" · Fictional investigation",question:item.question,
    inquiry:item.id, solving:item.group, needToKnow:item.challenge, success:item.measure};
}
export function connections(item:Inquiry) {
  return inquiries.filter(edge=>edge.id===item.id||edge.related===item.id);
}
export function compareCounts(a:number,b:number,total:number) {
  if (![a,b,total].every(Number.isSafeInteger)||total<=0||Math.min(a,b)<0||Math.max(a,b)>total)return null;
  return {change:b-a,percentagePoints:(b-a)*100/total};
}
