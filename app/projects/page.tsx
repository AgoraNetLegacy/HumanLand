import {ValueLinks} from "@/app/components/value-links";
import {valueNames,caseValues} from "@/lib/values";
import {NextAction} from "../components/next-action";
import {ResponseDetails} from "./response-details";
import {simulations,simulationPath} from "@/lib/simulations/catalogue";
import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {updateOnly} from "@/lib/community-db";
import {publishedProjects,projectWorkspace} from "@/lib/institution-projects";
import {editionLabel} from "@/lib/project-fields";
import {WorkspaceFrame} from "../components/navigation";
import {CommunityUpdate} from "../components/community-update";
import {LocalTime} from "../components/local-time";
import {Landscape} from "../circles/cards";
import {EditionDetails} from "./edition";
import Controls from "./controls";
import {Practice,IntroductionPractice} from "./practice";
import s from "./projects.module.css";

export const dynamic="force-dynamic";
const finding=(id:string,v:number)=>"/public-record/"+encodeURIComponent(id)+"#finding-"+v;
type Public=Awaited<ReturnType<typeof publishedProjects>>;
type Private=Awaited<ReturnType<typeof projectWorkspace>>;

function History({id,history}:{id:string;history:Public["history"]}){
  if(!history.length)return <><h1>Project history</h1><p>No approved project is available for this finding.</p></>;
  const source=history[0].source.workshop.findings[0];
  return <>
    <h1>{history[0].source.workshop.title}</h1>
    <p>Approved project history · Newest first. The local demo records fictional reports. Results have no independent verification.</p>
    {source.invalidatedAt?<p className={s.warning}>The workshop reopened a phase. These editions are historical.</p>:
      history[0].sourceVersion!==source.version&&<p className={s.warning}>The finding changed since this project was reviewed. <a href={finding(id,source.version)}>Read the latest finding →</a></p>}
    <nav className={s.jump} aria-label="Project versions">
      {history.map(e=><a key={e.version} href={"#edition-"+e.version}>{editionLabel[e.kind]} {e.version}</a>)}
    </nav>
    {history.map(e=><article className={s.card} key={e.version} id={"edition-"+e.version}>
      <small>{e.publishedAt&&<LocalTime iso={e.publishedAt.toISOString()}/>}</small>
      <h2>{editionLabel[e.kind]} · Version {e.version}</h2>
      {e.version>1&&<a href={"#edition-"+(e.version-1)}>Compare with version {e.version-1}</a>}
      <EditionDetails item={e}/>
      {e.response&&<section aria-label="Published institutional response">
        <h3>Institutional response</h3>
        <ResponseDetails item={e.response}/>
        <small>Fictional workshop decision · Institutional authority and implementation are unverified.</small>
      </section>}
      <div className={s.source}>
        <a href={finding(id,e.sourceVersion)}>Read finding {e.sourceVersion} →</a>
        <p>{e.source.summary}</p><p><strong>Disagreement and uncertainty</strong> · {e.source.dissent}</p>
      </div>
    </article>)}
  </>;
}

function Workspace({space}:{space:Private}){
  const state=space?.current;
  if(!state)return <><h1>Project unavailable</h1><p>Open a workshop with a published finding using an active participant account.</p>
    <a href="/account-workshops">My workshops →</a></>;
  return <>
    <h1>{state.title}</h1>
    <p>Private project workspace · <a href={"/account-workshops?w="+encodeURIComponent(state.workshopId)}>Return to workshop →</a></p>
    <section className={s.source}>
      <a href={finding(state.workshopId,state.source.version)}>Read finding {state.source.version} →</a>
      <p>{state.source.summary}</p><p><strong>Disagreement and uncertainty</strong> · {state.source.dissent}</p>
    </section>
    <Controls state={state} handle={space.handle}
      key={JSON.stringify([space.handle,state.workshopId,state.source.version,state.draft?.id,state.last?.version])}/>
  </>;
}

function Directory({space,list}:{space:Private;list:Public["list"]}){
  return <>
    <h1>Institution projects</h1>
    <a href="/contracts">Explore Living Social Contracts →</a>
    <p>Turn a finding into a small experiment. Name who can change the rule, set a target and report what happened.</p>
    {space?.options.length?<NextAction title="Continue from a workshop" description="Choose a published finding to plan or review an experiment." href="#my-projects" label="Find my project"/>:
      <NextAction title="Try a water access experiment" description="Change the number of homes within a ten-minute walk and see whether the town meets its target." href="#refill" label="Try the example"/>}
    <section className={s.exercises} aria-label="Fictional simulations">
      {simulations.map(item=><a key={item.slug} href={simulationPath(item)} data-topic={item.topic}>
        <small>{item.topic} · Fictional · No sign-in</small>
        <b>Try {item.title} →</b>
        <span>{item.prompt}</span>
        <span>{valueNames(caseValues[item.issueId].ids)}</span>
      </a>)}
    </section>
    <section className={s.banner} id="refill" tabIndex={-1}>
      <div>
        <small>Fictional case study · Water access</small>
        <h2>How far is a free refill?</h2>
        <ValueLinks entry={caseValues["HL-WATER-0001"]}/>
        <p>A route audit found that the nearest tap was across a busy highway. Under its public space charter, the town water board allowed two temporary refill points in parks. Existing taps stayed open.</p>
        <ol className={s.steps}>
          <li><strong>Plan</strong> · Bring 90 of 100 homes within a 10-minute walk.</li>
          <li><strong>Result</strong> · The first map counted 81 homes.</li>
          <li><strong>Correction</strong> · A walking audit found nine routes crossed a locked gate. Only 72 homes qualified.</li>
        </ol>
        <a href="/challenges/HL-WATER-0001#comparison">Compare the two water counts →</a>
      </div>
      <div className={s.sim}><Landscape topic="Water"/><Practice/></div>
    </section>
    <IntroductionPractice/>
    <div className={s.columns}>
      <section className={s.card}>
        <small>Public in this local demo</small>
        <h2>Approved projects</h2>
        {!list.length&&<p>No published projects yet. Each plan, result and correction needs fresh approval from the entire workshop.</p>}
        {list.map(e=><div className={s.row} key={e.workshopId}>
          <a href={"/projects?record="+encodeURIComponent(e.workshopId)}>{e.source.workshop.title} →</a>
          <p>{e.institution} · {editionLabel[e.kind]} {e.version} · Review {e.reviewOn}</p>
        </div>)}
      </section>
      <section className={s.card}>
        <small>Private · Members only</small>
        <h2 id="my-projects" tabIndex={-1}>From your workshops</h2>
        {space?.options.map(w=><div className={s.row} key={w.id}><a href={"/projects?w="+encodeURIComponent(w.id)}>{w.title} →</a></div>)}
        {!space?.options.length&&<><p>Start with a published finding. The facilitator drafts the plan and each participant reviews it.</p>
          {space?<a href="/account-workshops">Open my workshops →</a>:<a href="/passkeys?start=1">Try demo membership →</a>}</>}
      </section>
    </div>
  </>;
}

export default async function Page({searchParams}:{searchParams:Promise<{w?:string;record?:string}>}){
  if(!demoEnabled())notFound();
  const {w,record}=await searchParams;
  if([w,record].some(x=>x!==undefined&&(typeof x!=="string"||!x||x.length>128))||(w&&record))notFound();
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local&&!record?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const space=await projectWorkspace(db,secret,w).catch(updateOnly);
  const board=w?{history:[],list:[]}:await publishedProjects(db,record).catch(updateOnly);
  const ready=board!==undefined&&space!==undefined;
  return <WorkspaceFrame active="projects" title="PROJECTS" account={space?.handle}>
    <main className={"content product-content "+s.main} data-projects={ready?"ready":"restart"}>
      {(w||record)&&<a href="/projects">← All projects</a>}
      {!ready?<CommunityUpdate section="Projects"/>:record?<History id={record} history={board.history}/>:
        w?<Workspace space={space}/>:<Directory space={space} list={board.list}/>}
    </main>
  </WorkspaceFrame>;
}
