import type { Metadata } from "next";
import VerifyRecord from "./panel";

export const metadata:Metadata={title:"Verify a public record · HumanLand",description:"Check a published HumanLand record locally, without uploading it."};

export default function VerifyPage(){
 return <main className="disabled" style={{maxWidth:850,margin:"0 auto",padding:"2rem"}}>
  <a href="/">← Return to HumanLand</a>
  <h1>Verify a public record</h1>
  <p>Check whether a published HumanLand JSON file matches its SHA-256 checksum. You can also compare it with a checksum you saved independently of the file.</p>
  <VerifyRecord/>
  <section className="review-box">
   <h2>What does a matching checksum establish?</h2>
   <p>It establishes that the reviewed data matches the reference checksum. If the file and its embedded checksum were both replaced, an internal match alone will not detect that. A reference kept independently is needed to detect replacement.</p>
   <p>Neither check verifies truth, authorship, consent, human uniqueness, privacy, or a Midnight transaction. It also cannot establish what source code a deployed server actually runs.</p>
  </section>
  <section className="review-box">
   <h2>Inspect and reproduce</h2>
   <p>HumanLand is intended to be open source under AGPL-3.0. The project repository is presently in private development; public access and a release are separate owner decisions.</p>
   <p><a href="https://github.com/AgoraNetLegacy/HumanLand">HumanLand source repository</a> · <a href="https://github.com/AgoraNetLegacy/HumanLand/pull/1">Current draft review</a></p>
   <p>For verification outside this site, use the offline command documented in the repository. It uses the same versioned record format and does not contact a server.</p>
  </section>
 </main>
}
