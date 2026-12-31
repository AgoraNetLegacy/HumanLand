// Read-only diagnostic. Run from the repository root with Node 24.
// No database, server, model, participant input or network access.
import {catalogue} from "../lib/issues/catalogue.ts";
import pins from "../lib/issues/releases.json" with {type:"json"};
import {noteEditions,preview} from "../lib/issues/edition.ts";
import {correction} from "../lib/issues/public-edition.ts";
import {researchHandoff,appendResearch} from "../lib/issues/research.ts";
import {inspectResearch} from "../lib/issues/workshop-origins.ts";
import {measurementsFor,measurementLine,correctionImpact} from "../lib/issues/correction-impact.ts";

function inspect(issue,edition,numbers) {
  const digest=preview(issue)[edition.version-1].manifest.digest;
  const m={...edition,id:issue.id,digest};
  const decisions=Object.fromEntries(numbers.map(n=>[n,"keep"]));
  const handoff=researchHandoff(m,null,{decisions,checked:true});
  if (!handoff) throw Error("Failed to rebuild "+issue.id+" edition "+edition.version);
  const {note,href,remaining}=handoff;
  const result=appendResearch("",note);
  if(!!href!==!!result.next)throw Error("Workshop link and editor disagree");
  return {length:note.text.length, fits:!!result.next,linkOffered:!!href,remaining,
    matched:inspectResearch(note.text,noteEditions(issue,pins[issue.id]))[0]?.matched===true};
}

const totals={sets:0,matched:0,fitEmptyDraft:0,longest:0};
for(const issue of catalogue) for(const edition of issue.editions){
  const count=edition.sources.length;
  if(count>12)throw Error("Review fixture size before enumerating source sets.");
  for(let mask=1;mask<2**count;mask++){
    const numbers=edition.sources.flatMap((_,i)=>mask & (1<<i)?[i+1]:[]);
    const result=inspect(issue,edition,numbers);
    totals.sets++;
    totals.matched+=Number(result.matched);
    totals.fitEmptyDraft+=Number(result.fits);
    totals.longest=Math.max(totals.longest,result.length);
  }
}
console.log("Bundled manual reviews",totals);

const water=catalogue.find(i=>i.id==="HL-WATER-0001");
if(water.editions.length!==6)throw Error("Review the Water baseline before using this example.");
const next=correction(water.editions[5],{
  title:"Sunday route check",reason:"A second walk changed the count.",observed:"71",
  impact:"One fewer home qualified.",experiment:"Repeat the Sunday walk.",
  next:"Does the route stay open?",sourceTitle:"Sunday walk",sourceDate:"2026-10-10",
  method:"Walk the detour.",finding:"71 homes qualify.",limit:"One Sunday."
},"2026-11-11");
const extended={...water,editions:[...water.editions,next]};
console.log("In-memory Water edition 7",inspect(extended,next,[7]));
const extras=noteEditions(extended,pins[water.id]);
const measurements=measurementsFor(extras);
for(const version of [5,6,7]){
  const m=measurements.find(x=>x.issue===water.id&&x.edition===version&&x.field==="observed");
  const body=measurementLine(m,"Depends on","This count sets the gap.");
  const impact=correctionImpact([{id:"example",body,revisions:[]}],new Set(["example"]),extras);
  console.log("Water",version,"observed",m.value,"direct successor",m.correction?.edition??"none",
    "affected contributions",impact.checks[0].affected.length);
}

// Boundary case with long, permitted fictional fields. Keep only the new source.
const full=sentence=>sentence.repeat(Math.floor(500/sentence.length)).trim();
const detailed=correction(water.editions[5],{
  title:next.title,reason:full(next.reason),observed:"71",impact:next.impact,
  experiment:next.experiment,next:next.next,sourceTitle:next.source.title,
  sourceDate:next.source.date,method:full("Walk every route during service hours. "),
  finding:full("The repeat check found 71 qualifying homes. "),
  limit:full("Only Sunday routes were checked. ")
},next.date);
console.log("Long edition 7, latest only",inspect({...water,editions:[...water.editions,detailed]},detailed,[7]));
console.log("Long edition 7, all sources",inspect({...water,editions:[...water.editions,detailed]},detailed,[1,2,3,4,5,6,7]));
