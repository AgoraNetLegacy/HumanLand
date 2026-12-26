import {findIssue} from "@/lib/issues/library";
import type {MemberHome} from "@/lib/member-profile";
import {Avatar} from "./avatar";
import type {ReactNode} from "react";
import {LocalTime} from "../components/local-time";
import s from "./member.module.css";

export default function PersonalHome({me,children}:{me:MemberHome;children:ReactNode}) {
  const {profile,handle,turn}=me;
  return <section className={s.personal}>
    <div className={s.banner}>
      <div className={s.greeting}>
        <Avatar name={profile.avatar} handle={handle} size={77}/>
        <div><span className={s.kicker}>Your private home</span><h1>Welcome, {handle}</h1>
          <a href="/profile">Edit my profile →</a></div>
      </div>
      <div className={s.turn}>
        <span className={s.kicker}>{turn?"Your next turn":me.invitationCount?"Your next step":"Start a discussion"}</span>
        {turn?<><h2>{turn.title}</h2>
          <p>{turn.phase} · {turn.kind==="RESPONSE"?"Response":"Initial contribution"} · Due <LocalTime iso={turn.due}/></p>
          <a href={"/account-workshops?w="+encodeURIComponent(turn.id)}>Continue workshop →</a></>:
          me.invitationCount?<><h2>Workshop invitations</h2><p>See who invited you and decide whether to join.</p>
          <a href="/account-workshops#invitations">Review invitations →</a></>:
          <><h2>Open a workshop</h2><p>Start a discussion or check your polls and reviews.</p>
          <a href="/account-workshops">My workshops →</a></>}
      </div>
    </div>
    <nav className={s.shortcuts} aria-label="Private activity">
      <a href="/inbox"><strong>Inbox</strong><span>{me.unread} unread</span></a>
      <a href="/inbox?view=saved"><strong>Reading list</strong><span>Saved circles and findings</span></a>
      <a href="/inbox?view=manage"><strong>Follow topics</strong><span>Choose what you see</span></a>
    </nav>
    {turn&&me.invitationCount>0&&<a className={s.invites} href="/account-workshops#invitations">
      <span>Workshop invitations · {me.invitationCount}</span><span>Review invitations →</span>
    </a>}
    {me.explore.reviewIds.length>0&&<nav aria-label="Private correction reviews" className={s.assignments}>
      <strong>My correction reviews</strong>
      {me.explore.reviewIds.map(id=><a key={id} href={"/challenges/"+id+"/review"}>Review {findIssue(id)?.topic} →</a>)}
    </nav>}
    {children}
    {me.hasSubscriptions&&<section className={s.following}>
      <div className={s.header}><h2>Following</h2><a href="/inbox?view=following">See all updates →</a></div>
      <p>Questions, circles and published findings you follow, newest first.</p>
      {me.stream.length?me.stream.map(row=><article key={row.key}>
        <span>{row.label} · <LocalTime iso={row.date}/></span>
        <h3><a href={row.href}>{row.title}</a></h3>
      </article>):<p>No shared updates to show yet.</p>}
    </section>}
  </section>;
}
