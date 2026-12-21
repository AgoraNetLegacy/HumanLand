import { cookies,headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { getLabSession,passkeyLabConfig } from "@/lib/passkey-lab";
import { listAccountWorkshops,getAccountWorkshop } from "@/lib/account-workshop-lab";
import { WorkshopError } from "@/lib/workshop";
import Panel from "./panel";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{w?:string}>}){
 if(!demoEnabled())return <main className="disabled"><h1>Account workshop</h1><p>Available only in local development.</p></main>;
 const {origin}=passkeyLabConfig(),host=(await headers()).get("host");
 if(host!==new URL(origin).host)return <main className="disabled"><h1>Account workshop</h1><p>Open this experiment at <a href={origin+"/account-workshops"}>{origin}/account-workshops</a>.</p></main>;
 const secret=(await cookies()).get("humanland-passkey-lab-session")?.value,session=await getLabSession(db,secret);
 if(!session || session.labMembership!=="ACTIVE")return <main className="disabled"><h1>Account workshop</h1><p>Sign in with a passkey and use a fictional invitation to create an active demo membership first.</p><a href="/passkeys">Open Passkey and Invitation Lab</a></main>;
 try {
  const list=await listAccountWorkshops(db,secret),query=await searchParams;
  const current=query.w?await getAccountWorkshop(db,secret,query.w):null;
  return <Panel handle={session.handle} workshops={list} current={current}/>;
 }catch(e){if(e instanceof WorkshopError && (e.status===401||e.status===403||e.status===404))return <main className="disabled"><h1>Account workshop</h1><p>{e.message}</p><a href="/passkeys">Return to Passkey Lab</a></main>;throw e}
}
