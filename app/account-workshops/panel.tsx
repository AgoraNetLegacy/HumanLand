"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { CLAIM_TYPES,SOURCE_ROLES,isClaimType,isSourceRole,type ClaimType,type SourceRole } from "@/lib/claim-types";
import type { getAccountWorkshop,listAccountWorkshops } from "@/lib/account-workshop-lab";
import {useRetryWindow,RetryNotice} from "./retry";
import PhasePanel from "./phase-panel";
import CheckpointPanel from "./checkpoint-panel";
import RoundTime from "./round-time";
import PollPanel from "./poll-panel";
import ModerationPanel from "./moderation-panel";
import { IdeaDiscussion } from "../components/idea-discussion";
import { PhasePath } from "../components/phase-path";
import { LocalTime } from "../components/local-time";
import { DraftCoach } from "../components/discussion-coach";
export type Workshop=Awaited<ReturnType<typeof getAccountWorkshop>>;
export default function Panel({handle,workshops,current}:{handle:string;workshops:Awaited<ReturnType<typeof listAccountWorkshops>>;current:Workshop|null}){
 const router=useRouter();const [ready,setReady]=useState(false);const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);const [body,setBody]=useState("");const [sourceUrl,setSourceUrl]=useState("");const [reply,setReply]=useState("");const [claimType,setClaimType]=useState<ClaimType>("UNCLASSIFIED");const [sourceRole,setSourceRole]=useState<SourceRole|"">("");const [requestId,setRequestId]=useState("");
 useEffect(()=>{setReady(true)},[]);
 const draftKey=current?.round?`humanland:account-workshop:${handle}:${current.id}:${current.round.id}`:null;
 useEffect(()=>{
  let saved:{body?:unknown;sourceUrl?:unknown;reply?:unknown;requestId?:unknown;claimType?:unknown;sourceRole?:unknown}={};
  try{if(draftKey)saved=JSON.parse(localStorage.getItem(draftKey)||"{}")||{}}catch{}
  setBody(typeof saved.body==="string"?saved.body.slice(0,4000):"");setSourceUrl(typeof saved.sourceUrl==="string"?saved.sourceUrl.slice(0,2048):"");setReply(typeof saved.reply==="string"?saved.reply:"");
  setClaimType(isClaimType(saved.claimType)?saved.claimType:"UNCLASSIFIED");setSourceRole(isSourceRole(saved.sourceRole)?saved.sourceRole:"");
  setRequestId(typeof saved.requestId==="string"&&/^[a-f0-9-]{36}$/.test(saved.requestId)?saved.requestId:crypto.randomUUID());
 },[draftKey]);
 function saveDraft(next:{body:string;sourceUrl:string;reply:string;claimType?:ClaimType;sourceRole?:SourceRole|""}){try{if(draftKey)localStorage.setItem(draftKey,JSON.stringify({claimType,sourceRole,...next,requestId}))}catch{}}

 const contributionRetry=useRetryWindow(draftKey??undefined);
 const openPoll=current?.polls.find(p=>!p.closed&&p.eligible&&!p.voted);
 const voteRetry=useRetryWindow(openPoll?handle+":"+openPoll.id:undefined);
 async function post(data:object,retry?:ReturnType<typeof useRetryWindow>){
  retry?.clear();
  const r=await fetch("/api/demo/account-workshops",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  if(retry?.wait(r))throw Error("The request limit was reached. See the retry time beside your submission.");
  const x=await r.json();
  if(!r.ok)throw Error(x.error||"Request failed.");
  return x;
 }
 async function create(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setNotice("");const form=e.currentTarget;try{const x=await post({action:"create",...Object.fromEntries(new FormData(form).entries()),participationChecks:new FormData(form).get("participationChecks")==="on"});router.push("/account-workshops?w="+encodeURIComponent(x.id));router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function add(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!current)return;setBusy(true);setNotice("");const form=e.currentTarget;try{await post({action:"add",workshopId:current.id,handle:new FormData(form).get("handle")});form.reset();setNotice("Fictional account added.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function submit(e:React.FormEvent){e.preventDefault();if(!current?.round||contributionRetry.waiting)return;setBusy(true);setNotice("");try{await post({action:"submit",workshopId:current.id,roundId:current.round.id,body,sourceUrl:sourceUrl||null,claimType,sourceRole:sourceUrl.trim()?sourceRole||null:null,replyToId:reply||null,requestId},contributionRetry);try{if(draftKey)localStorage.removeItem(draftKey)}catch{}setBody("");setSourceUrl("");setReply("");setClaimType("UNCLASSIFIED");setSourceRole("");setNotice("Fictional contribution recorded.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function pass(){if(!current?.round||!requestId||!window.confirm("Pass your turn in this round? You cannot submit a contribution in this round afterward."))return;setBusy(true);setNotice("");try{await post({action:"pass",workshopId:current.id,roundId:current.round.id,requestId:"pass-"+requestId});setNotice("Your demo turn was passed.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function addTime(){
  if(!current?.round)return;
  setBusy(true);
  setNotice("");
  try{
   await post({action:"round-access-time",workshopId:current.id,roundId:current.round.id});
   router.refresh();
  }finally{setBusy(false)}
 }
 async function advance(){if(!current?.round)return;setBusy(true);setNotice("");try{await post({action:"advance",workshopId:current.id,roundId:current.round.id});setNotice("Responses are open.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function phaseAction(e:React.FormEvent<HTMLFormElement>,action:string,extra:Record<string,unknown>={}){e.preventDefault();if(!current)return;const form=e.currentTarget;setBusy(true);setNotice("");try{const values=new FormData(form);await post({action,workshopId:current.id,...Object.fromEntries(values.entries()),...((action==="propose"||action==="revise")?{evidenceIds:values.getAll("evidenceId")}:{}),...extra});if(action!=="revise")form.reset();setNotice("Workshop action recorded.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function pollAction(data:{action:string;pollId?:string}){
  if(!current||(data.action==="poll-vote"&&voteRetry.waiting))return;
  setBusy(true);
  setNotice("");
  try{
   const vote=data.action==="poll-vote";
   let requestId;
   if(vote){
    const key=`humanland:poll-request:${handle}:${current.id}:${data.pollId}`;
    try{
     requestId=localStorage.getItem(key);
     if(!requestId){requestId=crypto.randomUUID();localStorage.setItem(key,requestId)}
    }catch{requestId=crypto.randomUUID()}
   }
   await post({...data,workshopId:current.id,requestId},vote?voteRetry:undefined);
   router.refresh();
  }finally{setBusy(false)}
 }
 const pending=current?.reviews.find(r=>r.status==="PENDING");
 const completed=current?.reviews.filter(r=>r.status==="APPROVED").map(r=>r.phase)||[];
 return <main className="content product-content account-content">
 <div className="page-intro"><h1>My workshops</h1><p>Your private workshop space, signed in as <strong>{handle}</strong>.</p></div>
 <div className="preview-status"><span className="preview-dot"/><div><strong>Local fictional membership</strong><p>Passkeys authenticate accounts; demo invitations do not prove unique humanity.</p></div><a href="/passkeys">Manage membership →</a></div>
 {notice&&<p className="notice" role="status">{notice}</p>}
 <div className="dashboard-grid">
  <section className="review-box"><h2>Your next actions</h2><p>These reminders reflect your current fictional workshop permissions when this page loads. They are not push notifications.</p>{workshops.some(w=>w.reminders.length)?<ul>{workshops.flatMap(w=>w.reminders.map(r=><li key={w.id+":"+r.kind}><a href={"/account-workshops?w="+encodeURIComponent(w.id)+(r.target?"#"+encodeURIComponent(r.target):"")}>{w.title}: {r.label}</a>{r.dueAt&&<> · by <LocalTime iso={r.dueAt}/></>}</li>))}</ul>:<p>No pending reminders.</p>}<button className="outline" disabled={!ready||busy} onClick={()=>router.refresh()}>Refresh my reminders</button></section>
  <section className="review-box"><h2>Your lab workshops</h2>{workshops.length?<ul>{workshops.map(w=><li key={w.id}><a href={"/account-workshops?w="+encodeURIComponent(w.id)}>{w.title}</a> — {w.turn==="available"?"Turn open; see available actions":w.turn==="used"?"Your turn is used":w.turn==="expired"?"Round expired":"Review or publication"}</li>)}</ul>:<p>No lab workshops yet.</p>}<details><summary>Create a fictional workshop</summary><form method="post" onSubmit={create}>{[["title","Title"],["question","Question"],["solving","What are we solving?"],["needToKnow","What do we need to know?"],["success","What would success look like?"]].map(([name,label])=><label key={name}>{label}<textarea name={name} maxLength={4000} rows={2} required/></label>)}<label><input type="checkbox" name="participationChecks"/> Experiment with random participation checks (about one in four member-rounds)</label><button className="primary" disabled={!ready||busy}>Create lab workshop</button></form></details></section>
  </div>
  {current&&<div className="account-workspace-layout"><div className="account-discussion"><section className="review-box account-workshop-card"><h2>{current.title}</h2><p>{current.question}</p><p>{current.solving}</p><p><strong>Participants:</strong> {current.members.join(", ")}</p><p><strong>Phase:</strong> {current.round?.phase||"No open round"} · {current.round?current.round.kind==="RESPONSE"?"Responses":"Initial contributions":"Review or publication"}</p>
  {current.round&&<><RoundTime key={current.round.id} round={current.round} used={current.used} disabled={!ready||busy} addTime={addTime}/>{current.role==="facilitator"&&current.round.expired&&<form method="post" onSubmit={e=>phaseAction(e,"extend",{roundId:current.round!.id})}><label>Reason for extending this expired round<textarea name="reason" required maxLength={500}/></label><button disabled={!ready||busy}>Extend for seven days</button><p>Existing contributions and used turns stay in place.</p></form>}</>}
  {current.role==="facilitator"&&current.round?.kind==="PRIMARY"&&<form method="post" onSubmit={add}><label>Add another active fictional lab handle <input name="handle" required/></label>{" "}<button className="outline" disabled={!ready||busy}>Add lab participant</button><p>Add all participants before the first contribution.</p></form>}
  <p>Reports and appeals here are a fictional human-review experiment. They do not provide an emergency response or real-world moderation.</p><h3>Ideas and responses</h3>{current.contributions.length?<IdeaDiscussion question={current.question} key={current.id} items={current.contributions} renderOriginal={c=><article className="challenge" id={"contribution-"+c.id} key={c.id}><strong>{c.author} · {c.kind.toLowerCase()}</strong><p>{c.body}</p>{isClaimType(c.claimType)&&c.claimType!=="UNCLASSIFIED"&&<p><strong>Author label:</strong> {CLAIM_TYPES[c.claimType]}</p>}{c.sourceUrl&&<p><a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">View source</a>{isSourceRole(c.sourceRole)&&<> · {SOURCE_ROLES[c.sourceRole]}</>}</p>}{c.revisions.filter(r=>r.kind==="CORRECTION").map(r=><p key={r.id}><strong>Author correction:</strong> {r.body}</p>)}{c.revisions.some(r=>r.kind==="EDIT")&&<details><summary>Earlier wording</summary>{c.revisions.filter(r=>r.kind==="EDIT").map(r=><p key={r.id}>{r.body}</p>)}</details>}{c.authorId===current.memberId&&<details><summary>{c.canEdit?"Edit before reveal":"Add a correction"}</summary><form method="post" onSubmit={e=>phaseAction(e,"revise-contribution",{contributionId:c.id})}><label>{c.canEdit?"Revised contribution":"Correction"}<textarea name="body" required maxLength={4000} defaultValue={c.canEdit?c.body:""}/></label><button disabled={!ready||busy}>{c.canEdit?"Save revision":"Add correction"}</button></form></details>}<ModerationPanel contribution={c} current={current} disabled={!ready||busy} act={phaseAction}/></article>}/>:<p>No visible contributions yet. Initial contributions remain private until responses open.</p>}
  {current.randomChecks&&<p>Random participation checks are enabled for this workshop. Passing a check does not establish unique humanity.</p>}
  {current.round&&current.roundCheck&&<CheckpointPanel key={current.round.id} state={current.roundCheck} workshopId={current.id} kind="ROUND" scopeId={current.round.id} disabled={!ready||busy}/>}
  {current.round&&<form method="post" onSubmit={submit}>{current.round.kind==="RESPONSE"&&<label>Respond to<select value={reply} onChange={e=>{setReply(e.target.value);saveDraft({body,sourceUrl,reply:e.target.value})}} required><option value="">Choose a contribution</option>{current.contributions.filter(c=>c.kind==="PRIMARY"&&!c.restricted&&c.cycleKey===current.round?.cycleKey).map(c=><option key={c.id} value={c.id}>{c.author}: {c.body.slice(0,70)}</option>)}</select></label>}<p>Unsent drafts are stored in this browser when available and can be read by anyone using this browser profile.</p><label>Fictional contribution<textarea value={body} onChange={e=>{setBody(e.target.value);saveDraft({body:e.target.value,sourceUrl,reply})}} maxLength={4000} rows={3} required/></label><label>Contribution type<select value={claimType} onChange={e=>{if(isClaimType(e.target.value)){setClaimType(e.target.value);saveDraft({body,sourceUrl,reply,claimType:e.target.value})}}}>{Object.entries(CLAIM_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><p>Labels are selected by the author, not a fact-check.</p><label>Source URL (optional)<input type="url" value={sourceUrl} onChange={e=>{setSourceUrl(e.target.value);saveDraft({body,sourceUrl:e.target.value,reply})}} maxLength={2048}/></label>{sourceUrl.trim()&&<label>How the source relates<select value={sourceRole} onChange={e=>{const value=e.target.value;if(value===""||isSourceRole(value)){setSourceRole(value);saveDraft({body,sourceUrl,reply,sourceRole:value})}}}><option value="">Not specified</option>{Object.entries(SOURCE_ROLES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}<DraftCoach draft={{body,claimType,sourceUrl,sourceRole,response:current.round.kind==="RESPONSE"}} visibleContributions={current.contributions.filter(c=>c.phase===current.round?.phase&&c.cycleKey===current.round?.cycleKey&&c.shared&&c.canView&&!c.restricted).map(c=>c.body)}/>{!current.used&&<RetryNotice pause={contributionRetry.current} action="contribution"/>}<button className="primary" disabled={!ready||busy||current.used||!requestId||contributionRetry.waiting}>{current.used?"Demo turn already used":"Submit demo contribution"}</button></form>}
  {current.round&&!current.used&&<button className="outline" disabled={!ready||busy||!requestId} onClick={pass}>Pass this round</button>}
  {current.role==="facilitator"&&current.round?.kind==="PRIMARY"&&<button className="outline" onClick={advance} disabled={!ready||busy||current.round.waitingForTurns}>Open responses</button>}
  </section>
  <PhasePanel current={current} disabled={!ready||busy} act={phaseAction}/><PollPanel key={current.id} current={current} disabled={!ready||busy} act={pollAction} retry={voteRetry.current}/></div>
  <aside className="account-context"><PhasePath current={current.round?.phase||pending?.phase||null} completed={completed}/>
  <section className="framing-card"><h3>Before we begin</h3><div><small>WHAT ARE WE SOLVING?</small><p>{current.solving}</p></div><div><small>WHAT DO WE NEED TO KNOW?</small><p>{current.needToKnow}</p></div><div><small>WHAT DOES SUCCESS LOOK LIKE?</small><p>{current.success}</p></div></section></aside></div>}
 </main>;
}
