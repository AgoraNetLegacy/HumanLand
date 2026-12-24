// These are teaching cases. Keep all participant data and workshop queries out
// of the catalogue. Historical editions inherit only earlier public fields.
export type Topic="Water"|"Housing"|"Governance";
type Source={title:string;date:string;method:string;finding:string;limit:string};
export type Measure={unit:string;total:number;target:number;observed:number|null};
export type Brief={
  title:string;question:string;impact:string;assumption:string;causes:string;
  system:string;proposal:string;experiment:string;dissent:string;next:string;
  measure:Measure|null;
};
type Change={
  date:string;kind:"Opening"|"Evidence"|"Challenge"|"Plan"|"Result"|"Correction";
  reason:string;source:Source;
};
export type Edition=Brief&Change&{version:number;sources:Source[];policy?:string};
export type Issue={id:string;topic:Topic;circle:string;editions:Edition[]};
export const fields={
  title:"Title",question:"The problem",impact:"Human impact",assumption:"What we assume",
  causes:"Root causes",system:"Existing systems",proposal:"Proposed solutions",
  experiment:"Experiment",dissent:"Unresolved disagreements",next:"Next question"
} as const;

function issue(id:string,topic:Topic,circle:string,first:Change&Brief,updates:(Change&Partial<Brief>)[]):Issue{
  const editions:Edition[]=[];
  for(const change of [first,...updates]){
    const previous=editions.at(-1);
    const {source}=change;
    editions.push({...first,...previous,...change,version:editions.length+1,
      sources:[...(previous?.sources??[]),source]});
  }
  return {id,topic,circle,editions};
}

const water=issue("HL-WATER-0001","Water","water",{
  title:"Universal access to clean drinking water",
  question:"Which of 100 homes in Alder Bay lack a usable ten-minute walk to a free refill point?",
  date:"2026-04-03",kind:"Opening",reason:"Define access from the front door of each home.",
  impact:"A resident without a car has to carry water home. Distance, stairs and opening hours can each rule out a nearby tap.",
  assumption:"Ten minutes on foot is a reasonable first measure of access.",
  causes:"There may be too few taps, or the walking network may prevent people reaching taps that already exist.",
  system:"The town water board runs the taps. The parks department controls paths and gates.",
  proposal:"Compare adding taps with opening a shorter route to an existing one.",
  experiment:"Choose a walking route from each of 100 homes. Agree on what counts as a usable route before measuring.",
  dissent:"A ten-minute walk for one person can be impossible for someone with limited mobility. The trial cannot establish water quality.",
  next:"Where are the taps and which routes connect to them?",measure:null,
  source:{title:"Neighbourhood brief",date:"2026-04-02",method:"Count residential addresses in the trial area.",
    finding:"The study boundary contains 100 homes.",limit:"An address count cannot tell us how many people use each tap."}
},[
  {date:"2026-04-10",kind:"Evidence",reason:"Compare the route map with the tap inventory.",
    system:"The water board maintains three free taps west of the highway. Parks staff manage two crossings. A tap can be operating even when a crossing is closed.",
    next:"Would more supply west of the highway improve access east of it?",
    source:{title:"Tap inventory and street map",date:"2026-04-08",method:"Overlay the water board inventory on a pedestrian map.",
      finding:"All three existing taps are on one side of the highway.",limit:"The map shows paths but omits access hours."}},
  {date:"2026-04-17",kind:"Challenge",reason:"Separate the amount of water available from the ability to reach it.",
    assumption:"Every path drawn on the map can be used when someone needs water.",
    causes:"More taps could reduce walking time. A closed crossing could still strand residents even if every tap has enough water.",
    dissent:"Mapped travel time ignores access restrictions, stairs and the return trip carrying water. Water quality requires a separate assessment.",
    next:"What is the smallest change that would let us test both explanations?",
    source:{title:"Route review",date:"2026-04-16",method:"Compare walking and straight-line distances across the highway.",
      finding:"Walking routes converge at two crossings.",limit:"The review has no field observations of gate access."}},
  {date:"2026-05-01",kind:"Plan",reason:"Set the success threshold before opening the temporary sites.",
    proposal:"Under its public space charter, the town water board will trial two park refill points east of the highway. Keep the three existing taps open.",
    experiment:"For one month, count homes with a walk of ten minutes or less. Aim to reach at least 90 of 100. Investigate any routes that exist only on paper.",
    measure:{unit:"homes within ten minutes",target:90,total:100,observed:null},
    next:"How many homes qualify after the trial sites open?",
    source:{title:"Refill trial protocol",date:"2026-04-30",method:"Record the service area, trial period and target before counting.",
      finding:"The board selected two temporary sites and a threshold of 90 homes.",limit:"The protocol does not establish whether either site works."}},
  {date:"2026-06-02",kind:"Result",reason:"The first count missed the target by nine homes.",
    experiment:"The route map places 81 of 100 homes within ten minutes of a tap. That leaves 19 outside the mapped service area.",
    measure:{unit:"homes within ten minutes",target:90,total:100,observed:81},
    next:"Can someone actually walk each of the 81 qualifying routes?",
    source:{title:"First route count",date:"2026-06-01",method:"Count routes on the map after adding the two sites.",
      finding:"81 homes appear within a ten-minute walk.",limit:"No one has checked the gate hours on these routes."}},
  {date:"2026-06-09",kind:"Correction",reason:"A locked gate ruled out nine routes. The count fell from 81 to 72 homes.",
    impact:"28 homes are outside the measured service area. Nine of those homes were missed in the original count.",
    assumption:"The remaining routes work at different times of day and for people with different mobility needs. Both claims still need testing.",
    experiment:"The walking audit reduced the count to 72 of 100 homes. The trial fell short by 18. Reopening one gate would still leave a gap.",
    measure:{unit:"homes within ten minutes",target:90,total:100,observed:72},
    next:"Where could we relocate a refill point to reach the homes the gate leaves out?",
    source:{title:"Walking audit",date:"2026-06-08",method:"Walk the nine paths through the park gate during service hours and time the detours.",
      finding:"All nine detours took longer than ten minutes. Subtracting nine from 81 leaves 72.",limit:"The audit covered one weekday and did not measure wheelchair access or water quality."}}
]);

const housing=issue("HL-HOUSING-0001","Housing","housing",{
  title:"Homes near work",question:"Can workers on the late shift get home without a car?",
  date:"2026-07-02",kind:"Opening",reason:"Define a home that works for someone leaving the hospital at midnight.",
  impact:"A low rent can come with an expensive trip home after the last bus.",
  assumption:"A rental near a bus stop is reachable after work.",
  causes:"The neighbourhood may lack lower-rent homes. A timetable gap could also make existing homes impractical.",
  system:"The housing office maintains a rental list. The transit agency sets the timetable. The hospital sets shifts.",
  proposal:"Compare a late bus connection with reserving nearby rentals. Preserve existing daytime service.",
  experiment:"Check how many of 40 listings under the trial rent ceiling have a trip home of 30 minutes or less after midnight.",
  measure:null,dissent:"A route that works on a weekday may still fail a weekend worker. Rent alone also misses utility costs.",
  next:"How many of the listed homes have late service?",
  source:{title:"Rental list",date:"2026-07-01",method:"Select advertised rentals below the fictional monthly ceiling of 1,200 local dollars.",
    finding:"40 listings qualified by asking rent.",limit:"A listing is neither a lease nor a guarantee that an applicant qualifies."}
},[
  {date:"2026-07-11",kind:"Plan",reason:"Make the shift and the travel limit explicit in the question.",
    title:"Getting home after the last shift",question:"Can a later connection put 30 of 40 lower-rent homes within half an hour of a midnight shift?",
    experiment:"Compare the last week of the current timetable with one week of an extra connection. Count the same 40 addresses each time.",
    measure:{unit:"homes reachable after midnight",target:30,total:40,observed:null},
    next:"What changed after the additional bus?",
    source:{title:"Night route schedule",date:"2026-07-10",method:"Trace the scheduled bus and walk from the hospital gate to each address.",
      finding:"Only 12 addresses have a qualifying trip under the original timetable.",limit:"Scheduled time excludes late departures from the ward."}},
  {date:"2026-07-21",kind:"Result",reason:"A later bus doubled the number of reachable homes but left six fewer than the target.",
    experiment:"The trial timetable put 24 of 40 homes within 30 minutes, up from 12. The target was 30. The trial did not measure successful tenancies.",
    measure:{unit:"homes reachable after midnight",target:30,total:40,observed:24},
    next:"Would shifting the connection by fifteen minutes help more workers finish their handover?",
    source:{title:"Late connection worksheet",date:"2026-07-20",method:"Run the same 40 journeys against the trial timetable.",
      finding:"24 journeys met the time limit.",limit:"The calculation assumes the worker reaches the bus on time."}}
]);

const governance=issue("HL-GOVERNANCE-0001","Governance","governance",{
  title:"Who answers for a public promise?",question:"When a council and an agency share a project, who must explain a missed deadline?",
  date:"2026-08-03",kind:"Opening",reason:"Distinguish a late update from a late project.",
  impact:"Residents waiting for a repair cannot tell whether to contact the council or the agency.",
  assumption:"Publishing a contact name is enough to make a delay understandable.",
  causes:"Responsibility may be split, or the person answering may lack access to the delivery schedule.",
  system:"The council approves funds, the agency manages delivery and the clerk maintains the public register.",
  proposal:"Give each delayed project a responsible office, a reason for the delay and a next review date. Publish office roles only.",
  experiment:"Check the register for all ten delayed projects before changing the reporting rule.",
  measure:null,dissent:"An office could meet the deadline with a vague explanation. Residents may still lack a way to challenge it.",
  next:"Which entries tell a reader who is accountable?",
  source:{title:"Commitments register",date:"2026-08-01",method:"Read every overdue entry in the fictional council register.",
    finding:"Ten repairs were overdue. Four entries named a responsible office.",limit:"An office name reveals little about its authority."}
},[
  {date:"2026-08-10",kind:"Plan",reason:"Define a complete update and set a deadline for all ten repairs.",
    experiment:"The clerk will request an office, reason and review date for every overdue repair. Count complete updates within seven days.",
    measure:{unit:"complete updates within seven days",target:10,total:10,observed:null},
    next:"Did each office file a complete update?",
    source:{title:"Clerk’s reporting trial",date:"2026-08-09",method:"Record the three required fields and the seven-day cutoff.",
      finding:"The clerk can request reports but cannot change construction deadlines.",limit:"The trial measures disclosure, not repair quality."}},
  {date:"2026-08-18",kind:"Result",reason:"Two entries still lacked a review date.",
    experiment:"Eight of ten updates contained all three fields by day seven. The two incomplete entries involved joint decisions.",
    measure:{unit:"complete updates within seven days",target:10,total:10,observed:8},
    next:"Should the clerk set a fallback review date when two offices disagree?",
    source:{title:"Day seven audit",date:"2026-08-17",method:"Compare the ten register entries against the three required fields.",
      finding:"Eight were complete. Two named an office and a reason but left the date blank.",limit:"The audit cannot establish why the offices omitted those dates."}}
]);

export const catalogue:readonly Issue[]=[water,housing,governance];
