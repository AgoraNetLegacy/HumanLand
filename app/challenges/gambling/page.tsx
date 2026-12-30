import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {fiscal,statements,announcement,publicHealth,gamblingTopic} from "@/lib/investigations/gambling";
import {promptTemplate} from "@/lib/investigations/categories";
import {promptValues} from "@/lib/prompt-values";
import {ValueLinks} from "@/app/components/value-links";
import {WorkspaceFrame} from "@/app/components/navigation";
import {readerAccount} from "@/app/components/reader-account";
import {Figure} from "@/app/components/figure";
import {figure} from "@/lib/figures";
import Comparison from "./comparison";
import s from "./gambling.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Gambling revenue and public services · HumanLand"};
const cash=(thousands:number)=>figure(thousands*1000,"CAD");
const rows=[
  ["BCLC revenue",fiscal.revenue],
  ["Expenses",fiscal.expenses],
  ["Indirect tax expense",fiscal.indirectTax],
  ["Net income",fiscal.netIncome],
  ["Federal payment",fiscal.federal],
  ["Distribution to B.C.",fiscal.distribution]
] as const;

export default async function Gambling(){
  if(!demoEnabled())notFound();
  const topic=promptTemplate(gamblingTopic)!;
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES" account={await readerAccount()}>
    <main className={"content product-content "+s.main}>
      <a href={"/challenges#"+gamblingTopic}>← World challenges</a>
      <header className={s.hero}>
        <small>British Columbia · Public finance &amp; health</small>
        <h1>{topic.question}</h1>
        <p>Start with one public operator’s accounts. Test a smaller distribution, then ask what evidence would connect a budget decision to people’s wellbeing.</p>
        <a href="#scenario" className={s.primary}>Try a funding scenario ↓</a>
        <a href="#health">Examine the health evidence ↓</a>
      </header>
      <ValueLinks entry={promptValues.get(gamblingTopic)} why/>
      <section className={s.split} aria-labelledby="ledger-title">
        <div>
          <small>Recorded figures · 2024/25</small>
          <h2 id="ledger-title">What reached the province?</h2>
          <p>The British Columbia Lottery Corporation (BCLC) reported about <b>{cash(fiscal.revenue).short}</b> in revenue across its products. Expenses and indirect tax reduce that to net income. Subtract the federal payment to find the provincial distribution.</p>
          <p>The distribution includes revenue sharing with First Nations. The accounts also record about <b>{cash(fiscal.cashPaid).short}</b> in cash payments to B.C. ({cash(fiscal.cashPaid).exact}). Timing differences explain why the two measures differ.</p>
          <a href={statements+"#page=76"} target="_blank" rel="noopener noreferrer">BCLC audited accounts · note 20 ↗</a>
        </div>
        <div className={s.ledger}>
          <small>Year ended 31 March 2025 · CAD</small>
          <dl>{rows.map(([label,n],i)=><div key={label}>
            <dt>{label}</dt><dd><Figure value={n*1000*([1,2,4].includes(i)?-1:1)} unit="CAD"/></dd>
          </div>)}</dl>
          <a href={statements} rel="noopener noreferrer" target="_blank">Income and equity statements · pp. 5–6 ↗</a>
        </div>
      </section>
      <p className={s.note}><b>What remains unknown</b> · The total covers more than casinos. It cannot tell us what share came from harmful play, how much treatment costs, or whether a particular service depends on this money.</p>
      <Comparison/>
      <section id="health" aria-labelledby="health-title">
        <small>Public health · Two different questions</small>
        <h2 id="health-title">What would count as less harm?</h2>
        <div className={s.split}>
          <div>
            <h3>Households</h3>
            <p>The World Health Organization describes financial distress, mental health harms and strain on relationships. It also identifies a possible conflict when governments receive gambling income. This global evidence cannot establish what drove a B.C. decision.</p>
            <a href={publicHealth} target="_blank" rel="noopener noreferrer">WHO · 2 December 2024 ↗</a>
            <p>Compare repeated, independent surveys of household distress with changes in unregulated play. Lower income at one operator could mean customers moved elsewhere.</p>
            <a href="/challenges#question-gambling-distress">Explore gambling and mental health →</a>
          </div>
          <div>
            <h3>Access to care</h3>
            <p>In March 2026, B.C. announced a change to gambling support services for April. An announcement records intent. It cannot verify an opening, shorter waits or recovery.</p>
            <a href={announcement} target="_blank" rel="noopener noreferrer">B.C. announcement · 25 March 2026 ↗</a>
            <p>Compare referrals, actual starts, waits and follow-up before and after the change. Check who dropped out. Use public totals and flag missing periods or changes in eligibility.</p>
            <a href="/challenges#question-treatment-access">Examine treatment availability →</a>
          </div>
        </div>
      </section>
      <section className={s.debate} aria-labelledby="debate-title">
        <small>Open to challenge · Editorial interpretation</small>
        <h2 id="debate-title">Does public income affect prevention?</h2>
        <p><b>One concern</b> · Budget pressure could discourage stronger safeguards. Look for records showing that revenue forecasts actually influenced a prevention decision.</p>
        <p><b>A competing explanation</b> · A regulated service could protect personal choice and fund safeguards. Look for decisions that went ahead despite a projected loss, then check independent measures of harm.</p>
        <p><b>Freedom and Compassion</b> · When would a spending limit protect a family, and when would it restrict a choice without reducing harm? Compare voluntary and mandatory limits with changes in debt and use of other platforms.</p>
        <p><b>A test of accountability</b> · Compare published budget forecasts with actual spending, including revenue sharing, treatment and prevention. Ask who commissioned each study and who could delay publication. Would independent reporting change the decision?</p>
        <a href={"/challenges/dependencies?topic="+gamblingTopic}>Examine the system →</a>
        <a href={"/challenges/connections?topic="+gamblingTopic}>Test the connections →</a>
      </section>
      <section className={s.debate} aria-labelledby="promise-title">
        <small>Living Social Contracts · Illustration</small>
        <h2 id="promise-title">What could a public body promise?</h2>
        <p>Compare a promise to report gambling income with a second proposal that adds a plan for protecting services.</p>
        <a href="/contracts/example">Compare the proposed terms →</a>
      </section>
      <section aria-labelledby="next-title">
        <h2 id="next-title">What can you verify?</h2>
        <p>Find a dated budget line tracing the income to a specific service. Include the funding agreement, time period and any limits. Leave out personal details.</p>
        <a className={s.primary} href={"/challenges/review?topic="+gamblingTopic+"#compose"}>Add or challenge evidence →</a>
        <a href={"/account-workshops?topic="+gamblingTopic}>Prepare a workshop →</a>
        <p>Reading and trying scenarios are open to guests. Contributing requires demo membership. The workshop starts with the question alone. Your slider settings stay on this page.</p>
        <small>Sources checked 29 December 2026 · Historical snapshot · No community verdict</small>
      </section>
    </main>
  </WorkspaceFrame>;
}
