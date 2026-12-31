import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {WorkspaceFrame} from "../../../components/navigation";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {findIssue} from "@/lib/issues/library";
import {reviewBoard} from "@/lib/issues/review";
import {ArchiveNotice,archiveFailure} from "../../notice";
import BoardPanel from "./panel";
import s from "../../library.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Correction review · HumanLand",robots:{index:false,follow:false}};

export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const issue=findIssue(id);
  if(!demoEnabled()||!issue||(await headers()).get("host")!==new URL(passkeyLabConfig().origin).host)notFound();
  const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
  const board=await reviewBoard(db,secret,id).catch(archiveFailure);
  if(board==="restart")return <ArchiveNotice update/>;
  if(board===undefined)return <ArchiveNotice/>;
  return <WorkspaceFrame active="challenges" title="CORRECTION REVIEW" account={board?.handle}>
    <main className={"content product-content "+s.main} data-topic={issue.topic}>
      <a href={"/challenges/"+id}>← Current edition</a>
      {board?<BoardPanel board={board}/>:<section className={s.guide}>
        <h1>Review a correction</h1>
        <p>Read the case without signing in. Proposing or reviewing a change requires an active demo membership. Return to this page after signing in.</p>
        <a className={s.action} href="/passkeys">Continue to membership →</a>
      </section>}
    </main>
  </WorkspaceFrame>;
}
