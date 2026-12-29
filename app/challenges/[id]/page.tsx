import {ValueLinks} from "@/app/components/value-links";
import {caseValues} from "@/lib/values";
import ResearchReview from "../../components/research-review";
import researchPins from "@/lib/issues/releases.json";
import {simulationFor,simulationPath} from "@/lib/simulations/catalogue";
import {waterId,inquiryPath} from "@/lib/issues/claim-review";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {issueDocument} from "@/lib/issues/library";
import {publishedLibrary} from "@/lib/issues/archive";
import {db} from "@/lib/db";
import {ArchiveNotice,archiveFailure} from "../notice";
import {compareEditions,editionAt,pathForIssue} from "@/lib/issues/reading";
import {fields,type Issue,type Edition} from "@/lib/issues/catalogue";
import {WorkspaceFrame} from "../../components/navigation";
import s from "../library.module.css";

export const dynamic="force-dynamic";
type Props={params:Promise<{id:string}>;searchParams:Promise<{edition?:string;compare?:string}>};

function date(value:string){
  return <time dateTime={value}>{new Date(value).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}</time>;
}

function Progress({edition}:{edition:Edition}){
  const m=edition.measure;
  if(!m)return <aside className={s.progress}><small>Open question</small><h2>What should count as success?</h2>
    <p>This edition precedes the trial. Check the assumption before choosing a target.</p></aside>;
  const gap=m.observed===null?null:m.target-m.observed;
  return <aside className={s.progress} aria-label="Experiment results">
    <small>{gap===null?"Trial design":edition.kind==="Correction"?"Corrected result":"Trial result"}</small>
    <p><strong>{m.observed??"—"}</strong> of {m.total}</p>
    <div>{m.unit}</div>
    <div className={s.track} aria-hidden="true">
      <div style={{width:(m.observed??0)/m.total*100+"%"}}/><i style={{left:m.target/m.total*100+"%"}}/>
    </div>
    <div className={s.target}><span>Target {m.target}</span>
      <b>{gap===null?"Awaiting results":gap>0?gap+" short":"Target met"}</b></div>
    <a href="#sources">Inspect the evidence ↓</a>
  </aside>;
}

function Comparison({issue,current,other}:{issue:Issue;current:Edition;other?:Edition}){
  const previous=issue.editions[current.version-2];
  const selected=other??previous??issue.editions[1];
  if(!selected)return null;
  const [left,right]=current.version<selected.version?[current,selected]:[selected,current];
  const changes=compareEditions(left,right);
  return <section className={s.panel} id="comparison" aria-label="Compare editions">
    <small>Edition comparison</small>
    <h2>What changed?</h2>
    <form className={s.compare} method="get" action={pathForIssue(issue.id)+"#comparison"}>
      <input type="hidden" name="edition" value={current.version}/>
      <label>Compare edition {current.version} with
        <select name="compare" defaultValue={selected.version}>
          {issue.editions.filter(e=>e!==current).map(e=><option key={e.version} value={e.version}>Edition {e.version} · {e.kind}</option>)}
        </select>
      </label>
      <button>Compare</button>
    </form>
    {!(other||previous)?<p>This is the first edition. Select a later edition to see what changed.</p>:<>
    <div className={s.pair}>{[left,right].map(e=><div key={e.version}>
      <a href={pathForIssue(issue.id,e.version)}>Edition {e.version} · {e.kind}</a>
      <p>{e.reason}</p></div>)}</div>
    {changes.map(row=><div className={s.change} key={row.label}>
      <h3>{row.label}</h3>
      <div className={s.pair}>
        <div><small>Edition {left.version}</small><p>{row.before}</p></div>
        <div><small>Edition {right.version}</small><p>{row.after}</p></div>
      </div>
    </div>)}
    </>}
  </section>;
}

export default async function Page({params,searchParams}:Props){
  if(!demoEnabled())notFound();
  const {id}=await params;
  const library=await publishedLibrary(db,id).catch(archiveFailure);
  if(library==="restart")return <ArchiveNotice update/>;
  if(!library)return <ArchiveNotice/>;
  const [issue]=library;
  if(!issue)notFound();
  const query=await searchParams;
  const current=editionAt(issue,query.edition);
  const other=query.compare===undefined?undefined:editionAt(issue,query.compare);
  if(!current||query.compare!==undefined&&(!other||other===current))notFound();
  const latest=issue.editions.at(-1)!;
  const version=current.version;
  const file=issueDocument(id,String(version),library)!;
  const exercise=simulationFor(id,version);
  const path=pathForIssue(id);
  const inquiry=id===waterId&&version>=5;
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES">
    <main className={"content product-content "+s.main} data-topic={issue.topic} data-issue={id}>
      <div className={s.crumb}><a href="/challenges">← All challenges</a><span>{id} · Fictional case</span></div>
      {current!==latest&&<p className={s.past}>You’re reading a historical edition. <a href={path}>Open latest edition {latest.version} →</a></p>}
      <header className={s.hero}>
        <div>
          <small>{issue.topic} · Edition {version} · {date(current.date)}</small>
          <h1>{current.title}</h1>
          <p>{current.question}</p>
          <div className={s.reason}><strong>{current.kind}</strong> · {current.reason}</div>
          {current.policy&&<p>Reviewed locally by separate demo accounts.</p>}
        </div>
        <Progress edition={current}/>
      </header>
      <ValueLinks entry={caseValues[issue.id]} why/>
      <section className={s.focus} aria-label="Questions to explore">
        <div id="dissent" tabIndex={-1}>
          <h3>{fields.dissent}</h3>
          <p>{current.dissent}</p>
          <a href="#assumptions">Check the assumptions ↓</a>
        </div>
        <div>
          <h3>Where you can help</h3>
          <p>{current.next}</p>
          <div className={s.actions}>
            {inquiry&&<a href={inquiryPath}>Examine this claim →</a>}
            {exercise&&<a href={simulationPath(exercise)}>Try {exercise.title} →</a>}
            {!inquiry&&!exercise&&<a href="#sources">Review the evidence ↓</a>}
            <a href="#next">Take part ↓</a>
          </div>
        </div>
      </section>
      <nav className={s.jump} aria-label="Issue sections">
        <a href="#sources">Evidence</a><a href="#experiment">Proposed change</a>
        <a href="#history">Progress history</a><a href="#comparison">Compare editions</a>
        <a href={path+"/review"}>Propose or review a correction →</a>
      </nav>
      <div className={s.layout}>
        <div>
          <section className={s.panel}>
            <small>01 · Define the problem</small>
            <h2>{fields.impact}</h2><p>{current.impact}</p>
            <h3>{fields.system}</h3><p>{current.system}</p>
          </section>
          <section className={s.panel} id="sources">
            <small>02 · Evidence</small><h2>What we know</h2>
            <p>Fictional source notes through edition {version}. Open each source to inspect its method and limits.</p>
            {[...current.sources].reverse().map((source,index)=><details key={source.title} open={index===0} className={s.source}>
              <summary>{source.title}</summary>
              <small>Fictional · {date(source.date)}</small>
              <p>{source.finding}</p><p><strong>Method</strong> · {source.method}</p>
              <p><strong>Limitation</strong> · {source.limit}</p>
            </details>)}
            <ResearchReview key={file.manifest.digest}
              milestones={issue.editions.slice(0,version).flatMap(e=>
                ["Plan","Result","Correction"].includes(e.kind)&&current.sources[e.version-1]
                  ? [{n:e.version,kind:e.kind}] : [])}
              bundled={(researchPins as Record<string,string[]>)[id]?.[version-1]===file.manifest.digest}
              material={{id,version,digest:file.manifest.digest,question:current.question,
                reason:current.reason,assumption:current.assumption,dissent:current.dissent,sources:current.sources}}/>
          </section>
          <section className={s.panel}>
            <small>03 · Test the explanation</small><h2 id="assumptions">{fields.assumption}</h2><p>{current.assumption}</p>
            <h3>Competing root causes</h3><p>{current.causes}</p>
          </section>
          <section className={s.panel}>
            <small>04 · Change the system</small><h2 id="experiment">{fields.proposal}</h2><p>{current.proposal}</p>
            <h3>{fields.experiment}</h3><p>{current.experiment}</p>
          </section>
          <Comparison issue={issue} current={current} other={other}/>
        </div>
        <div>
          <section className={s.panel} id="next" tabIndex={-1}>
            <small>Take part · Edition {version}</small>
            <h2>{current.next}</h2>
            <p>Start a private workshop with this question. You’ll need an active demo membership.</p>
            <a className={s.action} href={"/account-workshops?issue="+id+"&edition="+version}>Prepare a workshop →</a>
            <div className={s.links}>
              <a href={"/circles?c="+issue.circle}>Visit the {issue.topic.toLowerCase()} circle →</a>
              {issue.circle==="water"&&<a href="/projects#refill">Try the refill experiment →</a>}
              {issue.circle==="governance"&&<a href="/workshop">Try the council workshop →</a>}
            </div>
            <p>You can read the evidence and try the exercises without joining. This case contains no member findings.</p>
          </section>
          <section className={s.panel} id="history">
            <small>From the first question</small><h2>Progress history</h2>
            <ol className={s.timeline}>
              {issue.editions.map(e=><li key={e.version} aria-current={e===current?"step":undefined}>
                <a href={pathForIssue(id,e.version)}>Edition {e.version} · {e.kind}</a>
                <div>{date(e.date)}{e===current?" · Viewing":""}</div>
                <p>{e.reason}</p>
              </li>)}
            </ol>
          </section>
          <section className={s.panel}>
            <small>Local archive</small><h2>Keep edition {version}</h2>
            <p>This checksum identifies the fictional record. There is no independent witness or blockchain confirmation.</p>
            <details className={s.source}>
              <summary>SHA-256 checksum</summary>
              <code>{file.manifest.digest}</code>
              {current.policy&&<p>Review policy · {current.policy}</p>}
              {file.record.previous&&<><p>Previous edition</p><code>{file.record.previous}</code></>}
            </details>
            <a href={path+"/download?edition="+version} download>Download edition {version} (JSON)</a>
            <p>For a local correction, keep a <a href="/challenges/archive" download>library snapshot</a> too. <a href="/verify#library">Check saved files →</a></p>
          </section>
        </div>
      </div>
    </main>
  </WorkspaceFrame>;
}
