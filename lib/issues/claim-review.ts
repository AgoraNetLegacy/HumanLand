import {traceSourceGraph,type SourceNode,type SourceLink} from "./source-provenance.ts";

export const waterId="HL-WATER-0001";
export const waterPath="/challenges/"+waterId;
export const inquiryPath=waterPath+"/examine";

// Both paths end at the same published measurement. A disputed link stays unresolved.
export function traceWaterSources(mapDigest:string,reason:string){
  const origin=mapDigest+"#measure.observed";
  const nodes:SourceNode[]=[{id:"gazette",kind:"publication"},{id:"bulletin",kind:"publication"},{id:"briefing",kind:"publication"},{id:origin,kind:"dataset"}];
  const links:SourceLink[]=[
    {id:"gazette-map",from:"gazette",to:origin,status:"accepted",attribution:"human",reason:"Fictional explicit map citation"},
    {id:"bulletin-briefing",from:"bulletin",to:"briefing",status:reason?"disputed":"accepted",attribution:"human",reason:reason||"Fictional briefing citation"},
    {id:"briefing-map",from:"briefing",to:origin,status:"accepted",attribution:"human",reason:"Fictional briefing cites the map"}
  ];
  return {links,...traceSourceGraph(nodes,links,["gazette","bulletin"])};
}

type Citation={citation:string;field:"observed"|"target";value:number};
type Measurement={digest:string;measure:{observed:number|null;target:number}};

// One immediate, explicitly cited revision. Do not propagate through a
// chain, silently rebase a citation, or treat missing data as a zero.
export function reviewStatus(link:Citation,original:Measurement,revision:Measurement&{previous:string|null}){
  if(revision.previous!==original.digest)return "Outside correction";
  if(link.citation!==original.digest||original.measure[link.field]!==link.value)return "Outside correction";
  if(revision.measure[link.field]===null)return "Unknown";
  return revision.measure[link.field]===link.value?"Unchanged":"Review needed";
}

export function shortfall(target:number,count:number){return Math.max(0,target-count)}
