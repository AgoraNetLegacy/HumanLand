import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {contractWorkspace,publicContracts} from "@/lib/contracts";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {updateOnly} from "@/lib/community-db";
import {gamblingTopic} from "@/lib/investigations/gambling";
import {promptValues} from "@/lib/prompt-values";
import {WorkspaceFrame} from "../components/navigation";
import {CommunityUpdate} from "../components/community-update";
import {ValueLinks} from "../components/value-links";
import {Compare,Related,Source,TermsView} from "./terms";
import {Editor} from "./editor";
import s from "./contracts.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Living Social Contracts · HumanLand"};
type Public=Awaited<ReturnType<typeof publicContracts>>;
type Private=Awaited<ReturnType<typeof contractWorkspace>>;

function History({rows,series}:{rows:Public;series?:string}){
  const versions=[...new Set(rows.map(r=>r.series))];
  if(!series&&versions.length>1)return <>
    <h1>Proposals from this finding</h1>
    <p>Each proposal has its own history. The affected community decides whether and how to adopt any of them.</p>
    {versions.map(key=>{
      const r=rows.find(row=>row.series===key)!;
      return <p key={key}><a href={"/contracts?record="+encodeURIComponent(r.workshopId)+"&series="+key}>{r.terms.title} →</a></p>;
    })}
  </>;
  if(series)rows=rows.filter(r=>r.series===series);
  if(!rows.length)return <><h1>Proposal history</h1><p>No public proposal is available for this finding.</p></>;
  return <>
    <h1>{rows[0].terms.title}</h1>
    <p>Open for discussion. Publication implies no workshop endorsement or community decision. The affected community decides whether and how to adopt these terms.</p>
    {versions.length>1&&<a href={"/contracts?record="+encodeURIComponent(rows[0].workshopId)}>Compare proposals from this finding →</a>}
    <a href={"/account-workshops?topic="+rows[0].topic}>Start a discussion about this question →</a>
    <nav className={s.tabs} aria-label="Public editions">
      {rows.map(r=><a key={r.edition} href={"#edition-"+r.edition}>Edition {r.edition}</a>)}
    </nav>
    {rows.map((r,i)=><article key={r.edition} id={"edition-"+r.edition} className={s.edition}>
      <small>Edition {r.edition} · {r.publishedAt!.toISOString().slice(0,10)} · {i?"Superseded":"Latest publication"}</small>
      <h2>{r.terms.title}</h2>
      {r.historical&&<p className={s.warning}>The source finding changed or reopened. Treat this edition as historical.</p>}
      {r.terms.reviewOn<=new Date().toISOString().slice(0,10)&&<p className={s.warning}>The proposed reconsideration date has arrived.</p>}
      <Related topic={r.topic}/>
      <Source workshopId={r.workshopId} {...r.finding}/>
      {rows[i+1]&&<>
        {r.sourceVersion!==rows[i+1].sourceVersion&&<p>Source changed from finding {rows[i+1].sourceVersion} to finding {r.sourceVersion}.</p>}
        <Compare before={rows[i+1].terms} after={r.terms} label={"Compare with edition "+rows[i+1].edition}/>
      </>}
      <TermsView terms={r.terms}/>
    </article>)}
  </>;
}

function Directory({rows,space}:{rows:Public;space:Private}){
  return <>
    <header className={s.hero}>
      <small>Public discussion · Community decisions</small>
      <h1>Living Social Contracts</h1>
      <p className={s.lead}>What can people expect from each other? Start with a finding, name who is responsible and decide when to revisit the promise.</p>
      <a className={s.primary} href="#workshops">Start with a workshop ↓</a>
      <a href="#public">Read published proposals ↓</a>
    </header>
    <section className={s.feature}>
      <div>
        <small>Worked example · British Columbia</small>
        <h2>Protecting services if gambling income falls</h2>
        <p>A proposal to disclose public income leaves an important question open. What happens to the services it supports?</p>
        <ValueLinks entry={promptValues.get(gamblingTopic)}/>
      </div>
      <div>
        <h3>See how the promise changes</h3>
        <p>Compare two editorial drafts, the evidence behind them and a case against the proposal.</p>
        <a href="/contracts/example">Read the example →</a>
        <a href="/challenges/gambling">Investigate the question →</a>
      </div>
    </section>
    <div className={s.grid}>
      <section className={s.card} id="public">
        <small>Local public history</small>
        <h2>Published proposals</h2>
        <p>People can publish proposals even when others disagree. Publication implies no collective endorsement. The affected community decides whether and how to adopt a proposal.</p>
        {!rows.length&&<p>No workshop has published a proposal yet.</p>}
        {rows.map(r=><div className={s.listing} key={r.workshopId+r.series}>
          <a href={"/contracts?record="+encodeURIComponent(r.workshopId)+"&series="+r.series}>{r.terms.title} →</a>
          <p>{r.workshopTitle} · Edition {r.edition} · {r.historical?"Historical source":"Review "+r.terms.reviewOn}</p>
          <ValueLinks entry={promptValues.get(r.topic)}/>
        </div>)}
      </section>
      <section className={s.card} id="workshops">
        <small>Private workshop review</small>
        <h2>From your findings</h2>
        <p>After a workshop publishes a finding, each member can propose an alternative and choose whether to publish their own words. Change requests stay private.</p>
        {space?.options.map(w=><div className={s.listing} key={w.id}><a href={"/contracts?w="+encodeURIComponent(w.id)}>{w.title} →</a></div>)}
        {!space?.options.length&&(space?<a href="/account-workshops">Find my workshops →</a>:<a href="/passkeys?start=1">Sign in to find a workshop →</a>)}
      </section>
    </div>
  </>;
}

export default async function Page({searchParams}:{searchParams:Promise<{w?:string;record?:string;series?:string}>}){
  if(!demoEnabled())notFound();
  const {w,record,series}=await searchParams;
  if((series!==undefined&&!w&&!record)||[w,record,series].some(k=>k!==undefined&&(typeof k!=="string"||!k||k.length>128))||(w&&record))notFound();
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local&&!record?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const space=await contractWorkspace(db,secret,w,series).catch(updateOnly);
  const rows=w?[]:await publicContracts(db,record).catch(updateOnly);
  return <WorkspaceFrame active="contracts" title="LIVING SOCIAL CONTRACTS" account={space?.handle}>
    <main className={"content product-content "+s.main}>
      {(w||record)&&<a href="/contracts">← Living Social Contracts</a>}
      {space===undefined||rows===undefined?<CommunityUpdate section="Social contracts"/>:
        record?<History rows={rows} series={series}/>:
        w?space?.current?<Editor key={[space.handle,w,space.current.latest?.id,space.current.source.version].join("/")}
          state={space.current} handle={space.handle}/>:<><h1>Workshop unavailable</h1><p>Sign in as a participant in a workshop with a published finding.</p></>:
        <Directory rows={rows} space={space}/>}
    </main>
  </WorkspaceFrame>;
}
