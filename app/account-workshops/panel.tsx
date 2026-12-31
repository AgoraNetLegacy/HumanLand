"use client";
import {caseValues,inquiryValues} from "@/lib/values";
import {promptValues} from "@/lib/prompt-values";
import {ValueLinks} from "../components/value-links";
import {readPlace,scopedQuestion} from "@/lib/investigations/place";
import {workshopStep} from "./next-step";
import {More,NextStep,SessionHelp,VerifySubmission} from "./guidance";
import type {Challenge} from "./checkpoint-panel";
import style from "./guidance.module.css";
import {reviewVote} from "./review-vote";
import {startAuthentication} from "@simplewebauthn/browser";
import {confirmDecision} from "../components/confirm-decision";
import {DraftDisclosure,WritingLabel,ResearchCheck,RevisionFields} from "@/app/components/assistance";
import {MyHistory} from "./my-history";
import {CorrectionTrails} from "./correction-trails";
import {MeasurementPicker} from "./measurement";
import {disclosure} from "@/lib/assistance";
import {ResearchPanel,useResearch,workshopWithResearch} from "./research";
import {researchReferences,type Material} from "@/lib/issues/research";
import {TrialBench,TrialDestination,TrialLinks,useIncomingTrial} from "./trials";
import { useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { CLAIM_TYPES,SOURCE_ROLES,isClaimType,isSourceRole } from "@/lib/claim-types";
import type { getAccountWorkshop,listAccountWorkshops } from "@/lib/account-workshop-lab";
import {useRetryWindow,RetryNotice} from "./retry";
import {Inbox,InviteForm,type Invitations} from "./invitations";
import {CommonGround} from "./common-ground";
import {Endorsement} from "./endorsement";
import PhasePanel from "./phase-panel";
import CheckpointPanel from "./checkpoint-panel";
import RoundTime from "./round-time";
import PollPanel from "./poll-panel";
import ModerationPanel from "./moderation-panel";
import { useWorkshopDraft } from "../components/workshop-draft";
import { IdeaDiscussion } from "../components/idea-discussion";
import { DiscussionOverview } from "./discussion-overview";
import { FindingSummary } from "./finding-summary";
import { PhasePath } from "../components/phase-path";
import { LocalTime } from "../components/local-time";
import { DraftCoach } from "../components/discussion-coach";
export type Workshop=Awaited<ReturnType<typeof getAccountWorkshop>>;
export default function Panel({sessionUntil,assurance,handle,workshops,current,template,invitations,research}:{sessionUntil:number;assurance:boolean;research?:Material;invitations:Invitations;template?:{title:string;question:string;prompt?:string;inquiry?:string;solving?:string;needToKnow?:string;success?:string;issue?:{id:string;version:number}};handle:string;workshops:Awaited<ReturnType<typeof listAccountWorkshops>>;current:Workshop|null}){
 const router=useRouter();const [ready,setReady]=useState(false);const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);
 const [place,setPlace]=useState<ReturnType<typeof readPlace>>(null);
 useEffect(()=>{
   setPlace(template?.prompt&&window.location.hash==="#use-place"?readPlace():null);
   setReady(true);
 },[template?.prompt]);
 const draft=useWorkshopDraft("account",handle,current?.id,current?.round?.id);
 const {key:draftKey,body,sourceUrl,claimType,sourceRole,requestId}=draft;
 const targets=current?.round?.kind==="RESPONSE"?current.contributions.filter(c=>c.kind==="PRIMARY"&&!c.restricted&&c.cycleKey===current.round?.cycleKey):[];
 // Never substitute a different idea for a saved reply target.
 const reply=draft.reply||(assurance&&targets.length===1?targets[0].id:"");
 const note=useResearch(research);
 const incoming=useIncomingTrial(template?.issue);
 const [expired,setExpired]=useState(false);
 const [renewed,setRenewed]=useState(0);
 const [check,setCheck]=useState<Challenge|null>(null);
 const [feedback,setFeedback]=useState<{message:string;success:boolean}|null>(null);
 const result=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(feedback&&!expired)result.current?.focus()},[feedback,expired]);
 useEffect(()=>{setCheck(null);setFeedback(null)},[draftKey]);
 const textbox=useRef<HTMLTextAreaElement>(null);
 const editor=current?.round&&!current.used&&!current.round.expired&&ready&&requestId&&!busy?{
  body,phase:current.round.phase,append:(text:string)=>{
   draft.update({body:text});
   requestAnimationFrame(()=>{
    textbox.current?.focus();
    textbox.current?.setSelectionRange(text.length,text.length);
   });
  }
 }:undefined;
 const contributionRetry=useRetryWindow(draftKey??undefined);
 const openPoll=current?.polls.find(p=>!p.closed&&p.eligible&&!p.voted);
 const voteRetry=useRetryWindow(openPoll?handle+":"+openPoll.id:undefined);
 async function post(data:object,retry?:ReturnType<typeof useRetryWindow>){
  retry?.clear();
  await confirmDecision("workshop",data as Record<string,unknown>);
  const r=await fetch("/api/demo/account-workshops",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  if(retry?.wait(r))throw Error("The request limit was reached. See the retry time beside your submission.");
  const x=await r.json();
  if(r.status===401)setExpired(true);
  if(r.status===428&&!assurance)router.refresh();
  if(!r.ok)throw Object.assign(Error(x.error||"Request failed."),{status:r.status});
  return x;
 }
 async function create(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setNotice("");const form=e.currentTarget;try{const x=await post({action:"create",expectedHandle:handle,...Object.fromEntries(new FormData(form).entries()),participationChecks:new FormData(form).get("participationChecks")==="on"});router.push(note?workshopWithResearch(x.id,note):"/account-workshops?w="+encodeURIComponent(x.id)+(template?.issue&&incoming?"#trial="+incoming.code:""));router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 function explain(error:unknown){
  setCheck(null);
  const message=error instanceof TypeError?"We couldn’t confirm submission. Check your connection and retry with this draft.":
   error instanceof Error?error.message:"Please try again.";
  setFeedback({message,success:false});
 }
 async function startCheck(preferPasskey=false){
  if(!current?.round)return;
  const challenge=await post({action:"checkpoint-start",kind:"ROUND",workshopId:current.id,scopeId:current.round.id,preferPasskey},contributionRetry);
  if(challenge.verifiedUntil){setCheck(null);setFeedback({message:"Already confirmed. Submit your draft when ready.",success:false});return}
  setCheck(challenge);
 }
 async function sendDraft(allowPrompt:boolean){
  if(!current?.round)return;
  try{
   await post({action:"submit",expectedHandle:handle,workshopId:current.id,roundId:current.round.id,body,
    assistance:draft.assistance,sourceUrl:sourceUrl||null,claimType,sourceRole:sourceUrl.trim()?sourceRole||null:null,
    replyToId:reply||null,requestId},contributionRetry);
  }catch(error){
   if(assurance&&allowPrompt&&(error as {status?:number}).status===428){await startCheck();return}
   throw error;
  }
  draft.clear();
  setCheck(null);
  setFeedback({message:"Fictional contribution recorded.",success:true});
  router.refresh();
 }
 async function submit(e:React.FormEvent){
  e.preventDefault();
  if(!current?.round||busy||contributionRetry.waiting)return;
  setBusy(true);setNotice("");setFeedback(null);
  try{await sendDraft(true)}
  catch(error){if(assurance)explain(error);else setNotice((error as Error).message)}
  finally{setBusy(false)}
 }
 async function verifyDraft(token:string){
  if(!check||busy||!current?.round)return;
  setBusy(true);
  try{
   let response:unknown=token;
   if(check.provider==="PASSKEY"&&check.options){
    try{response=await startAuthentication({optionsJSON:check.options})}
    catch{throw Error("Passkey confirmation cancelled or unavailable. Your draft is still here.")}
   }else if(check.provider!=="TURNSTILE"||!token)throw Error("Start a fresh check by submitting again.");
   await post({action:"checkpoint-verify",kind:"ROUND",workshopId:current.id,scopeId:current.round.id,
    nonce:check.nonce,response},contributionRetry);
   await sendDraft(false);
  }catch(error){explain(error)}
  finally{setBusy(false)}
 }
 async function pass(){if(!current?.round||!requestId||!window.confirm("Pass your turn in this round? You cannot submit a contribution in this round afterward."))return;setBusy(true);setNotice("");try{await post({action:"pass",expectedHandle:handle,workshopId:current.id,roundId:current.round.id,requestId:"pass-"+requestId});draft.clear();setNotice("Your demo turn was passed.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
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
 async function phaseAction(e:React.FormEvent<HTMLFormElement>,action:string,extra:Record<string,unknown>={}){e.preventDefault();if(!current)return;const form=e.currentTarget;setBusy(true);setNotice("");try{const values=new FormData(form);await post({action,workshopId:current.id,...Object.fromEntries(values.entries()),...((action==="propose"||action==="revise")?{evidenceIds:values.getAll("evidenceId")}:{}),...extra,expectedHandle:handle});if(action!=="revise")form.reset();setNotice("Workshop action recorded.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function pollAction(data:{action:string;pollId?:string}){
  if(!current||(data.action==="poll-vote"&&voteRetry.waiting))return;
  setBusy(true);
  setNotice("");
  try{
   const vote=data.action==="poll-vote";
   let requestId;
   let key;
   if(vote){
    key=`humanland:poll-request:${handle}:${current.id}:${data.pollId}`;
    try{
     requestId=sessionStorage.getItem(key);
     if(!requestId){requestId=crypto.randomUUID();sessionStorage.setItem(key,requestId)}
    }catch{requestId=crypto.randomUUID()}
   }
   // A time request is a shared signal. Send neither the handle nor a ballot.
   if(data.action==="poll-request-time"){
    await post({action:data.action,pollId:data.pollId,workshopId:current.id});
    router.refresh();
    return;
   }
   const ballot={...data,workshopId:current.id,requestId,expectedHandle:handle};
   if(vote&&current.assurance){
    const review=await post({...ballot,action:"checkpoint-vote-start"},voteRetry);
    if(!review.options||!review.nonce)throw Error("Reload this workshop and review your vote again.");
    if(!await reviewVote(review))return;
    const assertion=await startAuthentication({optionsJSON:review.options});
    await post({...ballot,nonce:review.nonce,assertion},voteRetry);
   }else await post(ballot,vote?voteRetry:undefined);
   if(key)try{sessionStorage.removeItem(key)}catch{}
   router.refresh();
  }finally{setBusy(false)}
 }
 const focused=assurance&&!!current;
 const step=focused?workshopStep(current,targets.length):null;
 const pending=current?.reviews.find(r=>r.status==="PENDING");
 const completed=current?.reviews.filter(r=>r.status==="APPROVED").map(r=>r.phase)||[];
 return <main className="content product-content account-content">
 {assurance&&<SessionHelp handle={handle} expired={expired} until={Math.max(sessionUntil,renewed)} busy={busy} onRenew={()=>{
  setExpired(false);setRenewed(Date.now()+3600000);setNotice("");setCheck(null);
  if(!current){setNotice("Signed in again. You can continue.");return}
  setFeedback({message:"Signed in again. Review your draft and submit when ready.",success:true});
 }}/>}
 {check&&<VerifySubmission key={check.nonce} challenge={check} working={busy} finish={verifyDraft}
  cancel={()=>{setCheck(null);setFeedback({message:"Nothing submitted. You can keep writing.",success:false})}}
  alternate={async()=>{setBusy(true);try{await startCheck(true)}catch(error){explain(error)}finally{setBusy(false)}}}/>}
 {focused?<a href="/account-workshops">← All workshops</a>:<div className="page-intro"><h1>My workshops</h1><p>Your private workshop space, signed in as <strong>{handle}</strong>.</p></div>}
 {!focused&&<div className="preview-status"><span className="preview-dot"/><div><strong>Local fictional membership</strong><p>Passkeys authenticate accounts; demo invitations do not prove unique humanity.</p></div><a href="/passkeys">Manage membership →</a></div>}
 {notice&&<p className="notice" role="status">{notice}</p>}
 {notice&&/sign in|passkey|verification|check required|participation check|used your turn/i.test(notice)&&
   <a href={"/help?topic="+(/sign in/i.test(notice)?"HLC-04":/turn/i.test(notice)?"HLC-08":"HLC-07")} target="_blank" rel="noreferrer">Get help in a new tab →</a>}
 {note===null&&<p role="alert">This research link does not match an available edition. Nothing has been added.</p>}
 {!current&&note&&<ResearchPanel note={note} workshops={workshops}/>}
 {current&&note&&<p className="notice"><a href="#incoming-research" onClick={e=>{e.preventDefault();document.getElementById("incoming-research")?.focus()}}>Review research before adding it to your turn ↓</a></p>}
 {incoming===null&&<p role="alert">This simulation link is unavailable. You can still try either exercise during an open turn.</p>}
 {!current&&template?.issue&&incoming&&<TrialDestination incoming={incoming} workshops={workshops}/>}
 {incoming&&editor&&<p className="notice"><a href={"#trial="+incoming.code}>Review {incoming.title} in your open turn ↓</a></p>}
 {current&&incoming&&(!current.round||current.round.expired||current.used)&&<p role="status">There’s no open turn for this comparison. It hasn’t been added.</p>}
 <More collapse={focused} title="Other workshops, reminders and invitations">
 <Inbox key={handle} invitations={invitations} handle={handle}/>
 <div className="dashboard-grid">
  <section className="review-box"><h2>Your next actions</h2><p>Refresh to check for new turns, polls and reviews.</p>{workshops.some(w=>w.reminders.length)?<ul>{workshops.flatMap(w=>w.reminders.map(r=><li key={w.id+":"+r.kind}><a href={"/account-workshops?w="+encodeURIComponent(w.id)+(r.target?"#"+encodeURIComponent(r.target):"")}>{w.title}: {r.label}</a>{r.dueAt&&<> · by <LocalTime iso={r.dueAt}/></>}</li>))}</ul>:<p>No pending reminders.</p>}<button className="outline" disabled={!ready||busy} onClick={()=>router.refresh()}>Refresh my reminders</button></section>
  <section className="review-box"><h2>Your lab workshops</h2>{workshops.length?<ul>{workshops.map(w=><li key={w.id}><a href={"/account-workshops?w="+encodeURIComponent(w.id)}>{w.title}</a> — {w.turn==="available"?"Turn open; see available actions":w.turn==="used"?"Your turn is used":w.turn==="expired"?"Round expired":"Review or publication"}</li>)}</ul>:<p>Create your first workshop below or accept an invitation to join one.</p>}<details open={template?true:undefined}><summary>Create a fictional workshop</summary>
  <ValueLinks entry={template?.prompt?promptValues.get(template.prompt):template?.inquiry?inquiryValues[template.inquiry]:template?.issue?caseValues[template.issue.id]:undefined}/>
  {template?.prompt?<p>Adapt this question from <a href="/challenges#topics">World challenges</a>. {place?"Review the place in your question. Workshop participants will see it if you create the workshop.":"Choose a place to study."} Add a time period and complete the three prompts. This demo workshop starts private.</p>:template?.inquiry?<p>Edit the fictional <a href={"/investigations/"+template.inquiry}>investigation prompts</a> before creating a private workshop. No scenario changes or participant choices are imported.</p>:template?.issue?<p>Adapt this fictional question from <a href={"/challenges/"+template.issue.id+"?edition="+template.issue.version}>{template.issue.id} · Edition {template.issue.version}</a>. Fill in the three prompts. Your workshop starts private and stays separate from the issue.</p>:template&&<p>Adapt this circle question and fill in the three prompts. Your new workshop starts private. Circle members are not added automatically.</p>}<form key={template?.prompt?template.prompt:template?.issue?template.issue.id+"-"+template.issue.version:template?"from-circle":"blank"} method="post" onSubmit={create}>{[["title","Title"],["question","Question"],["solving","What are we solving?"],["needToKnow","What do we need to know?"],["success","What would success look like?"]].map(([name,label])=><label key={name}>{label}<textarea key={name==="question"&&place?"scoped":"general"} name={name} readOnly={!ready} defaultValue={name==="title"?template?.title:name==="question"?(template?.prompt&&place?scopedQuestion(template.question,place):template?.question):template?.inquiry?template[name as "solving"|"needToKnow"|"success"]:undefined} maxLength={4000} rows={2} required/></label>)}{assurance?<p>After creating the workshop, invite a reviewer before the first contribution. Have your passkey ready for your first contribution, periodic checks and every vote.</p>:<label><input type="checkbox" name="participationChecks"/> Experiment with random participation checks (about one in four member-rounds)</label>}<button className="primary" disabled={!ready||busy}>Create lab workshop</button></form></details></section>
  </div>
  </More>
  {current&&<div className="account-workspace-layout"><div className="account-discussion"><section className="review-box account-workshop-card">{focused?<><h1>{current.title}</h1><p>{current.question}</p>{step&&<NextStep workshop={current} step={step} advance={advance} disabled={!ready||busy}/>}</>:<><h2>{current.title}</h2><p>{current.question}</p><p>{current.solving}</p></>}<p><strong>Participants:</strong> {current.members.join(", ")}</p><p>{!focused&&<><strong>Phase:</strong> {current.round?.phase||"No open round"} · </>}{current.round?current.round.kind==="RESPONSE"?"Responses":"Initial contributions":"Review or publication"}</p>
  {current.round&&<><RoundTime key={current.round.id} round={current.round} used={current.used} disabled={!ready||busy} addTime={addTime}/>{current.role==="facilitator"&&current.round.expired&&<form id="extend-round" tabIndex={-1} method="post" onSubmit={e=>phaseAction(e,"extend",{roundId:current.round!.id})}><label>Reason for extending this expired round<textarea name="reason" required maxLength={500}/></label><button disabled={!ready||busy}>Extend for seven days</button><p>Existing contributions and used turns stay in place.</p></form>}</>}
  <FindingSummary key={"findings-"+current.id} current={current}/>
  <CorrectionTrails current={current}/>
  {focused&&current.canInvite&&<div className={style.invite}>
   <strong>Invite people before anyone submits</strong>
   <p>Wait for everyone to join. The first contribution closes invitations. You can practice alone, but another participant must approve a finding.</p>
   <details><summary>Invite a participant</summary><InviteForm key={handle+":"+current.id} workshopId={current.id} handle={handle}/></details>
  </div>}
  {focused&&!current.canInvite&&current.role!=="facilitator"&&current.round?.kind==="PRIMARY"&&current.round.phase==="Define the problem"&&!current.used&&<p>Before submitting, check that everyone has joined. The first contribution closes invitations.</p>}
  <More collapse={focused} title="My private history">
  <MyHistory key={JSON.stringify([handle,current.id])} handle={handle} workshopId={current.id} snapshot={current}/>
  {!focused&&current.canInvite&&<InviteForm key={handle+":"+current.id} workshopId={current.id} handle={handle}/>}
  </More>
  {!focused&&<p>Reports and appeals here are a fictional human-review experiment. They do not provide an emergency response or real-world moderation.</p>}<h3 id="ideas" tabIndex={-1}>Ideas and responses</h3>
  <p><a href="/contribute">Find a useful contribution →</a></p>
  {focused&&current.round&&<DiscussionOverview key={"overview-"+current.round.id} phase={current.round.phase} cycleKey={current.round.cycleKey} items={current.contributions}/>}
  {current.round?.phase==="Define the problem"&&current.round.kind==="RESPONSE"&&<CommonGround key={"common-ground-"+current.round.id} cycle={current.round.cycleKey} items={current.contributions}/>}
  {current.contributions.length?<IdeaDiscussion question={current.question} key={current.id} items={current.contributions} renderOriginal={c=><article className="challenge" id={"contribution-"+c.id} key={c.id}><strong>{c.author} · {c.kind.toLowerCase()}</strong><p style={{whiteSpace:"pre-line"}}>{c.body}</p>
  {c.canView&&<WritingLabel value={c.assistance} body={c.body}/>}
  {c.canView&&!c.restricted&&researchReferences(c.body).map(path=><p key={path}><a href={path} target="_blank" rel="noreferrer">Check cited edition →</a></p>)}
  {c.canView&&!c.restricted&&<TrialLinks key={draftKey??current.id} body={c.body} editor={editor}/>}
  {isClaimType(c.claimType)&&c.claimType!=="UNCLASSIFIED"&&<p><strong>Author label:</strong> {CLAIM_TYPES[c.claimType]}</p>}{c.sourceUrl&&<p><a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">View source</a>{isSourceRole(c.sourceRole)&&<> · {SOURCE_ROLES[c.sourceRole]}</>}</p>}{c.revisions.filter(r=>r.kind==="CORRECTION").map(r=><p key={r.id}><strong>Author correction:</strong> {r.body} <small>{disclosure(r.assistance)}</small></p>)}{c.revisions.some(r=>r.kind==="EDIT")&&<details><summary>Earlier wording</summary>{c.revisions.filter(r=>r.kind==="EDIT").map(r=><div key={r.id}><p>{r.body}</p><WritingLabel value={r.assistance} body={r.body}/></div>)}</details>}{c.authorId===current.memberId&&<details><summary>{c.canEdit?"Edit before reveal":"Add a correction"}</summary><form method="post" onSubmit={e=>phaseAction(e,"revise-contribution",{contributionId:c.id})}><RevisionFields key={c.id+":"+c.canEdit+":"+c.revisions.length} edit={c.canEdit} body={c.body} assistance={c.assistance}/><button disabled={!ready||busy}>{c.canEdit?"Save revision":"Add correction"}</button></form></details>}{c.shared&&!c.restricted&&(c.sourceUrl||c.claimType==="COUNTERARGUMENT")&&<p><a href={"/contribute?view=feedback#item-"+c.id}>{c.authorId===current.memberId?"Check acknowledgements":"Acknowledge this contribution"} →</a></p>}
  <Endorsement key={JSON.stringify([c.id,c.support?.version,c.endorsement?.id])} item={c} disabled={!ready||busy}
    save={async action=>{
     setBusy(true);setNotice("");
     try{
      await post({...action,workshopId:current.id,contributionId:c.id,expectedHandle:handle});
      setNotice(action.action==="withdraw-endorsement"?"Endorsement withdrawn.":
       action.action==="keep-endorsement"?"Original endorsement kept.":action.replaceId?"Endorsement updated.":"Private endorsement saved.");
      router.refresh();
     }finally{setBusy(false)}
    }}/>
  <ModerationPanel contribution={c} current={current} disabled={!ready||busy} act={phaseAction}/></article>}/>:<p>No visible contributions yet. Initial contributions remain private until responses open.</p>}
  {!focused&&current.randomChecks&&<p>Participation checks are active. A check confirms control of an account or evaluates automation signals. It cannot establish who wrote a contribution.</p>}
  {!focused&&current.round&&current.roundCheck&&<CheckpointPanel key={current.round.id} state={current.roundCheck} workshopId={current.id} kind="ROUND" scopeId={current.round.id} disabled={!ready||busy}/>}
  {note&&<div id="incoming-research" tabIndex={-1}><ResearchPanel key={JSON.stringify([draftKey,note.code])} note={note} editor={editor}/></div>}
  <More collapse={focused&&!incoming&&!!editor} title="Optional experiments">
  {editor&&<TrialBench key={draftKey} editor={editor} incoming={incoming}/>}
  </More>
  {focused&&current.round&&!current.used&&(current.round.expired||(current.round.kind==="RESPONSE"&&!targets.length))&&body&&<div>
    <label>Saved draft (unavailable for submission)<textarea readOnly value={body}/></label>
    {draft.controls(busy)}
  </div>}
  {current.round&&(!focused||(!current.used&&!current.round.expired&&(current.round.kind!=="RESPONSE"||targets.length>0)))&&<form id="write" className={style.target} tabIndex={-1} method="post" onInvalidCapture={e=>{const details=(e.target as HTMLElement).closest("details");if(details)details.open=true}} onSubmit={submit}>
  {current.round.phase==="Define the problem"&&<p>{current.round.kind==="PRIMARY"?"What outcome would help, and what trade-off worries you? Write your own view before comparing ideas.":"Which goal might you share? Explain where you disagree or what remains unclear."}</p>}
  {focused&&<h3>{current.round.kind==="RESPONSE"?"Your reply":"Your idea"}</h3>}{current.round.kind==="RESPONSE"&&<label>Respond to<select disabled={!ready||busy||!requestId} value={reply} onChange={e=>{draft.update({reply:e.target.value})}} required>{(!assurance||targets.length!==1||!!draft.reply&&!targets.some(t=>t.id===draft.reply))&&<option value="">Choose a contribution</option>}{targets.map(c=><option key={c.id} value={c.id}>{c.author}: {c.body.slice(0,70)}</option>)}</select></label>}<More collapse={focused} title="Draft privacy and storage">{draft.controls(busy)}</More><label>Fictional contribution<textarea placeholder={focused&&!requestId?"Loading your draft…":undefined} ref={textbox} disabled={!ready||busy||!requestId} value={body} onChange={e=>{draft.update({body:e.target.value})}} maxLength={4000} rows={3} required/></label><ResearchCheck body={body} update={body=>draft.update({body})}/><More collapse={focused} title="Writing assistance, labels and sources"><DraftDisclosure value={draft.assistance} change={assistance=>draft.update({assistance})} disabled={!ready||busy||!requestId}/><label>Contribution type<select disabled={!ready||busy||!requestId} value={claimType} onChange={e=>{if(isClaimType(e.target.value)){draft.update({claimType:e.target.value})}}}>{Object.entries(CLAIM_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><p>Choose what you are doing in this turn. Asking a question or citing a source adds no endorsement.</p><label>Source URL (optional)<input disabled={!ready||busy||!requestId} type="url" value={sourceUrl} onChange={e=>{draft.update({sourceUrl:e.target.value})}} maxLength={2048}/></label>{sourceUrl.trim()&&<label>How the source relates<select disabled={!ready||busy||!requestId} value={sourceRole} onChange={e=>{const value=e.target.value;if(value===""||isSourceRole(value)){draft.update({sourceRole:value})}}}><option value="">Not specified</option>{Object.entries(SOURCE_ROLES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}{editor&&<MeasurementPicker key={draftKey} body={body} append={editor.append}/>}</More><DraftCoach draft={{body,claimType,sourceUrl,sourceRole,response:current.round.kind==="RESPONSE"}} visibleContributions={current.contributions.filter(c=>c.phase===current.round?.phase&&c.cycleKey===current.round?.cycleKey&&c.shared&&c.canView&&!c.restricted).map(c=>c.body)}/>{!current.used&&<RetryNotice pause={contributionRetry.current} action="contribution"/>}{focused&&<p>{current.canInvite&&current.members.length===1&&<strong>You’re the only participant. Submitting now closes invitations and limits this workshop to solo practice. </strong>}If a check is needed, we’ll ask when you submit.</p>}
  <button className="primary" disabled={!ready||busy||current.used||!requestId||contributionRetry.waiting}>{current.used?"Demo turn already used":focused?busy?"Please wait…":"Submit contribution":"Submit demo contribution"}</button></form>}
  {feedback&&<div ref={result} tabIndex={-1} role={feedback.success?"status":"alert"} className={style.feedback+(feedback.success?" "+style.success:"")}>{feedback.message}</div>}
  <div id="round-controls" tabIndex={-1} className={style.target}>
  {current.round&&!current.used&&(!focused||!current.round.expired)&&<button className="outline" disabled={!ready||busy||!requestId} onClick={pass}>Pass this round</button>}
  {step?.target!=="advance"&&current.role==="facilitator"&&current.round?.kind==="PRIMARY"&&<button className="outline" onClick={advance} disabled={!ready||busy||current.round.waitingForTurns}>Open responses</button>}
  </div>
  </section>
  <div id="review" tabIndex={-1}><PhasePanel current={current} disabled={!ready||busy} act={phaseAction}/></div><div id="polls" tabIndex={-1}><PollPanel key={current.id} current={current} disabled={!ready||busy} act={pollAction} retry={voteRetry.current}/></div></div>
  <aside className="account-context"><More collapse={focused} title="All seven discussion steps"><PhasePath current={current.round?.phase||pending?.phase||null} completed={completed}/></More>
  <section className="framing-card"><h3>Before we begin</h3><div><small>WHAT ARE WE SOLVING?</small><p>{current.solving}</p></div><div><small>WHAT DO WE NEED TO KNOW?</small><p>{current.needToKnow}</p></div><div><small>WHAT DOES SUCCESS LOOK LIKE?</small><p>{current.success}</p></div></section></aside></div>}
 </main>;
}
