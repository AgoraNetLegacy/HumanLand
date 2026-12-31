import {FindingExercise} from "../../components/finding-check";
import {CorrectionExample} from "../../account-workshops/correction-trails";
import EndorsementPractice from "./endorsement";
import {waterInquiry} from "@/lib/issues/water-inquiry";
import {waterId} from "@/lib/issues/claim-review";
import { notFound } from "next/navigation";
import { demoEnabled } from "@/lib/demo";
import { waterQuestion, waterTrial } from "@/lib/water-trial";
import { measureTrial } from "@/lib/facilitator-trial.mjs";
import { WorkspaceFrame } from "../../components/navigation";
import { ReasoningMap } from "../../components/reasoning-map";

export const dynamic="force-dynamic";

export default function FacilitatorLab(){
  if(!demoEnabled())notFound();
  const trial=measureTrial();
  const {map,walk,before,after}=waterInquiry();
  function example(item:typeof map,value:number){
    return {claim:{issue:waterId,edition:item.edition,digest:item.digest,field:"observed" as const,value},
      finding:item.source.finding,limit:item.source.limit};
  }
  const {items,sentinels}=waterTrial();
  const campaign=items.find(i=>i.id===sentinels.find(s=>s.role==="campaign")!.id)!;
  const sample=items.filter(i=>i.phase===campaign.phase&&i.body===campaign.body).slice(0,13);
  const {PARAPHRASE,DISPUTE,UNRELATED}=trial.counts;
  return <WorkspaceFrame active="labs" title="FACILITATOR LAB">
    <main className="content product-content membership-content">
      <a href="/labs">← Demo &amp; research</a>
      <h1>Can one objection survive a crowd?</h1>
      <p>{trial.participants} fictional participants · {trial.rounds} rounds · {trial.originals} contributions · {trial.ideas} distinct cards</p>
      <p>In each round, 25 accounts repeat a campaign statement and 13 rephrase it. One account repeats the exact words with a disputing source. Find it under <strong>Challenges</strong>. Look under <strong>Questions</strong> for a concern raised only once.</p>
      <p>All statements and citations are invented, including deliberately misleading claims. No model runs on this page.</p>
      <ReasoningMap items={items} question={waterQuestion} lab/>
      <FindingExercise items={sample}/>
      <EndorsementPractice before={example(map,before)} after={example(walk,after)}/>
      <CorrectionExample/>
      <section className="review-box">
        <h2>Did the map connect the right ideas?</h2>
        <p>Out of 30 hand-labelled comparisons, the map linked {PARAPHRASE.suggested} of {PARAPHRASE.total} paraphrases,
          {" "}{DISPUTE.suggested} of {DISPUTE.total} disputes and {UNRELATED.suggested} of {UNRELATED.total} unrelated pairs.
          {" "}{trial.checksPassed} of {trial.checksTotal} checks passed for repeated statements, disputed sources and lone questions.</p>
        <details><summary>Inspect all 30 test pairs</summary>
          <ol>{trial.results.map((r,i)=><li key={i}>
            <strong>{r.expected} · {r.found?"Linked":"No link"}</strong>
            <p>{r.left}<br/>{r.right}</p>
            Other suggestions for the first statement (ungraded) · {r.otherSuggestions}
          </li>)}</ol>
        </details>
        <p>On the easier district templates, {trial.audit.hits} of {trial.audit.related} pairs with the same topic were linked across places.
          The map also linked {trial.audit.extra} of {trial.audit.controls} pairs about different topics. Check the location before drawing conclusions.</p>
        <p>These checks measure discoverability on a small scripted fixture. They cannot determine truth, actual participation or performance on new discussions.</p>
      </section>
    </main>
  </WorkspaceFrame>;
}
