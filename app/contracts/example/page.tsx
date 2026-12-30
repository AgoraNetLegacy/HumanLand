import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {exampleOne,exampleTwo} from "@/lib/contract-terms";
import {gamblingTopic,statements,publicHealth} from "@/lib/investigations/gambling";
import {WorkspaceFrame} from "@/app/components/navigation";
import {readerAccount} from "@/app/components/reader-account";
import {Compare,Related,TermsView} from "../terms";
import s from "../contracts.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Public revenue and human wellbeing · HumanLand"};

export default async function Example({searchParams}:{searchParams:Promise<{edition?:string}>}){
  if(!demoEnabled())notFound();
  const {edition="2"}=await searchParams;
  if(edition!=="1"&&edition!=="2")notFound();
  const terms=edition==="2"?exampleTwo:exampleOne;
  return <WorkspaceFrame active="contracts" title="LIVING SOCIAL CONTRACTS" account={await readerAccount()}>
    <main className={"content product-content "+s.main}>
      <a href="/contracts">← Living Social Contracts</a>
      <header className={s.hero}>
        <small>Illustrative proposal · Version {edition} of 2</small>
        <h1>{terms.title}</h1>
        <p className={s.lead}>{terms.principle}</p>
        <p>These two editorial drafts illustrate a possible agreement. No workshop, vote or public body has approved them.</p>
        <nav className={s.tabs} aria-label="Example versions">
          <a href="/contracts/example?edition=1" aria-current={edition==="1"?"page":undefined}>1 · Disclose funding</a>
          <a href="/contracts/example?edition=2" aria-current={edition==="2"?"page":undefined}>2 · Protect services</a>
        </nav>
      </header>
      <Related topic={gamblingTopic}/>
      <Compare before={exampleOne} after={exampleTwo} label="Compare versions 1 and 2"/>
      <h2>Proposed terms</h2>
      <TermsView terms={terms}/>
      <section className={s.card}>
        <h2>Challenge the proposal</h2>
        <p>Would a new disclosure change spending decisions? Compare a reporting trial with an independent audit. Trace the funds to a specific service before claiming it is at risk.</p>
        <a href={statements} target="_blank" rel="noopener noreferrer">BCLC · 2024/25 accounts ↗</a>
        <a href={publicHealth} target="_blank" rel="noopener noreferrer">WHO · Gambling and health ↗</a>
        <p>The workshop link opens the original question. Members can edit it before starting. No text, scenario choices or personal information from this page are submitted.</p>
        <a className={s.primary} href={"/account-workshops?topic="+gamblingTopic}>Start from the question →</a>
        <a href={"/challenges/review?topic="+gamblingTopic+"#compose"}>Question the evidence →</a>
      </section>
    </main>
  </WorkspaceFrame>;
}
