import {dependencyTemplate} from "@/lib/investigations/dependencies";
import {linkTemplate} from "@/lib/investigations/links";
import {promptTemplate} from "@/lib/investigations/categories";
import {inquiryTemplate} from "@/lib/investigations/topics";
import {assuranceEnabled} from "@/lib/participation-assurance";
import {NoteLibrary} from "../components/note-library";
import {publishedLibrary,workshopNotes} from "@/lib/issues/archive";
import {issueDocument,issueTemplate} from "@/lib/issues/library";
import {workshopInbox} from "@/lib/workshop-invitations";
import { circleTemplate } from "@/lib/circles";
import { cookies,headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { getLabSession,passkeyLabConfig,tokenHash } from "@/lib/passkey-lab";
import { listAccountWorkshops,getAccountWorkshop } from "@/lib/account-workshop-lab";
import { WorkshopError } from "@/lib/workshop";
import Panel from "./panel";
import { WorkspaceFrame } from "../components/navigation";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{topic?:string;w?:string;circle?:string;idea?:string;issue?:string;edition?:string;research?:string}>}){
 if(!demoEnabled())return <main className="disabled"><h1>Account workshop</h1><p>Available only in local development.</p></main>;
 const {origin}=passkeyLabConfig(),host=(await headers()).get("host");
 if(host!==new URL(origin).host)return <main className="disabled"><h1>Account workshop</h1><p>Open this experiment at <a href={origin+"/account-workshops"}>{origin}/account-workshops</a>.</p></main>;
 const secret=(await cookies()).get("humanland-passkey-lab-session")?.value,session=await getLabSession(db,secret);
 if(!session || session.labMembership!=="ACTIVE"){
  const keepSelection=Object.keys(await searchParams).length>0;
  const tab=keepSelection?{target:"_blank",rel:"noopener noreferrer"}:{};
  return <WorkspaceFrame active="workshops" title="MY WORKSHOPS" account={session?.handle}>
   <main className="content product-content"><div className="page-intro">
    <h1>My workshops</h1>
    <p>Private workshops require a passkey and active demo membership.</p>
    {keepSelection&&<p>Account setup opens in a new tab. After signing in, return here and reload to continue with your selection.</p>}
    {!session?<div className="hero-actions">
     <a {...tab} className="primary" href="/passkeys?start=1&mode=signin">Sign in with your passkey →</a>
     <a {...tab} href="/passkeys?start=1">Create a demo account</a>
    </div>:<a {...tab} className="primary button-link" href="/passkeys?start=1">Continue to membership →</a>}
    <p>Practicing on your own? <a href="/workshop">Try the guided workshop instead</a> to play every role with fictional participants.</p>
   </div></main>
  </WorkspaceFrame>;
 }
 try {
  const expiry=await db.passkeyLabSession.findUnique({where:{id:tokenHash(secret!)},select:{expiresAt:true}});
  const list=await listAccountWorkshops(db,secret),query=await searchParams;
  const invitations=await workshopInbox(db,secret,session.handle);
  const fromIssue=query.issue!==undefined||query.edition!==undefined;
  const ref=typeof query.research==="string"?/^(HL-[A-Z]+-[0-9]{4})\.([1-9][0-9]{0,5})$/.exec(query.research):null;
  if(query.research!==undefined&&(!ref||!query.w||fromIssue||query.circle!==undefined||query.idea!==undefined))
    throw new WorkshopError("Choose one research edition and workshop.",404);
  const issueId=ref?.[1]??query.issue;
  const library=typeof issueId==="string"?await publishedLibrary(db,issueId):undefined;
  const selection=fromIssue&&library?issueTemplate(query.issue,query.edition,library):undefined;
  const file=library&&issueDocument(issueId,ref?.[2]??query.edition,library);
  const research=file?{id:file.record.id,version:file.record.version,digest:file.manifest.digest,
    question:file.record.question,reason:file.record.reason,assumption:file.record.assumption,
    dissent:file.record.dissent,sources:file.record.sources}:undefined;
  if(fromIssue&&(!selection||query.w!==undefined||query.circle!==undefined||query.idea!==undefined))
    throw new WorkshopError("Choose one available issue edition.",404);
  const start=inquiryTemplate(query.topic)??promptTemplate(query.topic)??linkTemplate(query.topic)??dependencyTemplate(query.topic);
  if(query.topic!==undefined&&(!start||Object.keys(query).length!==1))
    throw new WorkshopError("Choose one available discussion topic.",404);
  const template=start??selection??(!query.w && query.circle ? await circleTemplate(db,secret,query.circle,query.idea) : undefined);
  const current=query.w?await getAccountWorkshop(db,secret,query.w):null;
  return <WorkspaceFrame active="workshops" title="MY WORKSHOPS" account={session.handle}><NoteLibrary snapshot={current?await workshopNotes(db):undefined}><Panel sessionUntil={expiry?.expiresAt.getTime()??0} assurance={assuranceEnabled()} research={research} invitations={invitations} template={template} handle={session.handle} workshops={list} current={current}/></NoteLibrary></WorkspaceFrame>;
 }catch(e){if(e instanceof WorkshopError && (e.status===401||e.status===403||e.status===404||e.status===503))return <WorkspaceFrame active="workshops" title="MY WORKSHOPS"><main className="content product-content"><h1>Workshop unavailable</h1><p role="alert">{e.message}</p>{e.status===503&&<p>If you recently updated HumanLand, stop the local server and restart it with <code>npm run demo</code>. Then reopen the existing workshop. You don’t need to create it again.</p>}<a href="/account-workshops">Return to my workshops</a></main></WorkspaceFrame>;throw e}
}
