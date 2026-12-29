// Core navigation is editorial. It has no owner, membership, feed or mutation ID.
export const values = {
  compassion: {name:"Compassion", question:"Who is struggling, and what would make life easier for them?"},
  justice: {name:"Justice", question:"Who benefits, who bears the cost and who gets a fair hearing?"},
  freedom: {name:"Freedom", question:"What choices do people have, and what limits their ability to act?"},
  unity: {name:"Unity", question:"Who needs a seat at the table to solve this together?"},
  harmony: {name:"Harmony", question:"How can people with different needs share a place or a resource?"},
  hope: {name:"Hope", question:"What would give someone a real chance to start again?"},
  progress: {name:"Progress", question:"What could we change, and how would we know it worked?"}
} as const;
export type ValueId = keyof typeof values;
export const valueIds = Object.keys(values) as ValueId[];
export function isValue(id:unknown):id is ValueId {
  return typeof id==="string" && Object.hasOwn(values,id);
}
export function validSelection(input:unknown):input is ValueId[] {
  return Array.isArray(input) && input.length<=valueIds.length &&
    input.every(isValue) && new Set(input).size===input.length;
}
export function matchesValues(tags:readonly ValueId[],selected:readonly ValueId[]){
  return !selected.length || selected.some(id=>tags.includes(id));
}
export function valueNames(ids:readonly ValueId[]){
  return ids.map(id=>values[id].name).join(" · ");
}
export function valueHash(ids:readonly ValueId[]){
  return ids.length ? "#values="+ids.join(",") : "";
}
export function readValueHash(hash:string){
  if(!hash.startsWith("#values=")||hash.length>100)return [];
  const ids=hash.slice(8).split(",");
  return validSelection(ids)?ids:[];
}

// Topic defaults apply to old circles without rewriting their charters.
// Members can supply explicit associations at creation or in a new revision.
const topicValues:Record<string,ValueId[]>={
  Water:["compassion","harmony","progress"],
  Housing:["justice","freedom","hope"],
  Governance:["justice","unity","freedom"],
  Education:["hope","progress","unity"],
  Energy:["harmony","unity","progress"],
  Health:["compassion","justice","hope"],
  Other:[]
};
export function circleValues(c:{topic:string;valueIds?:string[]}):ValueId[]{
  if(c.valueIds?.length)return c.valueIds.filter(isValue);
  return Object.hasOwn(topicValues,c.topic)?topicValues[c.topic]:[];
}

export type Association={ids:ValueId[];why:string};
export const caseValues:Record<string,Association>={
  "HL-WATER-0001":{ids:topicValues.Water,why:"Walking the routes reveals who a locked gate excludes and where a shared tap could help."},
  "HL-HOUSING-0001":{ids:topicValues.Housing,why:"The last bus affects which jobs people can accept and who can get home after a shift."},
  "HL-GOVERNANCE-0001":{ids:topicValues.Governance,why:"Residents need an answer they can check when two offices share responsibility."}
};
export const inquiryValues:Record<string,Association>={
  housing:{ids:["justice","freedom","hope"],why:"Travel costs can put an affordable home out of reach."},
  money:{ids:["freedom","compassion"],why:"Payment alternatives matter most to people who cannot wait out an outage."},
  food:{ids:["compassion","harmony"],why:"Shared routes can help neighbours without cars reach fresh food."},
  health:{ids:["compassion","justice","hope"],why:"Clinic hours can mean choosing between a paycheque and care."},
  government:{ids:["justice","unity"],why:"A public promise needs a common record and someone accountable for it."},
  information:{ids:["freedom","progress"],why:"Checking independent sources helps readers form their own view."},
  technology:{ids:["progress","freedom"],why:"Offline access gives people a choice when a system fails."},
  work:{ids:["justice","harmony"],why:"Shift changes affect both a workplace and the people who depend on each worker."},
  education:{ids:["progress","hope"],why:"Students can learn to test the next claim on their own."},
  energy:{ids:["harmony","progress","justice"],why:"Upgrades change both energy use and the costs shared by renters and owners."},
  liberties:{ids:["freedom","justice"],why:"Access to a service may come at the cost of personal privacy."},
  community:{ids:["unity","harmony"],why:"Meeting times can leave whole groups of neighbours out of a shared decision."}
};
