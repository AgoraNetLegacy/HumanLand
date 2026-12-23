"use client";
import {RetryNotice,type useRetryWindow} from "./retry";
import CheckpointPanel from "./checkpoint-panel";
import type { Workshop } from "./panel";
import { LocalTime } from "../components/local-time";
type PollAction=(e:React.FormEvent<HTMLFormElement>,action:string,pollId?:string)=>void;
export default function PollPanel({current,disabled,act,retry}:{current:Workshop;disabled:boolean;act:PollAction;retry:ReturnType<typeof useRetryWindow>["current"]}){
 const open=current.polls.some(p=>!p.closed);
 return <section className="review-box"><h3>Optional fictional polls</h3><p>Polls measure preferences, not factual truth. Eligibility is fixed when the poll opens, and each demo membership can vote once. Interim totals are hidden from participants; the local operator can see individual choices. This is not a secret ballot or human verification.</p>
  {current.role==="facilitator"&&!open&&<details><summary>Create a demo poll</summary><form method="post" onSubmit={e=>act(e,"poll-create")}><label>Poll question<input name="question" maxLength={400} required/></label><label>Options, one per line<textarea name="options" required rows={4}/></label><label><input type="checkbox" name="major"/> Major decision — require a fresh participation check from every voter</label>
   {current.canChoosePasskey&&<label><input type="checkbox" name="passkeyPresence"/> Require passkey confirmation from every voter (makes this a major decision)</label>}
   <button disabled={disabled}>Open demo poll</button></form></details>}
  {current.polls.map(p=><article className="challenge" key={p.id}><h4>{p.question}</h4>{p.major&&<p>Major decision · fresh check required for each vote</p>}<p>{p.closed?"Closed":"Open"} · scheduled to close <LocalTime iso={p.closesAt}/>{p.endedEarly?" · ended early for demo":""}</p>
   {!p.closed&&p.eligible&&!p.voted&&p.checkpoint&&<CheckpointPanel key={p.id} state={p.checkpoint} workshopId={current.id} kind="POLL" scopeId={p.id} disabled={disabled}/>}
   {!p.closed&&p.eligible&&!p.voted&&<form method="post" onSubmit={e=>act(e,"poll-vote",p.id)}><fieldset><legend>Choose one option</legend>{p.options.map((option,index)=><label key={index}><input type="radio" name="choice" value={index} required/> {option}</label>)}</fieldset><RetryNotice pause={retry} action="vote"/><button disabled={disabled||!!retry&&!retry.ready}>Cast demo vote</button></form>}
   {!p.closed&&p.voted&&<p>Your demo vote was recorded. Results remain hidden until the poll closes.</p>}{!p.closed&&!p.eligible&&<p>This account was not included in the fixed electorate.</p>}
   {p.results&&<><p>Eligible demo memberships: {p.results.eligible}. Votes cast: {p.results.votes}.</p><ul>{p.options.map((option,index)=><li key={index}>{option}: {p.results!.counts[index]}</li>)}</ul></>}
   {!p.closed&&current.role==="facilitator"&&<form method="post" onSubmit={e=>act(e,"poll-close",p.id)}><button disabled={disabled}>Close demo poll early</button></form>}
  </article>)}
 </section>;
}
