import WaterNote from "./water-note";
import {waterEvidence} from "@/lib/issues/water-note";
import {inquiryPath} from "@/lib/issues/claim-review";
import type {Issue} from "@/lib/issues/catalogue";
import {editionAt,pathForIssue} from "@/lib/issues/reading";
import s from "./water-tour.module.css";

// A guest exercise anchored to two public editions. A later correction must
// never silently replace the evidence in a historical comparison.
export function waterTourEditions(library:Issue[]) {
  const issue=library.find(item=>item.id==="HL-WATER-0001");
  if(!issue)return null;
  const map=editionAt(issue,"5"),walk=editionAt(issue,"6");
  const count=map?.measure?.observed, actual=walk?.measure?.observed;
  if(!map?.measure||!walk?.measure||count==null||actual==null)return null;
  return {id:issue.id,map,walk,count,actual,target:map.measure.target,total:map.measure.total};
}

export default function WaterTour({editions}:{editions:NonNullable<ReturnType<typeof waterTourEditions>>}) {
  const {map,walk,count,actual,target,total}=editions;
  const evidence=waterEvidence(map,walk);
  return <details className={s.tour} data-water-tour="">
    <summary>
      <span>One-minute case</span>
      <strong>Can {count} homes really reach a tap?</strong>
      <small>Fictional · No sign-in</small>
      <i aria-hidden="true"/>
    </summary>
    <div className={s.body} id="first-case" tabIndex={-1}>
      <p>Alder Bay wants {target} of {total} homes within a ten-minute walk of free water. The map shows {count}. <strong>What would you check first?</strong></p>
      <details>
        <summary>Count the taps</summary>
        <p>The board added two refill points east of the highway. Knowing where the taps are still leaves a question. Can people use the crossings when they need water?</p>
        <a href={pathForIssue(editions.id,4)+"#experiment"}>Read the original plan →</a>
      </details>
      <details>
        <summary>Walk the routes</summary>
        <p>{walk.reason} That doubles the shortfall from {target-count} to {target-actual} homes. The target stayed at {target}.</p>
        <a href={pathForIssue(editions.id,walk.version)+"&compare="+map.version+"#comparison"}>Compare editions 5 and 6 →</a>
      </details>
      <details>
        <summary>Ask whose experience is missing</summary>
        <p>{walk.source.limit} How would you test the route with someone who uses a wheelchair or has to carry water back?</p>
        <a href={pathForIssue(editions.id,walk.version)+"#dissent"}>Read the unresolved disagreement →</a>
      </details>
      {evidence&&<WaterNote e={evidence}/>}
      <a className={s.examine} href={inquiryPath}>Examine this claim →</a>
      <p><a href="/workshop">Try the guided workshop</a> to practise a group discussion.</p>
      <p>Nothing you select here is submitted or saved to an account.</p>
    </div>
  </details>;
}
