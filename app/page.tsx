import { FeaturedCircles } from "./circles/cards";
import { examples } from "@/lib/circle-topics.mjs";
import { circleDirectory } from "@/lib/circles";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { demoEnabled } from "@/lib/demo";
import { db } from "@/lib/db";
import { listPublicRecords } from "@/lib/discovery";
import { getLabSession, passkeyLabConfig } from "@/lib/passkey-lab";
import { WorkspaceFrame } from "./components/navigation";
import { PhasePath } from "./components/phase-path";
import DiscoveryList from "./components/discovery-list";

export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{w?:string}>}) {
  if (!demoEnabled()) return <main className="disabled"><h1>HumanLand</h1><p>This early demonstration is available in local development only.</p></main>;
  const query=await searchParams;
  if(typeof query.w==="string"&&query.w)redirect("/workshop?w="+encodeURIComponent(query.w));
  const host=(await headers()).get("host"),secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
  const [guide,records,session]=await Promise.all([
    db.workshop.findFirst({where:{id:"council-demo",passkeyLabWorkshop:{is:null}},select:{id:true,title:true,question:true}}),
    listPublicRecords(db),
    host===new URL(passkeyLabConfig().origin).host ? getLabSession(db,secret) : null,
  ]);
  const active=session?.labMembership==="ACTIVE";
  const personal=active?(await circleDirectory(db,secret)).items.filter(c=>c.joined||c.saved):[];
  return <WorkspaceFrame active="explore" title="EXPLORE" account={session?.handle}>
    <main className="content product-content">
      <section className="discovery-hero">
        <div>
          <h1>What could we <em>solve together?</em></h1>
          <p>Trace a shared problem to its causes. Compare evidence, challenge assumptions and design a solution worth testing.</p>
          <div className="hero-actions">
            <a className="primary" href={active?"/account-workshops":"/workshop"}>{active?"My workshops":"Try the guided workshop"} <span aria-hidden="true">→</span></a>
            <a className="hero-secondary" href={active?"/verify#rules":"/passkeys"}>{active?"Read the participation rules":"Try membership"}</a>
          </div>
        </div>
        <img src="/flower-of-life.svg" alt="" className="hero-mark" aria-hidden="true"/>
      </section>
      <FeaturedCircles items={(personal.length?personal:examples).slice(0,3)}/>
      <div className="preview-status"><span className="preview-dot" aria-hidden="true"/><div><strong>Local development preview</strong><p>Use fictional data only. Passkey access is working; unique-human verification and live Midnight integration are not yet enabled.</p></div><a href="/labs">Explore the research →</a></div>
      <div className="discovery-layout">
        <DiscoveryList guide={guide} records={records}/>
        <div className="directory-side">
          <PhasePath/>
          <section className="journey-card membership-card">
            <h3>{active?"Your next discussion":"Participation, not popularity"}</h3>
            <p>{active?"Your private workshops and turn reminders are kept separate from the public directory.":"A passkey controls an account. Demo membership grants a turn in a workshop. Neither establishes proof of a unique human."}</p>
            <a className="directory-link" href={active?"/account-workshops":"/passkeys"}>{active?"View my workshops":"Explore membership"} →</a><p><a href="/verify#rules">Read the participation rules</a></p>
          </section>
        </div>
      </div>
    </main>
  </WorkspaceFrame>;
}
