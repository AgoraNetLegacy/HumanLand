import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { getLabSession,passkeyLabConfig } from "@/lib/passkey-lab";
import { reconcileLabInvitations } from "@/lib/invitation-lab";
import { WorkshopError } from "@/lib/workshop";
import PasskeyLab from "./panel";
export const dynamic="force-dynamic";
export default async function Page(){
 if(!demoEnabled())return <main className="disabled"><h1>Passkey Lab</h1><p>Available only in local development.</p></main>;
 const {origin}=passkeyLabConfig();
 const host=(await headers()).get("host");
 if(host!==new URL(origin).host) return <main className="disabled"><h1>Passkey Lab</h1><p>Open this local experiment at <a href={origin+"/passkeys"}>{origin}/passkeys</a>.</p></main>;
 const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
 const session=await getLabSession(db,secret);
 let reconciliation=null;
 if(session){try {reconciliation=await reconcileLabInvitations(db,secret)} catch(e){if(!(e instanceof WorkshopError) || e.status!==401) throw e}}
 return <PasskeyLab session={reconciliation?session:null} reconciliation={reconciliation}/>;
}
