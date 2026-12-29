import {inquiryValues} from "@/lib/values";
import {ValueLinks} from "@/app/components/value-links";
import {readerAccount} from "../../../components/reader-account";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {readSample} from "@/lib/investigations/housing";
import {WorkspaceFrame} from "../../../components/navigation";
import {Calculator, PrivateQuestion} from "./calculator";
import s from "./housing.module.css";

export const dynamic = "force-dynamic";
export const metadata = {title: "Rent exercise · HumanLand", robots: {index: false}};

export default async function Page({params}: {
  params: Promise<{id: string; edition: string}>;
}) {
  if (!demoEnabled()) notFound();
  const {id, edition} = await params;
  const sample = readSample(id, edition);
  if (!sample) notFound();
  const {assumptions, source} = sample;

  return <WorkspaceFrame account={await readerAccount()} active="challenges" title="HOUSING">
    <main className={"content product-content "+s.reader}>
      <nav className={s.back} aria-label="Exercise navigation">
        <a href="/">← Explore</a>
        <a href="/challenges">All world challenges</a>
      </nav>
      <header className={s.intro}>
        <span className={s.tag}>Fictional example · {sample.place} · {sample.currency}</span>
        <h1>{sample.question}</h1>
        <p>{sample.household} All the numbers are invented for practice.</p>
        <a href="#sources">Where did the numbers come from? ↓</a>
      </header>

      <ValueLinks entry={inquiryValues.housing} why/>
      <Calculator initial={assumptions}/>
      <section id="sources" tabIndex={-1} className={s.sources} aria-labelledby="source-title">
        <span className={s.tag}>Source · Edition {sample.edition} · {source.date}</span>
        <h2 id="source-title">{source.title}</h2>
        <p>{source.publisher} · {sample.period}. {source.method}</p>
        <p><strong>Starting values</strong> · Each person earns ${assumptions.wage} an hour for {assumptions.hours} hours
          a week and {assumptions.weeks} weeks a year. The home costs ${assumptions.rent.toLocaleString("en-CA")} a month.
          The comparison uses {assumptions.percent}% of household income before tax.</p>
        <p><strong>Limit</strong> · {source.limitation}</p>
        <details>
          <summary>Who chose this example?</summary>
          <p>{source.conflicts} {source.rights} This exercise has no independent market review.</p>
          <p>To suggest a correction, include the edition and field in a project issue. Use fictional values only.</p>
        </details>
      </section>
      <section className={s.questions} aria-labelledby="challenge-title">
        <h2 id="challenge-title">What would you check next?</h2>
        <div>
          <div><h3>Question the benchmark</h3><p>{sample.challenge}</p><p>{sample.alternative}</p></div>
          <div><h3>Find the missing evidence</h3><p>{sample.missing}</p></div>
        </div>
      </section>
      <PrivateQuestion edition={sample.edition}/>
      <a href="#calculator">↑ Return to the calculator</a>
    </main>
  </WorkspaceFrame>;
}
