// Only fictional teaching examples. No user data, uploads or app connection.
import {useState} from "react";
import {createRoot} from "react-dom/client";
import {ClaimView} from "../app/components/claim-examination";
import {examineClaim} from "../lib/claim-examination";
import type {IdeaInput} from "../lib/idea-map";
import {waterTrial,waterQuestion} from "../lib/water-trial";

const fixture=waterTrial();
const campaign=fixture.sentinels.find(s=>s.role==="campaign")!;
const report:IdeaInput={
  id:"clerk",phase:"Evaluate",cycleKey:"example",kind:"PRIMARY",claimType:"EVIDENCE",
  shared:true,replyToId:null,body:"The two offices agreed on all ten review dates.",
  sourceUrl:"https://register.example/day-seven",sourceRole:"SUPPORTS",
  revisions:[{kind:"EDIT",body:"All repairs are on schedule."},{kind:"CORRECTION",body:"Eight dates were agreed. Two were provisional check-ins set by the clerk."}]
};
const counter:IdeaInput={...report,id:"response",kind:"RESPONSE",replyToId:"clerk",claimType:"COUNTERARGUMENT",
  sourceRole:"SUPPORTS",body:"The register shows a date for every repair. It does not say who agreed to each one.",revisions:[]};
const bus:IdeaInput={...report,id:"night",phase:"Challenge assumptions",claimType:"ASSUMPTION",sourceUrl:null,
  sourceRole:null,body:"Everyone on the night shift can get to the bus stop within five minutes.",revisions:[]};
const cases=[
  {title:"Water",question:waterQuestion,claim:examineClaim(fixture.items,campaign.id,true)!},
  {title:"Seven Days",question:"Does a complete register mean both offices agreed?",claim:examineClaim([report,counter],report.id)!},
  {title:"The Last Bus",question:"Which workers could miss the last bus?",claim:examineClaim([bus],bus.id)!}
];

function Example(){
  const [index,select]=useState(0);
  const item=cases[index];
  return <div id="claims">
    <small>HUMANLAND　 /　 FICTIONAL WORKSHOP</small>
    <h1>Examine this claim</h1>
    <p>Choose a case. Check what the source can tell you, find an objection and decide what you would ask next. All statements and citations are invented.</p>
    <nav id="picker" aria-label="Choose a case">{cases.map(({title},i)=>
      <button type="button" key={title} aria-pressed={i===index} onClick={()=>select(i)}>{title}</button>)}</nav>
    <ClaimView key={index} {...item}/>
  </div>;
}
createRoot(document.getElementById("root")!).render(<Example/>);
