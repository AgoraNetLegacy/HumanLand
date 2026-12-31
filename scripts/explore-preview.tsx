import {useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import Landing from "../app/welcome/landing";
import {GuestWelcome} from "../app/components/welcome";
import {QuestionCards} from "../app/investigations/question-cards";
import {Compare,TraceReports} from "../app/investigations/[id]/compare";
import {inquiry,type Inquiry} from "../lib/investigations/topics";
import s from "../app/investigations/shared.module.css";
import p from "./explore-preview.module.css";

const logo=document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href;

function Investigation({item}:{item:Inquiry}){
  const related=inquiry(item.related)!;
  return <article className={s.reader}>
    <a href="#all">← All questions</a>
    <header>
      <small>{item.topic} · Fictional investigation</small>
      <h1>{item.question}</h1>
      <p>Consider {item.group.toLowerCase()}. What would you need to know about your own community?</p>
    </header>
    <div className={s.split}>
      <div>
        <section className={s.box}>
          <small>Check the evidence</small>
          <h2>What would you measure?</h2>
          <p>{item.measure}.</p>
          <p><strong>What this misses</strong> · {item.limit}</p>
          <TraceReports item={item}/>
        </section>
        <section className={s.box}>
          <small>Consider the trade-off</small>
          <h2>Which idea would you test first?</h2>
          <ol><li>{item.proposal}</li><li>{item.alternative}</li></ol>
          <p>{item.tradeoff}</p>
        </section>
      </div>
      <Compare item={item}/>
    </div>
    <section className={s.index}>
      <small>A connection to investigate</small>
      <h2>{item.hypothesis}</h2><p>{item.challenge}</p>
      <a href={"#question/"+related.id}>Explore {related.topic.toLowerCase()} →</a>
    </section>
  </article>;
}

function Tour(){
  return <article className={s.reader}>
    <a href="#home">← Explore</a>
    <header><small>Quick tour · Fictional example</small>
      <h1>Could a week’s notice make work easier?</h1>
      <p>Imagine trying to arrange childcare when your shift can change overnight. Here’s how to investigate a possible fix.</p>
    </header>
    <section className={s.box}><h2>1. Ask a question you can check</h2>
      <p>How many shifts did the employer announce at least a week ahead? Check whether those shifts later changed.</p>
      <h2>2. Follow the evidence</h2>
      <p>Two articles might quote the same schedule. Open “Practice checking two reports” to see how many separate counts you have.</p>
      <h2>3. Try a change</h2>
      <p>Move the slider to compare schedules. What changes for workers, and what does the count leave out?</p>
      <a href="#question/work">Try the work schedule example →</a>
    </section>
  </article>;
}

function Explore(){
  const [route,setRoute]=useState(location.hash);
  useEffect(()=>{
    const change=()=>setRoute(location.hash);
    window.addEventListener("hashchange",change);
    return ()=>window.removeEventListener("hashchange",change);
  },[]);
  const item=route.startsWith("#question/")?inquiry(route.slice(10)):undefined;
  const landing=!route||route==="#welcome"||route==="#vision";
  const title=landing?"A public square for humans alone":item?.question??(route==="#tour"?"Quick tour":route==="#all"?"All questions":"Explore");
  useEffect(()=>{
    document.title=landing?"HumanLand · "+title:title+" · HumanLand";
    const target=document.getElementById(landing?(route==="#vision"?"vision":"welcome"):route==="#topics"?"topics":"home")!;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start",behavior:"instant"});
  },[route,title,landing]);
  if(landing)return <Landing preview logo={logo}/>;
  return <div className={p.frame}>
    <header className={p.bar}>
      <a href="#welcome" className={p.brand}><img alt="" width="40" height="40" src={logo}/>
        <span>Human<b>Land</b><small>The human commons</small></span></a>
      <nav aria-label="Main"><a href="#home">Explore</a><a href="#all">All questions</a><a href="#tour">Quick tour</a></nav>
    </header>
    <main id="home" tabIndex={-1}>
      {item?<Investigation key={item.id} item={item}/>:route==="#tour"?<Tour/>:route==="#all"?
        <><h1>All questions</h1>
          <p>Choose a fictional investigation to compare evidence and try a change. No account needed. Posting and voting are closed.</p>
          <QuestionCards full preview/></>:
        <><GuestWelcome logo={logo} tour="#tour"/><QuestionCards preview/>
          <section className={p.note}><h2>People make the decisions</h2>
            <p>AI can help find sources. People decide what to propose, challenge and support. In this preview you can test ideas privately. Accounts and voting are closed.</p>
          </section></>}
    </main>
    <footer>HumanLand · Read-only preview <a href="https://github.com/AgoraNetLegacy/HumanLand" rel="noreferrer">Open source on GitHub ↗</a></footer>
  </div>;
}
createRoot(document.getElementById("root")!).render(<Explore/>);
