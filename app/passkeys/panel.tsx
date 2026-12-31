"use client";
import {NextAction} from "../components/next-action";
import {returnCircle} from "@/lib/profile-fields";
import styles from "../profile/member.module.css";
import { useEffect,useState } from "react";
import { clearAccountDrafts } from "@/lib/workshop-drafts";
import { useRouter } from "next/navigation";
import { startRegistration,startAuthentication } from "@simplewebauthn/browser";
type Reconciliation={witness:{observed:number|null}|null;held:boolean;issued:number;redeemed:number;revoked:number;expired:number;available:number;closed:number;cohort:{capacity:number|null;closed:boolean}|null;memberships:number;revokedMemberships:number;discrepancies:number};
export default function PasskeyLab({signInOnly,session,reconciliation,turn,cohort,guided,circleId}:{signInOnly:boolean;guided:boolean;circleId?:string;cohort:{capacity:number|null;closed:boolean}|null;session:{handle:string;labMembership:"ACTIVE"|"REVOKED"|null}|null;reconciliation:Reconciliation|null;turn:{body:string}|null}){
 const circle=returnCircle(circleId);
 const returning=signInOnly&&!session;
 const [registered,setRegistered]=useState(false);
 const router=useRouter();const [ready,setReady]=useState(false);const [handle,setHandle]=useState("");const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);const [code,setCode]=useState("");const [issued,setIssued]=useState("");const [recovery,setRecovery]=useState("");const [recoveryInput,setRecoveryInput]=useState("");const [turnBody,setTurnBody]=useState("");const [turnRequestId,setTurnRequestId]=useState("");
 useEffect(()=>{setReady(true)},[]);
 useEffect(()=>{setTurnBody("");setTurnRequestId(crypto.randomUUID())},[session?.handle]);
 async function post(body:object){const r=await fetch("/api/demo/passkey",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw new Error(data.error||"The request could not be completed.");return data}
 async function register(){setBusy(true);setNotice("");try{const {options}=await post({action:"register-start",handle,code:code.trim()});const response=await startRegistration({optionsJSON:options});await post({action:"register-finish",response});setCode("");setRegistered(true);setNotice("Passkey registered. You can now sign in using this demo handle.");}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function login(){setBusy(true);setNotice("");try{const {options}=await post({action:"login-start",handle});const response=await startAuthentication({optionsJSON:options});await post({action:"login-finish",response});setNotice("Signed in to the local passkey lab.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function logout(){setBusy(true);setNotice("");try{await post({action:"logout"});if(session)try{clearAccountDrafts(sessionStorage,session.handle)}catch{}setIssued("");setCode("");setRecovery("");setRecoveryInput("");router.refresh();setNotice("Signed out of the local passkey lab.")}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function issueRecovery(){setBusy(true);setNotice("");try{const result=await post({action:"issue-recovery"});setRecovery(result.code);setNotice("A fictional recovery code was created. Any previous code was invalidated.")}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function recover(e:React.FormEvent){e.preventDefault();setBusy(true);setNotice("");try{const {options}=await post({action:"recovery-start",handle,code:recoveryInput.trim()});const response=await startRegistration({optionsJSON:options});await post({action:"recovery-finish",response});setRecoveryInput("");setNotice("Demo passkey replaced. Existing lab sessions were signed out. Sign in with the replacement passkey.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function attest(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  const observed=e.currentTarget.querySelector<HTMLInputElement>("[name=observed]")!.valueAsNumber;
  setBusy(true);setNotice("");
  try{
   await post({action:"witness-count",observed});
   setNotice("Your fictional count was recorded.");
   router.refresh();
  }catch(e){setNotice((e as Error).message)}
  finally{setBusy(false)}
 }
 async function issue(){setBusy(true);setNotice("");try{const result=await post({action:"issue-invite"});setIssued(result.code);setNotice("A fictional invitation was created.")}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function revoke(){setBusy(true);setNotice("");try{await post({action:"revoke-invite",code:issued});setIssued("");setNotice("Fictional invitation revoked.")}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 // The session effect initializes a fresh request ID and clears the old draft.
 // Do not accept typing before that reset or while a submission is pending.
 const turnDisabled=!ready||busy||!turnRequestId;
 async function submitTurn(e:React.FormEvent){e.preventDefault();if(turnDisabled||!turnBody.trim())return;setBusy(true);setNotice("");try{const result=await post({action:"submit-turn",body:turnBody,requestId:turnRequestId});setNotice(result.replayed?"This fictional turn was already recorded.":"Fictional turn recorded.");setTurnBody("");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function revokeMembership(){setBusy(true);setNotice("");try{await post({action:"revoke-membership"});setNotice("Demo membership revoked. The record remains to prevent automatic re-enrollment.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function redeem(e:React.FormEvent){e.preventDefault();setBusy(true);setNotice("");try{const result=await post({action:"redeem-invite",code:code.trim()});setCode("");setNotice(result.replayed?"This demo invitation was already redeemed by this account.":"Demo membership created. This is not human verification.");router.refresh()}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 async function activate(){
  if(!session)return;
  setBusy(true);setNotice("");
  try{
    await post({action:"activate-demo",handle:session.handle});
    window.location.assign("/profile?start=1"+(circle?"&circle="+circle.id:""));
  }catch(e){setNotice((e as Error).message);setBusy(false)}
 }
 if(guided&&!cohort&&session?.labMembership!=="REVOKED")return <main className={"content product-content "+styles.welcome}>
  <div className={styles.intro}>
    <img alt="" src="/flower-of-life.svg" width="70" height="70"/>
    <p className={styles.kicker}>Local demo · {returning?"Account access":session?"Step 2 of 3":"Step 1 of 3"}</p>
    <h1>{returning?"Sign in to HumanLand":circle?"Explore "+circle.name:"Join HumanLand"}</h1>
    <p>{returning?"Enter the handle you registered, then approve the passkey prompt on your device.":circle?circle.starter:"Choose a question, investigate the evidence and help design a better institution."}</p>
  </div>
  <section className={styles.card}>
   {session?<><h2>Activate your demo membership</h2>
    <p>Signed in as <strong>{session.handle}</strong>. This creates and redeems one fictional invitation for you. It grants access to Circles and private workshop creation.</p>
    <button className={styles.primary} disabled={!ready||busy} onClick={activate}>Activate demo membership →</button>
    <button className={styles.quiet} disabled={busy} onClick={logout}>Sign out</button>
   </>:<>
    <h2>{returning?"Use your existing passkey":registered?"Confirm your new passkey":"Choose a fictional handle"}</h2>
    <label className={styles.field}>Fictional handle<input value={handle} autoComplete="username webauthn" placeholder="cedar_demo" maxLength={24} disabled={!ready||busy} onChange={e=>{setHandle(e.target.value);setRegistered(false);setNotice("")}}/></label>
    {!returning&&<p>Use 3–24 lowercase letters, numbers, underscores or hyphens. Remember this handle for sign-in. Your device will ask you to save a passkey and then confirm it.</p>}
    {!returning&&!registered&&<button className={styles.primary} disabled={!ready||busy||!handle.trim()} onClick={register}>Create account with a passkey</button>}
    <button className={registered||returning?styles.primary:styles.quiet} disabled={!ready||busy||!handle.trim()} onClick={login}>{registered?"Confirm and sign in →":"Sign in with existing passkey"}</button>
   </>}
   {returning&&<p>New here? <a href="/passkeys?start=1">Create account →</a></p>}
   <p role="status">{busy?"Working…":notice}</p>
   <p className={styles.help}>Use fictional details only. Passkeys confirm account control. They cannot establish a unique person.</p>
   <p><a href="/help?topic=HLC-04">Trouble signing in?</a></p>
   <a href="/passkeys">Membership settings and recovery</a>
  </section>
 </main>;
 return <main data-membership="ready" className="content product-content membership-content"><div className="page-intro"><h1>Membership</h1><p>Try pseudonymous access to HumanLand without a legal name, email, phone number or government ID.</p></div>
 <div className="preview-status"><span className="preview-dot"/><div><strong>Fictional onboarding only</strong><p>Passkey access and invitations are implemented; unique-human verification is not. Use a fictional handle, not real information.</p></div><a href="/verify#rules">Read participation rules →</a></div>
 <ol className="onboarding-steps" aria-label="Membership progress"><li className={session?"complete":"current"}><span>1</span><div><strong>Account access</strong><small>{session?"Signed in":"Create a passkey or sign in"}</small></div></li><li className={session?.labMembership==="ACTIVE"?"complete":session?"current":""}><span>2</span><div><strong>Demo membership</strong><small>{session?.labMembership==="ACTIVE"?"Active fictional membership":session?.labMembership==="REVOKED"?"Membership revoked":"Use a demo invitation"}</small></div></li><li className={session?.labMembership==="ACTIVE"?"current":""}><span>3</span><div><strong>Participate</strong><small>Open your private workshops</small></div></li></ol>
 {notice&&<p role="status" className="notice">{notice}</p>}
 {!session?.labMembership&&!cohort&&<NextAction
   title={session?"Activate your membership":"Join with a fictional handle"}
   description={session?"Use a demo invitation to unlock private workshops.":"New here? Follow the short setup. If you already have a passkey, use the sign-in form below."}
   href="/passkeys?start=1" label={session?"Continue account setup":"Guided account setup"}/>}
 {session?.labMembership==="ACTIVE"&&<p><a className="directory-link" href="/profile">Edit my profile →</a></p>}
 {session?<><section className="review-box"><p>Signed in to this lab as <strong>{session.handle}</strong>.</p><button className="outline" disabled={!ready||busy} onClick={logout}>Sign out</button></section>{session.labMembership==="ACTIVE"&&<section className="membership-next"><div><h2>You're ready to try a workshop.</h2><p>Access is based on a fictional membership, not proof of humanity.</p></div><a className="primary button-link" href="/account-workshops">Open the account-backed workshop experiment →</a></section>}
 {reconciliation?.witness?<section className="review-box">
  <h2>Witness attendance</h2>
  <p>Count fictional attendees only. Exclude both witnesses. Only your own count appears here. The database operator can see both reports. A witness account cannot take a participant slot.</p>
  {reconciliation.witness.observed!==null?<p role="status">Your submitted count: {reconciliation.witness.observed}</p>:
   reconciliation.cohort?.closed?<p>Witness review is closed.</p>:
   <form method="post" onSubmit={attest} key={session.handle}>
    <label>Attendees you counted<input type="number" name="observed" required min={0} max={100} step={1} aria-describedby="count-limit" autoComplete="off"/></label>
    <p id="count-limit">Check your count carefully. It cannot be edited. If the counts disagree, invitations stay on hold.</p>
    <button className="primary" disabled={!ready||busy}>Submit final count</button>
   </form>}
 </section>:reconciliation?.held?<section className="review-box"><h2>Fictional enrollment</h2><p>{reconciliation.cohort?.closed?"Enrollment is closed.":"Invitations are on hold for witness review."}</p></section>:
 <section className="review-box"><h2>Fictional invitation</h2>{reconciliation?.cohort?<><p><strong>Bounded fictional cohort:</strong> {reconciliation.cohort.capacity} numbered slots; enrollment {reconciliation.cohort.closed?"closed":"open"}. Self-issued invitations are disabled.</p><p>Obtain a one-time demo code from the local organizer. A fixed allocation limits seats, not the number of real people.</p></>:<><p>Any signed-in lab account can generate an invitation here. This is a test control, not an organizer verification or proof that an attendee is unique.</p><button className="outline" disabled={!ready||busy} onClick={issue}>Generate demo invitation</button>{issued&&<><p>Your one-time demo invitation: <code>{issued}</code>. Copy it now; it cannot be displayed again.</p><button className="outline" disabled={!ready||busy} onClick={revoke}>Revoke this demo invitation</button></>}</>}<p>Lab membership: <strong>{session.labMembership==="ACTIVE"?"Demo membership active":session.labMembership==="REVOKED"?"Demo membership revoked":"No demo membership"}</strong></p>{session.labMembership==="ACTIVE"&&<button className="outline" disabled={!ready||busy} onClick={revokeMembership}>Revoke my demo membership</button>}{!session.labMembership&&(reconciliation?.cohort?.closed?<p>Fictional cohort enrollment is closed.</p>:<form onSubmit={redeem}><label>Demo invitation <input value={code} onChange={e=>setCode(e.target.value)} autoComplete="off" required/></label>{" "}<button className="primary" disabled={!ready||busy}>Redeem demo invitation</button></form>)}</section>}
 <section className="review-box"><h2>Demo recovery</h2><p>A recovery code can replace your demo passkey and signs out existing sessions. Anyone holding the code and handle could use it. This local experiment is not ready for real accounts.</p><button className="outline" disabled={!ready||busy} onClick={issueRecovery}>Create demo recovery code</button>{recovery&&<p>Demo recovery code: <code data-recovery-code>{recovery}</code>. Copy it now; it cannot be displayed again. It expires in 30 days.</p>}</section>{session.labMembership==="ACTIVE"&&<section className="review-box"><h2>One fictional speaking turn</h2><p>This is a separate local round. The server allows one contribution per demo membership. It does not establish one turn per real person and is not the main workshop.</p>{turn?<p>Your fictional contribution: {turn.body}</p>:<form onSubmit={submitTurn}><label>Fictional contribution<textarea disabled={turnDisabled} autoComplete="off" value={turnBody} onChange={e=>setTurnBody(e.target.value)} maxLength={1000} rows={3} required/></label><button className="primary" disabled={turnDisabled||!turnBody.trim()}>Use demo turn</button></form>}</section>}{reconciliation&&<section className="review-box"><h2>Fictional admission counts</h2><p>These counts are generated from local test data. They do not establish how many people attended or whether the operator issued invitations honestly.</p><ul><li>Issued: {reconciliation.issued}</li><li>Redeemed: {reconciliation.redeemed}</li><li>Revoked before use: {reconciliation.revoked}</li><li>Expired without use: {reconciliation.expired}</li><li>Available: {reconciliation.available}</li>{reconciliation.cohort&&<li>Closed unused slots: {reconciliation.closed}</li>}<li>Demo memberships: {reconciliation.memberships} ({reconciliation.revokedMemberships} revoked)</li></ul><p>{reconciliation.discrepancies?`Discrepancies requiring review: ${reconciliation.discrepancies}`:"No database discrepancies detected in these demo counts."}</p></section>}</>:<section className="review-box"><label>Fictional handle <input value={handle} onChange={e=>setHandle(e.target.value)} placeholder="cedar_demo" autoComplete="username webauthn"/></label><p>Use 3–24 lowercase letters, digits, underscores or hyphens.</p>{cohort&&<><p><strong>Bounded fictional enrollment:</strong> {cohort.capacity!==null&&<>{cohort.capacity} numbered slots. </>}{cohort.closed?"Enrollment is closed; existing accounts can still sign in.":cohort.capacity===null?"Enrollment is on hold for witness review. Assigned witnesses can sign in.":"New accounts require an organizer-issued code, consumed when registration succeeds."}</p>{!cohort.closed&&cohort.capacity!==null&&<label>Enrollment invitation <input value={code} onChange={e=>setCode(e.target.value)} autoComplete="off"/></label>}</>}<button className="primary" disabled={!ready||busy||!!cohort?.closed||(!!cohort&&(cohort.capacity===null||!code.trim()))} onClick={register}>Create demo passkey</button>{" "}<button className="outline" disabled={!ready||busy} onClick={login}>Sign in with demo passkey</button><details><summary>Replace a lost demo passkey</summary><form onSubmit={recover}><p>Enter the fictional handle above and its demo recovery code. Recovery consumes the code and signs out existing lab sessions.</p><label>Demo recovery code <input value={recoveryInput} onChange={e=>setRecoveryInput(e.target.value)} autoComplete="off" required/></label>{" "}<button className="outline" disabled={!ready||busy}>Replace demo passkey</button></form></details></section>}<p className="directory-privacy">Real recovery, accessibility, abuse prevention and independent human admission still need evaluation.</p></main>;
}
