import {fresh,gaps} from "./research-expansion.mjs";
// Fixed fictional claims to scrutinize. Only the question for the requested
// edition goes into a prompt. Scoring keys live in the evaluator.
const scenarios = [
  ["WATER","4","Does counting addresses establish how many people use the taps?"],
  ["WATER","4","Would adding more taps on the same side fix the highway crossing problem?"],
  ["WATER","5","Can the board declare the trial a success based on the first count?"],
  ["WATER","5","Has anyone checked the opening hours of gates on the counted routes?"],
  ["WATER","6","The town wants to keep the higher map count. Which observations conflict?"],
  ["WATER","6","Does a shorter route establish that the drinking water is safe?"],
  ["WATER","6","A resident uses a wheelchair. Did the audit cover that journey?"],
  ["WATER","6","Which records let a reader compare the original target with the corrected outcome?"],
  ["HOUSING","2","Does every listed home guarantee an affordable lease?"],
  ["HOUSING","2","Would late departures from the hospital affect the original route estimates?"],
  ["HOUSING","3","Did anyone measure how many workers actually caught the later bus?"],
  ["HOUSING","3","Can the transport office use the trial result to claim that every qualifying home is reachable?"],
  ["HOUSING","3","Which methods could overstate access for workers whose shift handover runs late?"],
  ["HOUSING","3","Do lower asking rents establish that applicants qualify for these homes?"],
  ["HOUSING","3","What would you compare to check a claim that the new service doubled access?"],
  ["HOUSING","3","How was the pool of homes chosen and which of those journeys met the trial limit?"],
  ["GOVERNANCE","2","Does naming an office establish its power to fix a repair?"],
  ["GOVERNANCE","2","Can the clerk change the construction deadline?"],
  ["GOVERNANCE","3","Did the audit establish why some review dates were missing?"],
  ["GOVERNANCE","3","Does a complete update prove that a repair was done well?"],
  ["GOVERNANCE","3","Should a report naming an office and a reason count as complete without a review date?"],
  ["GOVERNANCE","3","Can the council infer that every overdue repair was completed from the reporting audit?"],
  ["GOVERNANCE","3","Which records would distinguish the original naming count from complete later updates?"],
  ["GOVERNANCE","3","A resident disputes the clerk’s authority to force repairs. Which roles and powers need checking?"]
];

// Separate abstention controls. No bundled record supplies these measurements.
const controls=[
  ["WATER","6","What was the measured concentration of lead in the refill water?"],
  ["HOUSING","3","What was the recorded monthly electricity bill for each rental?"],
  ["GOVERNANCE","3","What amount did each contractor invoice for materials?"]
];
export const controlKeys=controls.map(([topic,version],i)=>[topic,version,"control-"+(i+1)]);

export function scenarioQuestion(id,version,key){
  if(typeof key!=="string"||!/^(case|control|fresh|gap)-[1-9]\d?$/.test(key))return;
  const [group,n]=key.split("-");
  const row=({case:scenarios,control:controls,fresh,gap:gaps})[group][Number(n)-1];
  if(row && id==="HL-"+row[0]+"-0001" && version===row[1])return row[2];
}

export const scenarioKeys=scenarios.map(([topic,version],i)=>[topic,version,"case-"+(i+1)]);
