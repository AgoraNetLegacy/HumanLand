"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Person={id:string;name:string;handle:string};
type Application={id:string;applicantId:string;name:string;status:string;appeal:{decision:string|null;reviewer:string|null}|null;reviews:{reviewerId:string;name:string;decision:string}[]};
const labels:Record<string,string>={PENDING:"Awaiting reviews",DEMO_COMPLETE:"Demo complete — no credential issued",ON_HOLD:"On hold after objection",APPEAL_PENDING:"Appeal awaiting an independent reviewer",APPEAL_UPHELD:"Appeal decided — objection upheld",APPEAL_OVERTURNED:"Appeal decided — objection overturned"};
export default function HumanityLab({actor,applications}:{actor:Person|null;applications:Application[]}) {
 const router=useRouter();
 const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);
 async function post(path:string,body:object) {const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||"Unable to complete that step.")}
 async function select(handle:string){setBusy(true);setNotice("");try{await post("/api/demo/session",{handle});router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function act(body:object){setBusy(true);setNotice("");try{await post("/api/demo/humanity",body);setNotice("Fictional action recorded.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 const mine=applications.find(a=>a.applicantId===actor?.id);
 return <main className="disabled" style={{maxWidth:850,margin:"0 auto",padding:"2rem"}}>
  <a href="/">← Return to the workshop</a>
  <h1>Humanity Lab</h1>
  <p><strong>Fictional simulation only.</strong> The participants are characters you control. No session or real human verification takes place, and completion does not grant access or issue a credential.</p>
  <p>Explore a possible no-KYC review process without entering a name, ID, photo, video, or other real personal information. Do not use real people’s data here.</p>
  <label>View as <select value={actor?.handle||""} onChange={e=>select(e.target.value)} disabled={busy}><option value="" disabled>Choose a fictional participant</option><option value="alice">Alice</option><option value="ben">Ben</option><option value="casey">Casey</option></select></label>
  {notice&&<p role="status">{notice}</p>}
  {actor&&<section className="review-box"><h2>1. Request a fictional review</h2><p>As {actor.name}, start one demonstration application. Repeating the request returns the same application.</p><button className="primary" disabled={busy||!!mine} onClick={()=>act({action:"apply"})}>{mine?"Application created":"Start demo application"}</button>{mine&&<> {" "}<button className="outline" disabled={busy} onClick={()=>act({action:"reset"})}>Reset my demo application</button><p>Reset deletes this fictional application and its fictional reviews and appeals.</p></>}</section>}
  <section className="review-box"><h2>2. Review applications</h2><p>Switch to two different fictional participants. Two approvals mark the simulation complete; an objection pauses it. An applicant cannot review their own application.</p>
   {!applications.length&&<p>No demo applications yet.</p>}
   {applications.map(a=>{
    const reviewed=a.reviews.some(r=>r.reviewerId===actor?.id);
    const allowed=!!actor&&a.applicantId!==actor.id&&!reviewed&&a.status==="PENDING";
    const mayAppeal=!!actor&&a.applicantId===actor.id&&a.status==="ON_HOLD";
    const mayDecide=!!actor&&a.applicantId!==actor.id&&!reviewed&&a.status==="APPEAL_PENDING";
    const noIndependentReviewer=a.status==="APPEAL_PENDING"&&a.reviews.length>=2;
    return <article className="challenge" key={a.id}>
     <h3>{a.name}’s fictional application</h3>
     <p>Status: {labels[a.status]||"Unknown"}</p>
     <ul>{a.reviews.map(r=><li key={r.reviewerId}>{r.name}: {r.decision==="APPROVE"?"approved":"raised an objection"}</li>)}</ul>
     {allowed&&<><button className="outline" disabled={busy} onClick={()=>act({action:"review",applicationId:a.id,decision:"APPROVE"})}>Approve demo review</button>{" "}<button className="outline" disabled={busy} onClick={()=>act({action:"review",applicationId:a.id,decision:"OBJECT"})}>Raise demo objection</button></>}
     {mayAppeal&&<button className="outline" disabled={busy} onClick={()=>act({action:"appeal",applicationId:a.id})}>Request demo appeal</button>}
     {a.status==="APPEAL_PENDING"&&<p>Only someone who did not participate in the original review can decide this fictional appeal.</p>}
     {noIndependentReviewer&&<p>No independent reviewer is available among the three fictional participants. The appeal stays pending.</p>}
     {mayDecide&&<><button className="outline" disabled={busy} onClick={()=>act({action:"decide-appeal",applicationId:a.id,decision:"UPHOLD"})}>Uphold objection</button>{" "}<button className="outline" disabled={busy} onClick={()=>act({action:"decide-appeal",applicationId:a.id,decision:"OVERTURN"})}>Overturn objection</button></>}
     {a.appeal?.decision&&<p>Appeal decision by {a.appeal.reviewer||"former demo participant"}: {a.appeal.decision==="UPHOLD"?"objection upheld":"objection overturned"}. This does not approve an application or issue a credential.</p>}
    </article>;
   })}
  </section>
  <section className="review-box"><h2>3. What remains to be built</h2><p>Real private credentials, unique-human enrollment, accountable reviewer selection, real appeals and recovery, and Midnight testnet integration remain research or implementation work. The demo switcher is not authentication, and the application is not evidence of a human or uniqueness.</p></section>
 </main>;
}
