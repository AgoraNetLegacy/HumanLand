import {workforceId} from "./workforce";
import {useEffect,useRef,useState} from "react";
import {Sidebar,type Destination} from "../../app/components/navigation";
import {Avatar} from "../../app/profile/avatar";
import Valley from "../../app/welcome/valley";
import {promptTemplate} from "../../lib/investigations/categories";
import {promptValues} from "../../lib/prompt-values";
import {inquiryValues,values,valueIds,valueNames} from "../../lib/values";
import {inquiries} from "../../lib/investigations/topics";
import {PHASES} from "../../lib/discussion-steps";
import {Workshop,fresh,water,type Session} from "./workshop";
import {Directory,Investigations,Bus,Help,Verify} from "./pages";
import s from "./member.module.css";

const logo=document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href;
const routes:Record<string,[Destination,string]>={
  "":["explore","Explore"],challenges:["challenges","World challenges"],circles:["circles","Circles"],
  contracts:["contracts","Social contracts"],progress:["progress","Progress"],inbox:["inbox","Inbox"],
  "account-workshops":["workshops","My workshops"],projects:["projects","Projects"],passkeys:["membership","Membership"],
  verify:["verify","Verify a record"],help:["help","Help centre"],labs:["labs","Demo & research"],
  profile:["profile","My profile"],investigations:["challenges","Practice investigations"]
};
const updates=[
  ["Mira","A correction to the water survey","The walking survey found a locked gate. Check what changed.","verify"],
  ["Jules","A proposal needs your review","Should residents be told when repairs are overdue?","contracts"],
  ["Sam","How late is too late?","Try the night bus pilot with two different stops.","projects/last-bus"]
];
const avatars=["Tide","Sunrise","Blossom","Summit","Sprout"];
const titleFor=(key:string)=>key==="water"?water:promptTemplate(key)?.question;
const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
export function useHashRoute(){
  const [route,move]=useState(location.hash);
  useEffect(()=>{
    const onChange=()=>move(location.hash);
    addEventListener("hashchange",onChange);
    return ()=>removeEventListener("hashchange",onChange);
  },[]);
  return route;
}

export function Demo({hash,standalone=false}:{hash:string;standalone?:boolean}){
  const [version,restart]=useState(0);
  const route=hash.startsWith("#/")?hash.slice(2):"";
  return <Member key={version} route={route} standalone={standalone} resetAll={()=>{
    location.hash="/explore";
    restart(v=>v+1);
  }}/>;
}

function Member({route,standalone,resetAll}:{route:string;standalone:boolean;resetAll:()=>void}){
  const [avatar,setAvatar]=useState("Tide");
  const [name,rename]=useState("River");
  const [read,mark]=useState<string[]>(["Sam"]);
  const [saved,save]=useState(["question-housing-affordability"]);
  const [following,follow]=useState(["justice","compassion"]);
  const [sessions,update]=useState<Record<string,Session>>({water:{...fresh(),phase:1}});
  const [query,search]=useState("");
  const [support,decide]=useState("");
  const reset=useRef<HTMLDialogElement>(null);
  const [path,id]=route.split("/");
  const [active,title]=Object.hasOwn(routes,path)?routes[path]:routes[""];
  const unread=updates.filter(([from])=>!read.includes(from)).length;
  const list=Object.entries(sessions);
  const prompt=promptTemplate(id);
  const lens=promptValues.get(id);
  const session=sessions[id];
  const votes=list.filter(([,v])=>v.vote).length;
  const turns=list.reduce((n,[,v])=>n+v.notes.filter(Boolean).length,0);
  const circleList=valueIds.filter(k=>following.includes(k));
  const recommendations=new Set<string>();
  useEffect(()=>{
    document.title=title+" · HumanLand member demo";
    document.querySelector<HTMLElement>("#demo-content")?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  },[route,title]);
  const profile=<a className={s.member} href="#/profile"><Avatar handle={name} name={avatar} size={34}/>{name}</a>;
  const savedList=<section className={s.card}>
    <div className={s.row}><h2>Reading list</h2><span>{saved.length} saved</span></div>
    {saved.map(k=><a key={k} className={s.line} href={"#/challenges/"+k}>{promptTemplate(k)?.title} →</a>)}
    {!saved.length&&<p>Save a question to return to it here.</p>}
    <a className={s.line} href="#/challenges">Browse challenges →</a>
  </section>;
  const cards=<div className={s.grid}>{inquiries.filter(q=>["housing","health","food"].includes(q.id)).map(item=>
    <a className={s.card+" "+s.topic} href={"#/investigations/"+item.id} key={item.id}>
      <small>{item.topic} ↗</small><h3>{item.question}</h3>
      <span>{valueNames(inquiryValues[item.id].ids)}</span>
    </a>)}</div>;
  const workshopList=list.map(([k,v])=><a className={s.card} key={k} href={"#/account-workshops/"+k}>
    <small>{v.finished?"Complete":"Phase "+(v.phase+1)+" · "+PHASES[v.phase]}</small>
    <h3>{titleFor(k)}</h3><span>{v.notes.filter(Boolean).length} contributions from you · {v.finished?"Review":"Continue"} →</span></a>);
  function content(){
    switch(path){
    case "challenges":return prompt?<><a href="#/challenges">← World challenges</a>
      <h1>{id===workforceId?"Shared Prosperity — AI and the Future of Work":prompt.title}</h1><div className={s.columns}><section className={s.card}>
        <small>Open question</small><h2>{prompt.question}</h2>
        {id===workforceId?<><p>How much better could life become if AI worked alongside every employee? In a fictional repair shop, test whether 100 people can move from 40 to 36 hours a week without losing pay. Try other assumptions and challenge the plan.</p>
          <details><summary>Explore the Human-AI Partnership Model</summary>
            <p>Workers are customers too. If many employers cut jobs, could lost purchasing power outweigh lower prices? Ask workers, owners and economists where this argument breaks down.</p>
            <p>Start with one stressful, repetitive or dangerous task. Let workers choose where assistance helps and keep people responsible for decisions. Compare using the savings for wages, shorter weeks, training, lower prices, better products or profit.</p>
            <p>Would people actually get time for family, learning or community life? Check whether pressure falls or the same stress gets squeezed into fewer hours.</p>
            <p>Design a small trial in healthcare, construction, manufacturing, transport, education, retail or customer service. What would success look like there?</p>
            <h3>Human-AI Prosperity Compact · Draft for discussion</h3>
            <p>“The purpose of technological advancement should be to increase humanity’s capacity to prosper, while reducing the amount of human life that must be exchanged for economic survival.”</p>
            <p>Try revising this principle in the workshop. Contributions and practice votes stay in this demo.</p>
          </details></>:lens&&<><p>{lens.why}</p><p>Related circles · {valueNames(lens.ids)}</p></>}
        <div className={s.row}><a className={s.cta} href={"#/account-workshops/"+id}
          onClick={()=>{if(!session)update({...sessions,[id]:fresh()})}}>{session?"Continue workshop":"Start a demo workshop"} →</a>
          <button className={s.secondary} aria-pressed={saved.includes(id)} onClick={()=>save(toggle(saved,id))}>{saved.includes(id)?"Remove from reading list":"Save to reading list"}</button></div>
      </section>{savedList}</div></>:<Directory query={query} search={search}/>;
    case "account-workshops":return titleFor(id)?<Workshop key={id} topic={titleFor(id)!} workforce={id===workforceId} example={id==="water"} session={session||fresh()}
      set={next=>update({...sessions,[id]:next})} handle={name} avatar={avatar}/>:<>
        <h1>My workshops</h1><div className={s.stack}>{workshopList}
        <a href="#/challenges">Choose a challenge to start a workshop →</a></div></>;
    case "investigations":return <Investigations key={id} id={id}/>;
    case "circles":return <><h1>Circles</h1><p>Follow a value to see related investigations on your home page.</p>
      <div className={s.grid}>{valueIds.map((k,i)=><section key={k} className={s.card}>
        <Avatar name={avatars[i%avatars.length]} handle={k}/><h2>{values[k].name}</h2><p>{values[k].question}</p>
        <button className={s.secondary} aria-pressed={following.includes(k)} onClick={()=>follow(toggle(following,k))}>{following.includes(k)?"Following ✓":"Follow circle"}</button>
        <details><summary>Related questions</summary>{[...promptValues].filter(([,v])=>v.ids.includes(k)).map(([pid])=>
          <a key={pid} className={s.line} href={"#/challenges/"+pid}>{promptTemplate(pid)?.title}</a>)}</details>
      </section>)}</div></>;
    case "inbox":return <><h1>Inbox</h1><div className={s.columns}>
      <section className={s.card}><div className={s.row}><h2>Updates · {unread} unread</h2>
        <button className={s.secondary} disabled={!unread} onClick={()=>mark(updates.map(([from])=>from))}>Mark all read</button></div>
        {updates.map(([from,subject,body,link],index)=><a className={s.line} key={from} href={"#/"+link}
          onClick={()=>{if(!read.includes(from))mark([...read,from])}}>
          <div className={s.post}><Avatar name={avatars[index+1]} handle={from} size={40}/><div><small>{from} {read.includes(from)?"":"· Unread"}</small>
          <h3>{subject}</h3><p>{body}</p></div></div></a>)}</section>{savedList}</div></>;
    case "contracts":return <><h1>Social contracts</h1>
      <div className={s.columns}><section className={s.card}><small>Seven Days · Proposed revision</small><h2>Who answers for a missed repair?</h2>
        <p><strong>Current agreement</strong> · Residents call the housing office for updates. There is no deadline for a reply.</p>
        <p><strong>Proposed agreement</strong> · If a repair is still open after seven days, the housing office must name the responsible team and provide a new date.</p>
        <details><summary>Read a minority objection</summary><p>A written notice alone won’t reach everyone. Offer phone updates and accessible formats as well.</p></details>
        <h3>How would you respond?</h3>
        {["Support this revision","Request a change","Keep the current agreement"].map(a=><button className={s.choice} aria-pressed={support===a}
          key={a} onClick={()=>decide(support===a?"":a)}>{a}{support===a?" ✓":""}</button>)}
        <p role="status">{support?"Demo response saved. Select again to withdraw.":"No response yet."}</p></section>
        <section className={s.card}><small>Review plan</small><h3>Check back after 30 days</h3><p>Compare overdue repairs with and without updates. Record how many residents could reach the responsible office.</p><a href="#/progress">View your progress →</a></section></div></>;
    case "projects":return id==="last-bus"?<Bus/>:<><h1>Projects</h1><div className={s.grid}>
      {[["Transit","The Last Bus","Can the night shift get home?","projects/last-bus"],["Housing","Seven Days","Who answers for missed repairs?","contracts"],["Water","Alder Bay","Can everyone reach a tap?","account-workshops/water"]].map(([k,t,q,link])=>
        <a href={"#/"+link} key={t} className={s.card}><small>{k} · Pilot</small><h2>{t}</h2><p>{q}</p><span>Open project →</span></a>)}</div></>;
    case "progress":return <><h1>Progress</h1><p>{turns} contributions · {votes} workshop votes · {list.filter(([,v])=>v.finished).length} completed workshops</p>
      <div className={s.stack}>{list.map(([k,v])=><section className={s.card} key={k}>
        <small>{v.finished?"Reviewed":"Phase "+(v.phase+1)+" of 7"}</small>
        <h2>{titleFor(k)}</h2>
        {v.notes.map((note,i)=>note&&<p key={i}><strong>{PHASES[i]}</strong> · {note}</p>)}
        {v.vote&&<p>Your practice vote · {v.vote}</p>}<a href={"#/account-workshops/"+k}>View workshop →</a>
      </section>)}<a className={s.card} href="#/contracts">Seven Days · {support||"Awaiting your review"} →</a></div></>;
    case "profile":return <><h1>My profile</h1><div className={s.columns}><section className={s.card}>
      <small>Fictional member</small><h2>{name}</h2><label>Choose a demo name<select value={name} onChange={e=>rename(e.target.value)}>
      {["River","Willow","Sky","Robin"].map(n=><option key={n}>{n}</option>)}</select></label>
      <h3>Choose your avatar</h3><div className={s.avatars}>{avatars.map(a=><button key={a} aria-label={a} aria-pressed={avatar===a} onClick={()=>setAvatar(a)}><Avatar handle={name} name={a} size={44}/></button>)}</div>
      <p>Changes apply immediately in this tab.</p><a href="#/">View my home →</a></section>{savedList}</div></>;
    case "passkeys":return <><h1>Membership</h1><section className={s.card}><small>Practice account</small><h2>{name} · Demo member</h2>
      <p>This fictional member can try workshops and polls. No account or passkey has been created.</p>
      <details><summary>How do participation checks work?</summary><p>In the local platform, passkeys confirm control of an account for selected actions. They cannot establish who wrote a contribution or prove that every account belongs to a different person.</p></details>
      <a href="#/profile">Edit practice profile →</a></section></>;
    case "verify":return <Verify/>;
    case "help":return <Help/>;
    case "labs":return <><h1>Demo &amp; research</h1><p>Test a scenario, trace a correction or compare assumptions using fictional examples.</p>
      <div className={s.stack}><a href="#/investigations" className={s.card}>12 practice investigations →</a>
      <a href="#/verify" className={s.card}>Compare the water survey editions →</a>
      <a href="#/projects/last-bus" className={s.card}>Simulate a night shift →</a></div></>;
    default:return <>
      <section className={s.hero}>
        <div className={s.scene}><Valley logo={logo}/></div>
        <small>Your private home</small><h1>Welcome back, <em>{name}.</em></h1>
        <p>Explore as a fictional member. Your changes stay in this tab and disappear when you refresh or leave the demo.</p>
        <a href="#/profile">Edit my profile →</a>
      </section>
      <nav className={s.quick} aria-label="Private activity">
        <a href="#/inbox"><strong>Inbox</strong><span>{unread} unread</span></a>
        <a href="#/inbox/saved"><strong>Reading list</strong><span>{saved.length} saved</span></a>
        <a href="#/circles"><strong>Circles</strong><span>{following.length} followed</span></a>
      </nav>
      <div className={s.columns}>
        <section className={s.card}>
          <div className={s.row}><small>My workshops · Alder Bay</small><span className={s.tag}>{sessions.water.finished?"Reviewed":"Phase "+(sessions.water.phase+1)+" of 7"}</span></div>
          <h2>{water}</h2>
          <p>The town map counts 81 homes within reach. A walking survey found only 72. A locked gate could explain the difference.</p>
          <div className={s.post}><Avatar handle="Mira" name="Sunrise" size={38}/><div><strong>Mira</strong><p>“Before we pay for another tap, could we try opening the gate?”</p></div></div>
          <div className={s.row}><a href="#/account-workshops/water" className={s.cta}>{sessions.water.finished?"Review":"Continue"} workshop →</a>
          <a href="#/verify">See the evidence</a></div>
        </section>
        <aside className={s.card}>
          <div className={s.row}><h2>Following</h2><a href="#/circles">Manage</a></div>
          {circleList.length?circleList.map((k,i)=>{
            const choices=inquiries.filter(q=>inquiryValues[q.id].ids.includes(k));
            const item=choices.find(q=>!recommendations.has(q.id))??choices[0];
            if(item)recommendations.add(item.id);
            return <a key={k} href={item?"#/investigations/"+item.id:"#/circles"} className={s.line}><div className={s.post}>
              <Avatar name={avatars[(i+2)%avatars.length]} handle={k} size={36}/><div><small>{values[k].name}</small><p>{item?.question||values[k].question}</p></div></div></a>;
          }):<p>Follow a circle to see its questions.</p>}
          <a href="#/contracts" className={s.line}>Review a proposed social contract →</a>
        </aside>
      </div>
      <a className={s.card} href={"#/challenges/"+workforceId}>
        <small>Featured workshop · Shared Prosperity</small>
        <h2>Could AI give everyone a shorter week at full pay?</h2>
        <p>Run the numbers for 100 workers and challenge the plan →</p>
      </a>
      <div className={s.heading}><h2>Investigate a challenge</h2><a href="#/challenges">All world challenges →</a></div>{cards}
    </>;
    }
  }
  return <div className={"shell product-shell "+s.shell}>
    <Sidebar key={route} active={active} sandboxLogo={logo} guest/>
    <div className="main">
      <header className="topbar product-topbar"><div className="breadcrumb">{title.toUpperCase()}</div>
        <div className="topright">{standalone?<span className={s.tag}>Member demo</span>:<a href="#welcome" className={s.tag}>← Exit demo</a>}
          <button type="button" onClick={()=>reset.current?.showModal()}>Reset demo</button>{profile}</div>
      </header>
      <main data-route={route} tabIndex={-1} id="demo-content" className={"content product-content "+s.content}>
        {path==="inbox"&&id==="saved"?<><a href="#/inbox">← Inbox</a><h1>Saved questions</h1>{savedList}</>:content()}
      </main>
    </div>
    <dialog ref={reset} aria-labelledby="reset-title"><h2 id="reset-title">Reset your demo?</h2>
      <p>This clears your practice contributions, votes, saved questions and profile changes in this tab.</p>
      <div className={s.row}><button className={s.secondary} onClick={()=>reset.current?.close()}>Cancel</button>
        <button onClick={resetAll}>Reset everything</button></div>
    </dialog>
  </div>;
}
