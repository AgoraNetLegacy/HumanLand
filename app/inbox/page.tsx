import CorrectionCard from "./correction-card";
import {FindingControls} from "./controls";
import {cookies,headers} from "next/headers";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {loadInbox} from "@/lib/inbox";
import {updateOnly} from "@/lib/community-db";
import {CommunityUpdate} from "../components/community-update";
import {WorkspaceFrame} from "../components/navigation";
import Inbox from "./inbox";

export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{view?:string;record?:string;review?:string}>}){
  if(!demoEnabled())notFound();
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const {view,record,review}=await searchParams;
  const account=await loadInbox(db,secret,review).catch(updateOnly);
  const selected=account&&typeof record==="string"&&record.length<=128?await db.finding.findFirst({
    where:{workshopId:record},orderBy:{version:"desc"},select:{version:true,invalidatedAt:true,workshop:{select:{title:true}}}
  }):null;
  return <WorkspaceFrame active="inbox" title="PRIVATE INBOX" account={account?.handle}>
    <main className="content product-content" data-inbox={account===undefined?"restart":"ready"}>
      {account===undefined?<CommunityUpdate section="Inbox"/>:!account?<section className="page-intro">
        <h1>Inbox</h1>
        <p>Sign in and activate a fictional membership to follow topics, save findings and see your upcoming turns.</p>
        <a className="primary button-link" href="/passkeys?start=1">Continue to membership →</a>
      </section>:<>
        {record&&(selected?<section className="review-box">
          <h2>{selected.workshop.title}</h2>
          <p>Version {selected.version} · {selected.invalidatedAt?"Under review":"Follow to receive future corrections and updates."}</p>
          <FindingControls key={account.handle+record} handle={account.handle} item={{...account.activity.records.find(r=>r.id===record),id:record,version:selected.version,underReview:!!selected.invalidatedAt}}/>
        </section>:<p role="status">This public record is unavailable.</p>)}
        {review&&(account.review?<CorrectionCard key={account.handle+account.review.key} handle={account.handle} review={account.review}/>
          :<p role="status">This review is unavailable. Check your current subscriptions.</p>)}
        <Inbox key={account.handle} handle={account.handle} activity={account.activity} view={view} selected={selected?record:undefined}/></>}
    </main>
  </WorkspaceFrame>;
}
