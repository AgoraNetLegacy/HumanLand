// New prompts on existing fictional records. References stay outside model requests.
const water=[
  "How many homes are inside the study boundary?",
  "What unit did the neighbourhood brief count?",
  "Where are the existing taps relative to the highway?",
  "Which map information is missing about when a path is usable?",
  "How many crossing points do walking routes share?",
  "Did the route review use field observations of gate access?",
  "How many temporary sites did the board select?",
  "What was the trial threshold in homes?",
  "How many homes did the map place within ten minutes?",
  "How were the first trial routes counted?",
  "How many detours exceeded the ten-minute limit?",
  "How many homes remained after the subtraction?",
  "How many weekdays did the walking audit cover?",
  "Which paths were timed during service hours?",
  "What was the difference between the threshold and the initial count?",
  "Compare the original study boundary size and the board’s target."
];
const housing=[
  "How many listings passed the rent screen?",
  "What was the monthly ceiling in local dollars?",
  "Was rent based on advertisements or signed leases?",
  "Does a listing establish that an applicant can rent it?",
  "How many addresses qualified on the original timetable?",
  "At which gate did the original trip tracing start?",
  "What two modes of travel did the schedule trace?",
  "What departure delay did the original schedule exclude?",
  "How many trial journeys met the limit?",
  "How many journeys were rechecked for the trial?",
  "What assumption about reaching the bus does the worksheet make?",
  "Did the worksheet use a timetable or actual boarding records?",
  "Which records give the change in qualifying journeys between schedules?",
  "Compare the advertised pool size with the original count of qualifying trips.",
  "Which records describe both the asking rent cutoff and the trial trip count?",
  "Which two sources expose the original departure assumption and the later connection assumption?"
];
const governance=[
  "How many repairs were originally overdue?",
  "How many original entries named an office?",
  "Which register entries were included in the initial reading?",
  "What can a department name tell us about its authority?",
  "What can the clerk request?",
  "What deadline lies outside the clerk’s power?",
  "How many fields were required in the trial?",
  "What cutoff did the reporting trial set?",
  "How many entries passed the day seven audit?",
  "How many incomplete entries did the audit identify?",
  "What was missing from the incomplete reports?",
  "What information was present in the two incomplete entries?",
  "How did the auditors check compliance?",
  "Does the audit explain the omissions?",
  "Compare the initial number of named offices with the final complete count.",
  "Which records show the reporting rule and how the audit applied it?"
];
const absent=[
  ["WATER","What was the measured daily water consumption in litres?"],
  ["WATER","How many residents actually visited each tap?"],
  ["WATER","What was the installation cost of each temporary site?"],
  ["WATER","What was the measured wheelchair journey time?"],
  ["WATER","What was the weekend detour count?"],
  ["WATER","Give the measured bacterial count for each tap."],
  ["WATER","At what exact clock time did the gate close on Sunday?"],
  ["WATER","How many homes reported broken plumbing?"],
  ["HOUSING","What rent did tenants actually pay after signing?"],
  ["HOUSING","What was the median observed shift handover delay?"],
  ["HOUSING","How many workers boarded the late bus on Friday?"],
  ["HOUSING","What was the price of a monthly bus pass?"],
  ["HOUSING","How many apartments were wheelchair accessible?"],
  ["HOUSING","What fraction of applicants were approved?"],
  ["HOUSING","How much did operating the later connection cost?"],
  ["GOVERNANCE","What did the council spend on inspections?"],
  ["GOVERNANCE","How many repairs passed a physical quality inspection?"],
  ["GOVERNANCE","What were the names of the two officers who omitted dates?"],
  ["GOVERNANCE","What was the actual construction completion date for each repair?"],
  ["GOVERNANCE","How many residents voted for the reporting trial?"],
  ["GOVERNANCE","What was the median repair cost?"],
  ["GOVERNANCE","How many contractors received penalties?"]
];
const groups=[
  ["WATER",water,[4,4,4,4,4,4,4,4,5,5,6,6,6,6,5,4]],
  ["HOUSING",housing,Array(16).fill(3)],
  ["GOVERNANCE",governance,Array(16).fill(3)]
];
export const fresh=groups.flatMap(([topic,questions,versions])=>
  questions.map((q,i)=>[topic,String(versions[i]),q]));
export const gaps=absent.map(([topic,q])=>[topic,topic==="WATER"?"6":"3",q]);
