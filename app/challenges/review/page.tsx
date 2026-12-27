import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {db} from "@/lib/db";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {evidenceBoard} from "@/lib/investigations/review";
import {dependencyQuestions} from "@/lib/investigations/dependencies";
import {linksFor} from "@/lib/investigations/links";
import {issues} from "@/lib/investigations/review-targets";
import {WorkspaceFrame} from "../../components/navigation";
import Queue from "./queue";
import s from "./review.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Evidence review · HumanLand"};

export default async function Page({searchParams}:{searchParams:Promise<{topic?:string;link?:string;dependency?:string}>}){
  if(!demoEnabled()||(await headers()).get("host")!==new URL(passkeyLabConfig().origin).host)notFound();
  const {topic,link,dependency}=await searchParams;
  const issue=issues.find(item=>item.topic===topic);
  const connection=issue&&linksFor(issue.label).find(edge=>edge.id===link);
  const question=issue&&dependencyQuestions(issue.label).find(q=>q.id===dependency);
  if(dependency!==undefined&&(!question||link!==undefined))notFound();
  if(link!==undefined&&!connection)notFound();
  if(topic!==undefined&&!issues.some(issue=>issue.topic===topic))notFound();
  const board=await evidenceBoard(db,(await cookies()).get("humanland-passkey-lab-session")?.value);
  return <WorkspaceFrame title="EVIDENCE REVIEW" active="challenges" account={board?.handle}>
    <main className={"content product-content "+s.main}>
      <a href="/challenges#topics">← World challenges</a>
      <h1>Evidence review</h1>
      <p>Check sources together before recommending a change. Reviews never update the displayed statistics automatically.</p>
      {board?<Queue board={board} topic={topic} reference={connection?.reference??question?.reference} dependency={!!question}/>:<section>
        <h2>Join the local demo to contribute</h2>
        <p>Sign in and activate your membership in a new tab. Return here and reload to keep your selected issue.</p>
        <a href="/passkeys?start=1" target="_blank" rel="noopener noreferrer">Open membership ↗</a>
      </section>}
    </main>
  </WorkspaceFrame>;
}
