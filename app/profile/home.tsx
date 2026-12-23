import {examples} from "@/lib/circle-topics.mjs";
import type {MemberHome} from "@/lib/member-profile";
import {Avatar} from "./avatar";
import {Cards} from "../circles/cards";
import {LocalTime} from "../components/local-time";
import s from "./member.module.css";

export default function PersonalHome({me}:{me:MemberHome}) {
  const {profile,handle,turn,circles}=me;
  const saved=circles.filter(c=>c.saved);
  const joined=circles.filter(c=>c.joined);
  const fresh=examples.filter(c=>!me.muted.includes(c.id)&&!circles.some(l=>l.id===c.id));
  const matches=fresh.filter(c=>profile.interests.includes(c.topic));
  const featured=[...circles,...matches,...fresh.filter(c=>!matches.includes(c))].slice(0,3);
  return <section className={s.personal}>
    <div className={s.banner}>
      <div className={s.greeting}>
        <Avatar name={profile.avatar} handle={handle} size={77}/>
        <div><span className={s.kicker}>Your private home</span><h1>Welcome back, {handle}</h1>
          <a href="/profile">Edit my profile →</a></div>
      </div>
      <div className={s.turn}>
        <span className={s.kicker}>{turn?"Your next turn":"Start a discussion"}</span>
        {turn?<><h2>{turn.title}</h2>
          <p>{turn.phase} · {turn.kind==="RESPONSE"?"Response":"Initial contribution"} · Due <LocalTime iso={turn.due}/></p>
          <a href={"/account-workshops?w="+encodeURIComponent(turn.id)}>Continue workshop →</a></>:
          <><h2>No open turns right now</h2><p>Check for reviews, polls and other reminders in your workshops.</p>
          <a href="/account-workshops">My workshops →</a></>}
      </div>
    </div>
    {me.invitationCount>0&&<a className={s.invites} href="/account-workshops#invitations">
      <span>Workshop invitations · {me.invitationCount}</span><span>Review invitations →</span>
    </a>}
    {me.followingCount>0&&<section className={s.following}>
      <div className={s.header}><h2>Following</h2><a href="/circles?view=Following">Manage circles →</a></div>
      <p>Latest questions from others in the circles you follow, newest first.</p>
      {me.feed.length?me.feed.map(row=><article key={row.circle.id+":"+row.author}>
        <span>{row.circle.name} · {row.author} · <LocalTime iso={row.posted}/></span>
        <h3><a href={"/circles?c="+encodeURIComponent(row.circle.id)}>{row.text}</a></h3>
      </article>):<p>No shared questions to show yet.</p>}
    </section>}
    <div className={s.header}><h2>{circles.length?"Your circles and suggestions":matches.length?"Based on your interests":"Find your circle"}</h2>
      <a href="/circles">See all circles →</a></div>
    <div className={s.links}>
      <a href="/circles?view=Saved">Private saves · {saved.length}</a>
      <a href="/circles?view=Joined">Joined · {joined.length}</a>
      {matches.length>0&&circles.length<3&&<span>Suggested from your interests in {matches.slice(0,3-circles.length).map(c=>c.topic).join(", ")}</span>}
    </div>
    <Cards items={featured}/>
  </section>;
}
