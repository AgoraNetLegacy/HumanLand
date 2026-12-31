"use client";
import {useState} from "react";
import {LocalTime} from "../components/local-time";
import type {Workshop} from "./panel";

type Props={
 round:NonNullable<Workshop["round"]>;
 used:boolean;
 disabled:boolean;
 addTime:()=>Promise<void>;
};

export default function RoundTime({round,used,disabled,addTime}:Props){
 const [error,setError]=useState("");
 async function activate(){
  setError("");
  try{await addTime()}
  catch(e){setError(e instanceof Error?e.message:"Could not confirm the new deadline. Refresh and check before retrying.")}
 }
 return <div id={"time-"+round.id} className="round-time" tabIndex={-1}>
  <p><strong>Round deadline:</strong> <LocalTime iso={round.closesAt}/>{round.expired?" — expired":""}</p>
  {round.accessWindow&&<p className="notice" role="status">
   Everyone received 24 extra hours on <LocalTime iso={round.accessWindow.grantedAt}/>. The original deadline was <LocalTime iso={round.accessWindow.previousDeadline}/>. Existing turns and check requirements still apply.
  </p>}
  {round.extensions.map(x=><p key={x.id}>Extended by {x.by} until <LocalTime iso={x.closesAt}/>: {x.reason}</p>)}
  {round.waitingForTurns&&<p role="status">Wait for everyone to contribute or pass, or for the extended deadline. Refresh my reminders to check again.</p>}
  {round.expired&&!used&&<p>The facilitator can extend an expired round before moving on. Keep your draft in this browser.</p>}
  {!used&&!round.expired&&!round.accessWindow&&!round.extensions.length&&<details>
   <summary>Need more time to participate?</summary>
   <p>If a check or access problem is holding you up, add one day to this round for everyone. This is available once per round. It does not submit your draft or use your turn. Everyone can see the new deadline. A small group might infer who asked.</p>
   <button className="outline" type="button" disabled={disabled} onClick={activate}>Add 24 hours for everyone</button>
   {error&&<p role="alert">{error}</p>}
  </details>}
 </div>;
}
