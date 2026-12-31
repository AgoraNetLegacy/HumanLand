"use client";

import {useRef} from "react";
import Valley from "./valley";
import s from "./landing.module.css";

export default function Landing({preview,logo}:{preview:boolean;logo:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const explore=preview?"#/explore":"/";
  const tour=preview?"#tour":"/help?tour=1";
  const actions=<div className={s.actions}>
    <a className={s.primary} href={explore}>Explore HumanLand <span aria-hidden="true">→</span></a>
    {preview?<button type="button" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
      <svg aria-hidden="true" width="15" height="17" viewBox="0 0 16 18" stroke="currentColor" fill="none" strokeWidth="1.6">
        <rect x="2" y="8" width="12" height="9" rx="2"/><path d="M4 8V5a4 4 0 0 1 8 0v3M8 11v3"/>
      </svg>
      Create an account
    </button>:<a href="/passkeys?start=1">Create an account</a>}
  </div>;
  return <main className={s.landing}>
    <div className={s.sky}>
      <header className={s.header}>
        <a className={s.brand} href={preview?"#welcome":"/welcome"}>
          <img src={logo} alt="" width="46" height="46"/>
          <span>Human<b>Land</b><small>The human commons</small></span>
        </a>
        <nav aria-label="Main">
          <a href="#vision">Our vision</a>
          <a href={tour}>Quick tour</a>
          <a href={explore}>Explore <span aria-hidden="true">↗</span></a>
        </nav>
      </header>
      <div className={s.hero} role="region" aria-label="Welcome" id="welcome" tabIndex={-1}>
        <div className={s.art}><Valley logo={logo}/></div>
        <div className={s.intro}>
          <div className={s.eyebrow}>Welcome to HumanLand</div>
          <h1>A public square<br/>for <em>humans alone.</em></h1>
          <p>HumanLand is a free, open-source social media platform where people can question the rules we live by and shape what comes next.</p>
          {actions}
          <small>{preview?"Free to explore. Public registration is not yet open.":"Local demo · Use fictional information only."}</small>
        </div>
      </div>
    </div>
    <article className={s.vision} id="vision" tabIndex={-1} aria-label="Our vision">
      <section>
        <div><div className={s.eyebrow}>Our vision</div>
          <h2>A say in how we’re governed.</h2></div>
        <div><p>Most of us never had a hand in writing the social contracts we live by. Yet they shape who can afford a home, who has access to care and how we hold those in power accountable.</p>
          <p>When those agreements no longer serve us, who gets to rewrite them?</p>
          <p className={s.answer}>We believe we all do.</p></div>
      </section>
      <section>
        <div><div className={s.eyebrow}>Privacy</div>
          <h2>A voice without giving up your identity.</h2></div>
        <div><p>Some of the people who understand a problem best have the most to lose by speaking openly about it. A nurse may know why patients wait months for care and still fear for her job if she speaks up. When she stays silent, an entire community loses the chance to learn from her.</p>
          <p>That’s why we’re developing proof of humanity with privacy at its core. <strong>You should be able to show that you’re human without having to reveal who you are.</strong></p>
          <p>Our design rules out bot accounts. AI can help us research a question, but only people can join the debate or cast a vote.</p></div>
      </section>
      {preview&&<section>
        <div><div className={s.eyebrow}>Featured workshop · AI and the future of human work</div>
          <h2>If AI saves us time, who gets it back?</h2></div>
        <div><p>Imagine finishing a week’s work in four and a half days. Could everyone keep their job and full pay while customers get better service and the business stays profitable?</p>
          <a className={s.primary} href="#/challenges/question-productivity-gains">Try the Shared Prosperity workshop →</a></div>
      </section>}
      <section>
        <div><div className={s.eyebrow}>A modern agora</div>
          <h2>What could we build together?</h2></div>
        <div><p>Our vision for HumanLand is a modern agora, a place where people bring their own experience to a shared problem, examine the evidence together and turn competing ideas into proposals their communities can put to the test.</p>
          <p>We want to build a society where everyone can live with dignity and where we have the grace to change our minds when someone shows us what we’ve missed.</p>
          {actions}</div>
      </section>
    </article>
    <footer className={s.footer}>
      <span>HumanLand · {preview?"Read-only preview":"Local demo"}</span>
      <a href="https://github.com/AgoraNetLegacy/HumanLand" rel="noreferrer">Open source on GitHub ↗</a>
    </footer>
    {preview&&<dialog className={s.dialog} ref={dialog} aria-labelledby="account-title">
      <button className={s.close} type="button" onClick={()=>dialog.current?.close()} aria-label="Close">×</button>
      <div className={s.eyebrow}>Public preview</div>
      <h2 id="account-title">Registration is not yet open.</h2>
      <p>We’re still testing how to protect human participation and privacy before opening accounts. Posting and voting are closed.</p>
      <p>Explore as River, a fictional member. Try a workshop or cast a practice vote. Nothing you do is published.</p>
      <a href={explore} className={s.primary} onClick={()=>dialog.current?.close()}>Explore HumanLand <span aria-hidden="true">→</span></a>
    </dialog>}
  </main>;
}
