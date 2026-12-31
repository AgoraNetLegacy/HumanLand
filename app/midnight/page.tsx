import { demoEnabled } from "@/lib/demo";
import { checkedMidnightEvidence } from "@/lib/midnight-evidence";
import { WorkspaceFrame } from "../components/navigation";

export const dynamic="force-dynamic";
const labels:Record<string,string>={
  "deploy-round-1":"Primary round contract deployed",
  "alice-first":"Alice uses a primary turn",
  "alice-repeat":"Alice attempts another primary turn",
  "outsider":"An unadmitted credential attempts a turn",
  "ben-first":"Ben uses a primary turn",
  "deploy-round-2":"Response round contract deployed",
  "alice-next-round":"Alice uses a response turn",
};

export default function MidnightEvidencePage(){
  if(!demoEnabled())return <main className="disabled"><h1>Midnight evidence</h1><p>Available in local development only.</p></main>;
  let result:ReturnType<typeof checkedMidnightEvidence>;
  try {result=checkedMidnightEvidence()} catch {
    return <WorkspaceFrame active="labs" title="MIDNIGHT"><main className="content product-content"><h1>Recorded evidence unavailable</h1><p>The local consistency check did not pass. Do not rely on this evidence until it has been reviewed.</p></main></WorkspaceFrame>;
  }
  const {evidence,check,sha256}=result;
  return <WorkspaceFrame active="labs" title="MIDNIGHT · RECORDED EXERCISE">
    <main className="content product-content">
      <div className="page-intro"><a href="/labs" className="directory-link">← Demo &amp; research</a><h1>Private speaking turns</h1><p>How Midnight could enforce one turn per admitted credential without placing discussion text or personal information on a public ledger.</p></div>
      <div className="preview-status"><span className="preview-dot"/><div><strong>Recorded isolated devnet exercise · 21 December 2026</strong><p>Not a live blockchain connection. The local network was erased after the test. No public testnet deployment or human verification is established.</p></div><a href="https://github.com/AgoraNetLegacy/HumanLand/actions/runs/50932614708">View recorded CI run ↗</a></div>
      <div className="midnight-metrics">
        <div className="directory-card"><strong>{check.entries}</strong><span>Distinct round scopes</span></div>
        <div className="directory-card"><strong>{evidence.events.filter(e=>e.status==="SucceedEntirely"&&!e.step.startsWith("deploy-")).length}</strong><span>Accepted fictional turns</span></div>
        <div className="directory-card"><strong>{evidence.events.filter(e=>e.outcome==="rejected-before-confirmation").length}</strong><span>Rejected attempts</span></div>
        <div className="directory-card"><strong>{check.consistent?"Pass":"Fail"}</strong><span>Internal consistency check</span></div>
      </div>
      <div className="midnight-layout">
        <section className="directory-card">
          <h2>What the recorded test did</h2>
          <p>Three fictional credential commitments belonged to a fixed cohort. The primary and response rounds used separate scoped contracts.</p>
          <ol className="midnight-events">{evidence.events.map(event=><li key={event.step}>
            <span className={"event-icon "+(event.outcome?"rejected":"")} aria-hidden="true">{event.outcome?"×":"✓"}</span>
            <div><strong>{labels[event.step]||event.step}</strong><p>{event.outcome?"Rejected before confirmation":"Confirmed on the isolated ledger"}{event.blockHeight!==undefined?" · Block "+event.blockHeight:""}</p>{event.txId&&<details><summary>Recorded transaction</summary><code>{event.txId}</code></details>}</div>
          </li>)}</ol>
        </section>
        <section className="directory-card">
          <h2>Two scopes, two allowances</h2>
          {evidence.scopeManifest.entries.map(entry=><article className="scope-card" key={entry.scope}><span className="status-tag">{entry.descriptor.kind==="PRIMARY"?"Initial contribution":"Response"}</span><h3>{entry.descriptor.round}</h3><dl><dt>Canonical scope</dt><dd><code>{entry.scope}</code></dd><dt>Contract address</dt><dd><code>{entry.address}</code></dd></dl></article>)}
          <p>A new authorized round grants a separate allowance. A second contract for the same logical round would be a risk; an independently agreed mapping is required.</p>
        </section>
      </div>
      <section className="review-box midnight-review">
        <h2>Inspect the evidence independently</h2>
        <p>The included checker recomputes scope hashes and checks the selected transaction fields for consistency. It reports <strong>networkVerified: false</strong>. A consistent file can be fabricated; this check does not independently verify a ledger or finality.</p>
        <a href="/api/demo/midnight-evidence" className="primary button-link">Download recorded JSON ↓</a> · <a href="https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab/midnight-demo">Contract, checker and reproduction instructions ↗</a>
        <details className="record-check"><summary>File SHA-256</summary><code>{sha256}</code><p>Compare this with the separately recorded reference in the project README.</p></details>
        <h3>What remains</h3><p>Public testnet wallet synchronization, independently verified receipts, application-to-contract binding, private credential issuance, recovery and unique-human admission. The local platform still enforces turns in its database.</p>
      </section>
    </main>
  </WorkspaceFrame>;
}
