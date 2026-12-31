import { notFound } from "next/navigation";
import { demoEnabled } from "@/lib/demo";
import { WorkspaceFrame } from "../../components/navigation";
import Comparison from "./comparison";

export const dynamic="force-dynamic";

export default function AdmissionPage(){
  if (!demoEnabled()) notFound();
  return <WorkspaceFrame active="labs" title="ADMISSION COMPARISON">
    <main className="content product-content membership-content">
      <a href="/labs">← Demo &amp; research</a>
      <h1>Who gets a turn?</h1>
      <p>Two seats, two invitations and two contributions can still mean one operator.
        Compare recorded fictional trials below. Changing the scenario only changes this view.</p>
      <Comparison/>
      <section className="review-box">
        <h2>What can we conclude?</h2>
        <p>One membership gets one turn in this lab. Witnesses can withhold invitations when counts disagree.
          Matching totals cannot show who received a code, who controls an account or whether someone joined elsewhere.</p>
        <p>Passkeys demonstrate account control. These trials use synthetic sessions and assume the operators behind them.
          They cannot measure human uniqueness or predict how often someone would be excluded.</p>
        <h3>Reproduce the comparison</h3>
        <p>With dependencies installed, run <code>npm run db:generate</code> and <code>npm run admission:trial</code>.
          The trial checks a fresh local database against the recorded results and removes the temporary database.</p>
      </section>
    </main>
  </WorkspaceFrame>;
}
