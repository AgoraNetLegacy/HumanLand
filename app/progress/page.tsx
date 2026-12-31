import {Figure} from "../components/figure";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {db} from "@/lib/db";
import {listPublicRecords} from "@/lib/discovery";
import {publishedProjects} from "@/lib/institution-projects";
import {updateOnly} from "@/lib/community-db";
import {WorkspaceFrame} from "../components/navigation";
import {readerAccount} from "../components/reader-account";
import {pilots} from "@/lib/investigations/pilots";
import {promptId} from "@/lib/investigations/categories";
import s from "../help/help.module.css";

export const dynamic="force-dynamic";
export default async function Progress(){
  if(!demoEnabled())notFound();
  const [records,projects,account]=await Promise.all([listPublicRecords(db),publishedProjects(db).catch(updateOnly),readerAccount()]);
  return <WorkspaceFrame active="progress" title="COLLECTIVE PROGRESS" account={account}>
    <main className={"content product-content "+s.page}>
      <h1>Collective progress</h1>
      <section className={s.banner}>
        <h2>What’s been published?</h2>
        <p>Local demo records only. Each workshop counts once per list, using its latest public version.</p>
        <dl className={s.stats}>
          <div><dt>Findings</dt><dd><Figure value={records.length} unit="count"/></dd></div>
          <div><dt>Of those, under review</dt><dd><Figure value={records.filter(r=>r.underReview).length} unit="count"/></dd></div>
          {projects&&<><div><dt>Projects</dt><dd><Figure value={projects.list.length} unit="count"/></dd></div>
            <div><dt>Latest entry is a result</dt><dd><Figure value={projects.list.filter(p=>p.kind==="RESULT").length} unit="count"/></dd></div></>}
        </dl>
        {!projects&&<p>Project totals unavailable.</p>}
        <a href="/projects">Compare plans and reported results →</a>
        <p><a href="/contracts#public">Read published social contract proposals →</a></p>
      </section>
      <h2>Latest findings</h2>
      <p>{records.length?"Read the evidence and disagreements before relying on a finding.":"No published findings yet. Explore a question below to see what evidence would help."}</p>
      {records.map(r=><article className={s.card} key={r.id}>
        <small>{r.underReview?"Under review":"Published"} · Version {r.version} · {r.publishedAt.slice(0,10)}</small>
        <p><a href={"/public-record/"+encodeURIComponent(r.id)}>{r.title} →</a></p>{r.question}
      </article>)}
      <section className={s.banner}><h2>Where you can help</h2>
        <p>These are starting questions from the guides. You can explore them without joining a workshop.</p>
        <div><a href="/challenges/gambling">Gambling revenue in B.C. →</a>
          <p>Find an appropriation record that shows which services depend on the income.</p></div>
        {pilots.map(p=><div key={p.label}><a href={"/challenges#guide-"+promptId(p.label)}>{p.title} →</a><p>{p.missing}</p></div>)}
      </section>
    </main>
  </WorkspaceFrame>;
}
