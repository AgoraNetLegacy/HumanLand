import type { PublicFinding } from "@/lib/public-record.mjs";
import { LocalTime } from "./local-time";

export function changeLabel(kind:string){
 switch(kind){
  case "FOLLOW_UP": return "Follow-up";
  case "CORRECTION": return "Correction";
  case "REVISED": return "Revision after reopening";
  default: return "Original finding";
 }
}

export function FindingHistory({findings,privateView=false}:{findings:PublicFinding[];privateView?:boolean}){
 const Heading=privateView?"h3":"h2";
 const Subheading=privateView?"h4":"h3";
 return <>{findings.map(({version,publishedAt,tracking,invalidatedAt,summary,dissent,nextStep},index)=>
  <article className={privateView?"review-box":"public-finding"} key={version} id={"finding-"+version}>
   <Heading>Published finding · version {version}</Heading>
   <p>Published <LocalTime iso={publishedAt}/></p>
   {invalidatedAt?<p className="revisit-warning">Historical finding. A phase reopened on <LocalTime iso={invalidatedAt}/>.</p>
    :index>0&&<p>Historical version · <a href={"#finding-"+findings[0].version}>See latest version</a></p>}
   {tracking&&<>
    <p><strong>{changeLabel(tracking.kind)}</strong>{tracking.baseVersion!==null&&<> · <a href={"#finding-"+tracking.baseVersion}>Compare with version {tracking.baseVersion}</a></>}</p>
    {tracking.note&&<p style={{whiteSpace:"pre-wrap"}}>{tracking.note}</p>}
   </>}
   <p style={{whiteSpace:"pre-wrap"}}>{summary}</p>
   <Subheading>Disagreement and uncertainty</Subheading><p style={{whiteSpace:"pre-wrap"}}>{dissent}</p>
   <Subheading>Next step</Subheading><p style={{whiteSpace:"pre-wrap"}}>{nextStep}</p>
   {tracking&&!invalidatedAt&&index===0&&<p><strong>Follow-up due</strong> <LocalTime iso={tracking.reviewAt}/></p>}
  </article>
 )}</>;
}
