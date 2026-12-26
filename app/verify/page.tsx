import type { Metadata } from "next";
import LibraryPanel from "./library-panel";
import VerifyRecord from "./panel";
import { WorkspaceFrame } from "../components/navigation";

export const metadata:Metadata={title:"Verify a public record · HumanLand",description:"Check a published HumanLand record locally, without uploading it."};

export default function VerifyPage(){
 return <WorkspaceFrame active="verify" title="VERIFY A RECORD"><main className="content product-content membership-content">
  <a href="/">← Return to HumanLand</a>
  <h1>Verify a public record</h1>
  <p>Choose the kind of file you saved. Checks run in this browser without uploading the file.</p>
  <nav className="file-choices" aria-label="Choose a file type">
   <a href="#finding">Workshop finding ↓</a>
   <a href="#library">World challenges download ↓</a>
   <a href="#rules">Participation rules ↓</a>
  </nav>
  <div id="finding" tabIndex={-1}><VerifyRecord/></div>
  <LibraryPanel/>
  <section className="review-box">
   <h2>What does a matching checksum establish?</h2>
   <p>It establishes that the reviewed data matches the reference checksum. If the file and its embedded checksum were both replaced, an internal match alone will not detect that. A reference kept independently is needed to detect replacement.</p>
   <p>Neither check verifies truth, authorship, consent, human uniqueness, privacy, or a Midnight transaction. The <a href="/midnight">recorded Midnight exercise</a> is a separate local consistency check. It also cannot establish what source code a deployed server actually runs.</p>
  </section>
  <section className="review-box" id="rules">
   <h2>Participation rules in this preview</h2>
   <dl className="rules-list">
    <div><dt>Admission</dt><dd>Use a fictional pseudonym and passkey. Invitations create demo membership, not proof of a unique human. No legal identity, ID document or payment is requested.</dd></div>
    <div><dt>Ideas and evidence</dt><dd>Judge claims by their reasoning, sources and counterexamples. Repeating a claim gives it no extra weight. The idea view groups matching wording after reveal. Open the originals to check each source or switch to chronological order.</dd></div>
    <div><dt>Decisions</dt><dd>Polls describe the preferences of eligible memberships. They cannot decide factual questions or approve a finding. Consequential decisions require stronger safeguards than ordinary discussion.</dd></div>
    <div><dt>Equal opportunity</dt><dd>One recorded contribution or pass per round per active account-backed demo membership. Initial contributions are kept private until the facilitator opens responses. Responses have their own allowance. Likes do not buy turns.</dd></div>
    <div><dt>Independent review</dt><dd>Another participant must approve a proposed phase finding after the challenge window and after open objections are addressed. The demo has an explicit early-end control for testing.</dd></div>
    <div><dt>Moderation and appeals</dt><dd>Reports and appeals use a separate human-review workflow. Restricted material is not automatically public. The operator can inspect the local database; this is not an anonymous or confidential hosting guarantee.</dd></div>
    <div><dt>Publication</dt><dd>Every workshop member must consent to the exact public draft. Account workshops append corrections and follow-ups as new versions with a public change note. Every new preview requires fresh consent. Reopening a phase marks earlier conclusions under review.</dd></div>
    <div><dt>Automation and Midnight</dt><dd>The intended rule is human-controlled participation and decisions. No AI decision agent is implemented; the demo does not prove that accounts are operated by humans. The scoped Midnight experiment is separate from the platform. No verified-human, public testnet or bot-proof claim is made.</dd></div>
   </dl>
  </section>
  <section className="review-box">
   <h2>Inspect and reproduce</h2>
   <p>HumanLand is open source under AGPL-3.0. This demonstration uses fictional data on localhost.</p>
   <p><a href="https://github.com/AgoraNetLegacy/HumanLand">HumanLand source repository</a> · <a href="https://github.com/AgoraNetLegacy/HumanLand/pull/1">Current draft review</a></p>
   <p>See the <a href="https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/docs/DEMO-GUIDE.md#check-a-saved-issue-edition-locally">offline instructions</a> to check saved files with the demo stopped.</p>
  </section>
 </main></WorkspaceFrame>
}
