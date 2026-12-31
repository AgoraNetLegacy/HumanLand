"use client";
import {useRouter} from "next/navigation";
import type {ProjectEditor} from "@/lib/institution-projects";
import {introLimits as limits,reportReasons} from "@/lib/project-limits";
import {LocalTime} from "../components/local-time";
import s from "./projects.module.css";

type Space=NonNullable<ProjectEditor["introductions"]>;
type Send=(action:string,extra?:Record<string,unknown>)=>void;

export function Introductions({space,send}:{space:Space;send:Send}){
  const router=useRouter();
  const {key,peers}=space;
  return <section className={s.card} id="introductions" aria-labelledby="introductions-title">
    <small>Optional · This project version only</small>
    <h2 id="introductions-title">Volunteer introductions</h2>
    <p>Other volunteers who opt in can see your handle here and request a conversation. Both people must agree before either can write. A new version turns introductions off.</p>
    {!key?<button className={s.primary} onClick={()=>send("intro-enable",{key:null})}>Allow introductions</button>:<>
      <p>Requests expire after {limits.days} days, including any time spent talking. You can send {limits.outgoing} requests and receive up to {limits.incoming} per 24 hours. A pair can have one request every {limits.days} days across projects.</p>
      <div className={s.actions}>
        <button onClick={()=>router.refresh()}>Refresh introductions</button>
        <details><summary>Turn off introductions</summary>
          <p>End every conversation for this project and erase the notes. Your volunteer offer stays active.</p>
          <button onClick={()=>send("intro-disable",{key})}>Turn off and erase notes</button>
        </details>
      </div>
      <p>Blocking ends conversations between you across all projects. Manage blocks in <a href="/circles">Circles</a>. Only fictional details belong here. The local operator can inspect stored data.</p>
      {!peers.length&&<p className={s.source}>No other volunteers are available here yet. Check back in your private Inbox.</p>}
      {peers.map(peer=>{
        const {status,notes,handle,exchangeId}=peer;
        const otherNotes=notes.filter(n=>!n.mine);
        const payload={key,peerKey:peer.key,exchangeId};
        const act=(action:string,extra?:Record<string,unknown>)=>send("intro-"+action,{...payload,...extra});
        return <article key={peer.key+status+(exchangeId??"")} className={s.thread} aria-label={"Introduction with "+handle}>
          <h3>{handle}</h3>
          {peer.expires&&<p>{status==="cooldown"?"Unavailable until":"Expires"} <LocalTime iso={peer.expires}/></p>}
          {status==="available"&&<button onClick={()=>act("request")}>Request introduction</button>}
          {status==="requested"&&<>
            <p>Request sent. You’ll only hear back if they accept.</p>
            <button onClick={()=>act("end")}>Cancel request</button>
          </>}
          {status==="incoming"&&<>
            <p>Would you like to compare project notes with {handle}? Declining sends no notification.</p>
            <div className={s.actions}>
              <button className={s.primary} onClick={()=>act("accept")}>Accept introduction</button>
              <button onClick={()=>act("decline")}>Decline quietly</button>
            </div>
          </>}
          {status==="open"&&<>
            <p>Conversation open · {notes.length} of {limits.turns} turns. Take turns comparing the evidence, safeguards or results. Notes stay between the two accounts in this demo.</p>
            <ol className={s.notes} aria-label="Project notes">
              {notes.map(n=><li key={n.position} data-mine={n.mine}>
                <strong>{n.position} · {n.mine?"You":handle}</strong><p>{n.body}</p>
              </li>)}
            </ol>
            {notes.length>=limits.turns?<p>All turns used. Continue the work through a reviewed project update.</p>:
              notes.at(-1)?.mine?<p>Waiting for the other volunteer’s turn.</p>:
              <form key={notes.length} method="post" autoComplete="off" onSubmit={e=>{
                e.preventDefault();
                act("note",{position:notes.length+1,body:new FormData(e.currentTarget).get("body")});
              }}>
                <label>Project note for {handle}<textarea required rows={3} name="body" maxLength={limits.characters}
                  placeholder="What evidence would change our plan?"/></label>
                <p>Up to {limits.characters} characters. Keep names, contacts, votes and private workshop text out.</p>
                <button className={s.primary}>Send project note</button>
              </form>}
            <details><summary>End conversation</summary>
              <p>Both volunteers lose access. Reported excerpts have separate retention.</p>
              <button onClick={()=>act("end")}>End and erase notes</button>
            </details>
          </>}
          {(status==="incoming"||status==="open")&&<details>
            <summary>Report and block</summary>
            <form method="post" onSubmit={e=>{
              e.preventDefault();
              const data=new FormData(e.currentTarget),position=data.get("position");
              act("report",{reason:data.get("reason"),position:position?Number(position):undefined});
            }}>
              <label>Reason for reporting<select name="reason" required defaultValue="">
                <option value="" disabled>Choose a reason</option>
                {Object.entries(reportReasons).map(([value,label])=><option key={value} value={value}>{label}</option>)}
              </select></label>
              {otherNotes.length>0&&<label>Attach one note from {handle}<select name="position">
                <option value="">No excerpt</option>
                {otherNotes.map(n=><option key={n.position} value={n.position}>Note {n.position} · {n.body.slice(0,45)}</option>)}
              </select></label>}
              <p>This blocks {handle} and erases the conversations. The local operator can review their membership reference, the reason and any selected excerpt for up to {limits.reportDays} days. No outside service receives a report.</p>
              <button>Submit report and block</button>
            </form>
          </details>}
          <details><summary>Block volunteer</summary>
            <p>Ends all conversations and pending invitations between you. You can unblock in Circles. Deleted notes stay deleted.</p>
            <button onClick={()=>act("block")}>Block {handle}</button>
          </details>
        </article>;
      })}
    </>}
  </section>;
}
