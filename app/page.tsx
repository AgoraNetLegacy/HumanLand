import Directory from "./challenges/directory";
import {publishedLibrary,issueUnavailable} from "@/lib/issues/archive";
import {indexIssue} from "@/lib/issues/search";
import {ContributionPaths} from "./contribute/paths";
import {CommunityUpdate} from "./components/community-update";
import {updateOnly} from "@/lib/community-db";
import { FeaturedCircles } from "./circles/cards";
import { examples } from "@/lib/circle-topics.mjs";
import { memberHome } from "@/lib/member-profile";
import PersonalHome from "./profile/home";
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
  const [guide,records,session,library]=await Promise.all([
    db.workshop.findFirst({where:{id:"council-demo",passkeyLabWorkshop:{is:null}},select:{id:true,title:true,question:true}}),
    listPublicRecords(db),
    host===new URL(passkeyLabConfig().origin).host ? getLabSession(db,secret) : null,
    publishedLibrary(db).catch(issueUnavailable),
  ]);
  const active=session?.labMembership==="ACTIVE";
  const personal=active?await memberHome(db,secret).catch(updateOnly):null;
  return <WorkspaceFrame active="explore" title="EXPLORE" account={session?.handle}>
    <main className="content product-content">
      {personal===undefined?<CommunityUpdate/>:personal?<PersonalHome me={personal}/>:<>
      <section className="discovery-hero">
        <div>
          <h1>What could we <em>solve together?</em></h1>
          <p>Trace a shared problem to its causes. Compare evidence, challenge assumptions and design a solution worth testing.</p>
          <div className="hero-actions">
            <a className="primary" href="/passkeys?start=1">{session?"Continue account setup":"Create account or sign in"} <span aria-hidden="true">→</span></a>
            <a className="hero-secondary" href="/workshop">Try the guided workshop</a>
          </div>
        </div>
        <img src="/flower-of-life.svg" alt="" className="hero-mark" aria-hidden="true"/>
      </section>
      </>}
      {library?<Directory items={library.map(indexIssue)}/>:<p role="alert">World challenges are unavailable. <a href="/challenges">Check the local archive</a></p>}
      {personal===null&&<FeaturedCircles items={examples.slice(0,3)}/>}
      <ContributionPaths/>
      <div className="preview-status"><span className="preview-dot" aria-hidden="true"/><div><strong>Local development preview</strong><p>Use fictional data only. Passkey access is working; unique-human verification and live Midnight integration are not yet enabled.</p></div><a href="/labs">Explore the research →</a></div>
      <div className="discovery-layout">
        <DiscoveryList guide={guide} records={records} handle={personal?.handle} preferences={personal?.records}/>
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
