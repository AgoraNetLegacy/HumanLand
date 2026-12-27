"use client";
import {NextAction} from "../components/next-action";
import {useState} from "react";
import type {Activity} from "@/lib/inbox";
import {topics} from "@/lib/circle-topics.mjs";
import {LocalTime} from "../components/local-time";
import {FindingControls,useControls} from "./controls";
import s from "./inbox.module.css";

const tabs=[["updates","Updates"],["reviews","Correction reviews"],["following","Following"],["saved","Reading list"],["manage","Subscriptions"]];
const labels={endorsement:"Endorsement review",collaboration:"Project",turn:"Your turn",invitation:"Invitation",question:"Question",circle:"New circle",finding:"Finding"};

export default function Inbox({handle,activity,view,selected}:{handle:string;activity:Activity;view?:string;selected?:string}){
  const current=tabs.some(([key])=>key===view)?view:"updates";
  const [unreadOnly,setUnreadOnly]=useState(false);
  const {act,disabled,status}=useControls(handle);
  const {inbox,unread,following,records,saved,circles}=activity;
  const shown=inbox.filter(n=>!unreadOnly||!n.read);
  const saves=records.filter(r=>r.saved);
  const subscriptions=records.filter(r=>r.following);
  const joined=circles;
  const pending=(n:Activity["inbox"][number])=>n.kind==="turn"||n.kind==="invitation"||n.kind==="collaboration";
  const next=shown.find(n=>!n.read&&pending(n));
  function notices(rows:Activity["inbox"],heading:string){
    if(!rows.length)return null;
    return <section aria-label={heading}>
      <h2>{heading}</h2>
      {rows.map(n=><article className={s.row} key={n.key} data-read={n.read}>
        <div className={s.meta}><strong>{!n.read&&<span>Unread · </span>}{labels[n.kind]}</strong>
          <span>{n.kind==="turn"?"Due ":(n.kind==="invitation"||n.kind==="collaboration")?"Expires by ":""}<LocalTime iso={n.date}/></span>
        </div>
        <h3><a href={n.href}>{n.title}</a></h3>
        <p>{n.label}</p>
        <div className={s.buttons}>
          <button disabled={disabled} onClick={()=>act(n.read?"unread":"read",n.key,n.read?"Marked unread.":"Marked read.")}>{n.read?"Mark unread":"Mark read"}</button>
          <button disabled={disabled} onClick={()=>act("clear",n.key,"Cleared from Updates. The original item is unchanged.")}>Clear notice</button>
        </div>
      </article>)}
    </section>;
  }
  const recordRow=(r:Activity["records"][number])=><article className={s.row} key={r.id}>
    <div className={s.meta}>Finding · Version {r.version}{r.underReview?" · Under review":""}{r.muted?" · Muted":""}</div>
    <h3><a href={"/public-record/"+encodeURIComponent(r.id)}>{r.title}</a></h3>
    <FindingControls item={r} handle={handle}/>
  </article>;
  return <div className={s.wrap}>
    <div className={s.top}>
      <div><h1>Inbox</h1><p>Private to your account · {handle}</p></div>
      <a className={s.refresh} href={"/inbox?view="+current}>↻ Refresh</a>
    </div>
    <nav aria-label="Inbox sections" className={s.tabs}>
      {tabs.map(([key,title])=><a key={key} href={"/inbox?view="+key} aria-current={current===key?"page":undefined}>
        {title}{key==="updates"&&<span>{unread}</span>}
      </a>)}
    </nav>
    {status}
    <div className={s.layout}>
      <div>
        {current==="updates"&&<>
          <div className={s.filter}>
            <strong>{unread} unread</strong>
            <label><input type="checkbox" checked={unreadOnly} onChange={e=>setUnreadOnly(e.target.checked)}/> Unread only</label>
          </div>
          {next&&<NextAction title={next.title} description={next.label} href={next.href}
            label={next.kind==="invitation"?"View invitation":next.kind==="turn"?"View turn":"View project"}/>}
          {notices(shown.filter(pending),"Coming up")}
          {notices(shown.filter(n=>!pending(n)),"Latest updates")}
          {!shown.length&&<section className={s.blank}>
            <h2>{unreadOnly?"You’re caught up":"No updates yet"}</h2>
            {unreadOnly&&inbox.length>0?<button className="outline" onClick={()=>setUnreadOnly(false)}>Show all updates</button>:<>
              <p>Follow topics for new circles or follow a finding for corrections.</p>
              <a href="/inbox?view=manage">Choose subscriptions →</a>
            </>}
          </section>}
        </>}
        {current==="reviews"&&<section>
          <h2>Correction reviews</h2>
          <p>Follow a public finding from your workshop to review future corrections. Clearing an update leaves its review here while it remains current.</p>
          {activity.reviews.map(r=><article key={r.key} className={s.row}>
            <strong>{r.answered?"Assessment recorded":"Awaiting your review"}</strong>
            <h3><a href={r.href}>{r.label}</a></h3><p>{r.title}</p>
          </article>)}
          {!activity.reviews.length&&<p>No current reviews.</p>}
        </section>}
        {current==="following"&&<section>
          <h2>Following</h2>
          <p>Current questions, topic discoveries and published updates, newest first.</p>
          {following.map(n=><article className={s.row} key={n.key}>
            <div className={s.meta}><strong>{n.label}</strong><LocalTime iso={n.date}/></div>
            <h3><a href={n.href}>{n.title}</a></h3>
          </article>)}
          {!following.length&&<div className={s.blank}><p>No current items from your subscriptions.</p><a href="/inbox?view=manage">Choose topics and circles →</a></div>}
        </section>}
        {current==="saved"&&<section>
          <h2>Reading list</h2>
          <p>Saving a finding or circle doesn’t subscribe you to updates.</p>
          {saves.map(recordRow)}
          {saved.map(c=><article className={s.row} key={c.id}>
            <div className={s.meta}>Saved circle · {c.topic}</div>
            <h3><a href={"/circles?c="+encodeURIComponent(c.id)}>{c.name}</a></h3>
          </article>)}
          {!saves.length&&!saved.length&&<div className={s.blank}><p>Your reading list is empty.</p><a href="/circles">Explore circles →</a></div>}
          <p><a href="/#discussions">Browse published findings →</a></p>
        </section>}
        {current==="manage"&&<>
          <section className={s.card}>
            <h2>Topics</h2>
            <p>See circles about a topic in Following and get a notice when a new circle opens. Joining and following a question board are separate choices.</p>
            {topics.map(topic=>{
              const watch=activity.topics.find(t=>t.topic===topic);
              return <div className={s.topic} key={topic}>
                <strong>{topic}{watch?.muted?" · Muted":""}</strong>
                <div className={s.buttons}>
                  {watch&&<button disabled={disabled} aria-label={(watch.muted?"Resume ":"Mute ")+topic}
                    onClick={()=>act(watch.muted?"resume-topic":"mute-topic",topic,watch.muted?"Topic resumed.":"Topic muted.")}>{watch.muted?"Resume":"Mute"}</button>}
                  <button disabled={disabled} aria-label={(watch?"Unfollow ":"Follow ")+topic} aria-pressed={!!watch}
                    onClick={()=>act(watch?"drop-topic":"watch-topic",topic,watch?"Unfollowed "+topic+".":"Following "+topic+".")}>{watch?"Unfollow":"Follow"}</button>
                </div>
              </div>;
            })}
          </section>
          <section className={s.card}>
            <h2>Circles</h2>
            <p>Open a circle to follow its questions, mute it or unfollow.</p>
            {joined.map(c=><p key={c.id}><a href={"/circles?c="+encodeURIComponent(c.id)}>{c.name} →</a></p>)}
            <a href="/circles">Browse circles →</a>
          </section>
          <h2>Published findings</h2>
          {subscriptions.filter(r=>r.id!==selected).map(recordRow)}
          {!subscriptions.length&&<div className={s.blank}><p>You aren’t following any findings yet.</p><a href="/#discussions">Find a published record →</a></div>}
        </>}
      </div>
      <aside className={s.aside}>
        <div className={s.guide}>
          <span className={s.eyebrow}>Your subscriptions</span>
          <h2>What you follow</h2>
          <dl>{[["Topics",activity.topics.length],["Circles",joined.length],["Findings",subscriptions.length]].map(([label,count])=>
            <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
          <a href="/inbox?view=manage">Manage subscriptions →</a>
        </div>
        <div className={s.note}>
          <h3>How updates work</h3>
          <p>Refresh to check for changes. Clearing a notice leaves the invitation, turn or article in place.</p>
          <p>Muted topics and findings stay quiet until you resume. Missed alerts won’t be replayed.</p>
          <a href="/account-workshops">View all workshop tasks →</a>
        </div>
      </aside>
    </div>
  </div>;
}
