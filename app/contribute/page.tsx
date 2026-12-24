import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {updateOnly} from "@/lib/community-db";
import {isSourceRole,SOURCE_ROLES} from "@/lib/claim-types";
import {paths} from "@/lib/contribution-paths";
import {contributionBoard,type Opportunity} from "@/lib/useful-contributions";
import {WorkspaceFrame} from "../components/navigation";
import {LocalTime} from "../components/local-time";
import {CommunityUpdate} from "../components/community-update";
import Acknowledgement from "./acknowledgement";
import {Practice} from "./examples";
import s from "./contribute.module.css";

export const dynamic="force-dynamic";

function Shared({item,handle}:{item:Opportunity;handle:string}){
  const original="/account-workshops?w="+encodeURIComponent(item.workshop.id)+"#contribution-"+item.id;
  return <article id={"item-"+item.id} className={s.card}>
    <div className={s.meta}><strong>{item.workshop.title} · {item.phase}</strong><LocalTime iso={item.date}/></div>
    <h3>{item.body}</h3>
    {item.corrections.map((text,i)=><p key={i}>Author correction · {text}</p>)}
    {item.sourceUrl&&<p>{isSourceRole(item.sourceRole)?SOURCE_ROLES[item.sourceRole]:"Source"} · <a href={item.sourceUrl}
      target="_blank" rel="noopener noreferrer">{item.sourceUrl}</a></p>}
    <a href={original}>Open original in workshop →</a>
    <div className={s.actions}>{item.feedback.map(({kind,marked})=>item.own?
      marked&&<strong key={kind}>{kind==="source"?"Your source helped a reader.":"Your objection clarified the issue for a reader."}</strong>:
      <Acknowledgement key={kind+item.corrections.length} handle={handle} kind={kind} marked={marked}
        correctionCount={item.corrections.length} contributionId={item.id} workshopId={item.workshop.id}/>)}</div>
  </article>;
}

export default async function Page({searchParams}:{searchParams:Promise<{view?:string}>}){
  if(!demoEnabled())notFound();
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const board=await contributionBoard(db,secret).catch(updateOnly);
  const {view}=await searchParams;
  const path=view==="feedback"?null:paths.find(p=>p.id===view)??paths[0];
  const current=path?.id??"feedback";
  const items=board?.items.filter(c=>path?c.path===path.id:c.feedback.length>0)??[];
  return <WorkspaceFrame active="explore" title="CONTRIBUTE" account={board?.handle}>
    <main className={"content product-content "+s.main} data-contribute={board===undefined?"restart":"ready"}>
      <a href="/">← Explore</a>
      <h1>Find a useful contribution</h1>
      <nav className={s.tabs} aria-label="Ways to contribute">
        {[...paths,{id:"feedback",name:"Sources & objections"}].map(p=>
          <a key={p.id} href={"/contribute?view="+p.id} aria-current={current===p.id?"page":undefined}>{p.name}</a>)}
      </nav>
      <div className={s.layout}>
        <div>
          {board===undefined?<CommunityUpdate section="Contribute"/>:board?<section aria-label="My private workshops" key={board.handle}>
            <h2>From your workshops</h2>
            <p>{path?.reason??"Review a source or objection in context. You can acknowledge another participant’s work or undo your acknowledgement."}</p>
            {!!items.some(i=>i.feedback.length&&!i.own)&&<p className={s.disclosure}>Authors can see that a reader found something helpful. No names or totals are shown. In small groups they may infer who responded.</p>}
            {items.map(item=><Shared key={item.id} item={item} handle={board.handle}/>)}
            {!items.length&&<div className={s.card}><strong>No matching shared contributions yet.</strong>
              <p>Initial contributions stay private until the response round opens.</p><a href="/account-workshops">Open my workshops →</a></div>}
          </section>:<p><a href="/passkeys?start=1">Sign in with a demo membership</a> to browse your workshop contributions.</p>}
          {path?<section><h2>Try it yourself</h2>
            <p>{path.prompt} Compare two fictional arguments, then bring your own question to a Circle.</p>
            <Practice path={path.id}/>
          </section>:<section className={s.card}><h2>Can one objection survive a crowd?</h2>
            <p>Find the one disputing source among 26 matching statements in the fictional water exercise.</p>
            <a href="/labs/reasoning">Open the water exercise →</a></section>}
        </div>
        <aside><div className={s.guide}>
          <span className={s.kicker}>How this works</span>
          <h2>Follow the evidence</h2>
          <p>Workshop items appear newest first. Author labels and the presence of a source determine where they appear. A label alone cannot establish truth or readiness.</p>
          <p>Open the original to check the context or respond when you have a turn.</p>
          <p>Acknowledgements have no effect on order, speaking turns, ballots or findings. The local operator can inspect the database.</p>
          <a href="/inbox?view=following">See Following →</a>
        </div></aside>
      </div>
    </main>
  </WorkspaceFrame>;
}
