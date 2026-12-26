// Only public, pinned editions enter the exercise. The two articles and
// planning notes are teaching examples, never additions to the archive.
import {issueDocument} from "./library";
import {waterId} from "./claim-review";

function read(version:number){
  const file=issueDocument(waterId,String(version))!;
  const r=file.record;
  return {
    edition:r.version,digest:file.manifest.digest,previous:r.previous,
    finding:r.experiment,reason:r.reason,source:r.sources.at(-1)!,
    assumption:r.assumption,dissent:r.dissent,measure:r.measure!
  };
}

export function waterInquiry(){
  const plan=read(4),map=read(5),walk=read(6);
  const before=map.measure.observed,after=walk.measure.observed;
  if(before===null||after===null||plan.measure.target!==map.measure.target||
     map.measure.target!==walk.measure.target||map.measure.total!==walk.measure.total||
     map.measure.unit!==walk.measure.unit)throw Error("Water exercise needs comparable editions");
  const origin=map.digest+"#measure.observed";
  return {
    map,walk,plan,before,after,
    articles:[
      {title:"Alder Bay Gazette",text:"Trial map puts "+before+" homes within ten minutes of a tap.",origin},
      {title:"East Park Bulletin",text:"New refill points bring water within a short walk of "+before+" homes.",origin}
    ],
    decisions:[
      {title:"Service gap estimate",citation:map.digest,field:"observed",value:before},
      {title:"Access pledge",citation:plan.digest,field:"target",value:plan.measure.target}
    ] as const
  };
}
export type Inquiry=ReturnType<typeof waterInquiry>;
