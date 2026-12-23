"use client";
import {useState, type FormEvent} from "react";
import {parsePollOptions} from "@/lib/poll-options";
import {RetryNotice,type useRetryWindow} from "./retry";
import CheckpointPanel from "./checkpoint-panel";
import type {Workshop} from "./panel";
import {LocalTime} from "../components/local-time";

type PollRequest =
 | {action:"poll-create";question:string;options:string[];major:boolean;passkeyPresence:boolean}
 | {action:"poll-vote";pollId:string;choice:number}
 | {action:"poll-close";pollId:string};
type Props = {
 current:Workshop;
 disabled:boolean;
 act:(request:PollRequest)=>Promise<void>;
 retry:ReturnType<typeof useRetryWindow>["current"];
};
type Problem={field:"question"|"options"|"poll-create"|"poll-vote"|"poll-close";message:string};

export default function PollPanel({current,disabled,act,retry}:Props){
 const [error,setError]=useState<Problem|null>(null);
 const open=current.polls.some(p=>!p.closed);
 function feedback(field:Problem["field"]){
  return error?.field===field && <p role="alert" id={"error-"+field}>{error.message}</p>;
 }
 async function send(request:PollRequest){
  setError(null);
  try{await act(request)}
  catch(e){setError({field:request.action,message:e instanceof Error?e.message:"Unable to update the poll."})}
 }
 function create(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const form=e.currentTarget;
  const values=new FormData(form);
  const question=String(values.get("question")??"").trim();
  const parsed=parsePollOptions(String(values.get("options")??"").split("\n").map(v=>v.trim()).filter(Boolean));
  function invalid(field:"question"|"options",message:string){
   setError({field,message});
   form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  }
  if(!question)return invalid("question","Enter a question for voters.");
  if("error" in parsed)return invalid("options",parsed.error);
  const mode=values.get("checkMode");
  void send({action:"poll-create",question,options:parsed.options,major:mode!=="ordinary",passkeyPresence:mode==="passkey"});
 }
 return <section className="review-box workshop-polls">
  <h3>Optional fictional polls</h3>
  <p>Polls measure preferences. Each demo membership included when the poll opens can vote once. Participants see totals only after closing. The local operator can see individual choices. A vote does not establish human uniqueness.</p>
  {current.role==="facilitator"&&!open&&<details>
   <summary>Create a demo poll</summary>
   <form method="post" onSubmit={create} onInput={()=>setError(null)}>
    <label>Poll question<input name="question" maxLength={400} required aria-invalid={error?.field==="question"} aria-describedby={error?.field==="question"?"error-question":undefined}/></label>
    {feedback("question")}
    <label>Options, one per line<textarea name="options" required rows={4} placeholder={"Yes\nNo"} aria-invalid={error?.field==="options"} aria-describedby={error?.field==="options"?"poll-hint error-options":"poll-hint"}/></label>
    <p id="poll-hint">Enter 2 to 6 different choices, up to 200 characters each.</p>
    {feedback("options")}
    <fieldset>
     <legend>Voter confirmation</legend>
     <label><input type="radio" name="checkMode" value="ordinary" defaultChecked required/> Ordinary poll — no extra check</label>
     <label><input type="radio" name="checkMode" value="major"/> Major decision — require a fresh participation check from every voter</label>
     {current.canChoosePasskey&&<label><input type="radio" name="checkMode" value="passkey"/> Require passkey confirmation from every voter (makes this a major decision)</label>}
    </fieldset>
    {feedback("poll-create")}
    <button className="primary" disabled={disabled}>Open demo poll</button>
   </form>
  </details>}
  {current.polls.map(p=><article className="challenge" key={p.id}>
   <h4>{p.question}</h4>
   {p.major&&<p>Major decision · fresh check required for each vote</p>}
   <p>{p.closed?"Closed":"Open"} · scheduled to close <LocalTime iso={p.closesAt}/>{p.endedEarly?" · ended early for demo":""}</p>
   {!p.closed&&p.eligible&&!p.voted&&p.checkpoint&&<div onClick={()=>{if(error?.field==="poll-vote")setError(null)}}>
    <CheckpointPanel state={p.checkpoint} workshopId={current.id} kind="POLL" scopeId={p.id} disabled={disabled}/>
   </div>}
   {!p.closed&&p.eligible&&!p.voted&&<form method="post" onSubmit={e=>{
    e.preventDefault();
    void send({action:"poll-vote",pollId:p.id,choice:Number(new FormData(e.currentTarget).get("choice"))});
   }}>
    <fieldset><legend>Choose one option</legend>
     {p.options.map((option,index)=><label key={index}><input type="radio" name="choice" value={index} required/> {option}</label>)}
    </fieldset>
    <RetryNotice pause={retry} action="vote"/>
    {feedback("poll-vote")}
    <button className="primary" disabled={disabled||!!retry&&!retry.ready}>Cast demo vote</button>
   </form>}
   {!p.closed&&p.voted&&<p role="status">Your demo vote was recorded. Results remain hidden until the poll closes.</p>}
   {!p.closed&&!p.eligible&&<p>This account was not included in the fixed electorate.</p>}
   {p.results&&<><p>Eligible demo memberships: {p.results.eligible}. Votes cast: {p.results.votes}.</p>
    <ul>{p.options.map((option,index)=><li key={index}>{option}: {p.results!.counts[index]}</li>)}</ul></>}
   {!p.closed&&current.role==="facilitator"&&<form method="post" onSubmit={e=>{e.preventDefault();void send({action:"poll-close",pollId:p.id})}}>
    {feedback("poll-close")}
    <button className="outline" disabled={disabled}>Close demo poll early</button>
   </form>}
  </article>)}
 </section>;
}
