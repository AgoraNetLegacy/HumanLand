import {NextAction} from "../components/next-action";
import { demoEnabled } from "@/lib/demo";
import { WorkspaceFrame } from "../components/navigation";
export const dynamic="force-dynamic";
export default function Labs(){
  if(!demoEnabled())return <main className="disabled"><h1>HumanLand research</h1><p>Available in local development only.</p></main>;
  return <WorkspaceFrame active="labs" title="DEMO & RESEARCH">
    <main className="content product-content">
      <div className="page-intro"><h1>Demo &amp; research</h1><p>Explore HumanLand with fictional data. These exercises are separate from your private workshops.</p></div>
      <NextAction title="Try a discussion on your own" description="Switch between three fictional participants to practice writing, replying and reviewing a finding." href="/workshop" label="Try the guided workshop"/>
      <div className="research-grid">
        <article className="directory-card"><span className="status-tag">Interactive experiment</span><h2>Facilitator lab</h2><p>Explore 500 fictional contributions on clean water. Find a lone objection among repeated claims and challenge suggested links.</p><a className="directory-link" href="/labs/reasoning">Explore the reasoning map →</a></article>
        <article className="directory-card"><span className="status-tag">Recorded trial</span><h2>Admission comparison</h2><p>See when two witnesses help, when a participant loses access and how one operator can still get two turns.</p><a className="directory-link" href="/labs/admission">Compare admission methods →</a></article>
        <article className="directory-card"><span className="status-tag">Simulation</span><h2>Humanity Lab</h2><p>Explore an application, independent approvals and an appeal. No human verification or private credential is issued.</p><a className="directory-link" href="/humanity">Open Humanity Lab →</a></article>
        <article className="directory-card"><span className="status-tag">Local implementation</span><h2>Passkeys &amp; invitations</h2><p>Try distinct accounts, fictional memberships, one-use invitations and recovery. This is not unique-human admission.</p><a className="directory-link" href="/passkeys">Open membership →</a></article>
        <article className="directory-card"><span className="status-tag under-review">Separate experiment</span><h2>Midnight</h2><p>Scoped fictional entitlements were tested on an isolated development network. No public testnet deployment or live app integration has been confirmed.</p><a className="directory-link" href="/midnight">View recorded Midnight exercise →</a></article>
      </div>
    </main>
  </WorkspaceFrame>;
}
