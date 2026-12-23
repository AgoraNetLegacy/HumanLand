import {MembershipUpdateRequired,readMembershipPolicy} from "@/lib/membership-db";
import {returnCircle} from "@/lib/profile-fields";
import {redirect} from "next/navigation";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { getLabSession,passkeyLabConfig } from "@/lib/passkey-lab";
import { reconcileLabInvitations, getLabTurn } from "@/lib/invitation-lab";
import { WorkshopError } from "@/lib/workshop";
import PasskeyLab from "./panel";
import { WorkspaceFrame } from "../components/navigation";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{start?:string;circle?:string}>}){
 if(!demoEnabled())return <main className="disabled"><h1>Passkey Lab</h1><p>Available only in local development.</p></main>;
 const {origin}=passkeyLabConfig();
 const host=(await headers()).get("host");
 if(host!==new URL(origin).host) return <main className="disabled"><h1>Passkey Lab</h1><p>Open this local experiment at <a href={origin+"/passkeys"}>{origin}/passkeys</a>.</p></main>;
 const secret=(await cookies()).get("humanland-passkey-lab-session")?.value;
 let session,cohort;
 try {
   [session,cohort]=await Promise.all([getLabSession(db,secret),readMembershipPolicy(db)]);
 } catch(error) {
   if(!(error instanceof MembershipUpdateRequired))throw error;
   return <WorkspaceFrame active="membership" title="MEMBERSHIP">
     <main className="content product-content membership-content" data-membership="restart">
       <section role="alert" className="review-box">
         <h1>Membership needs a local update</h1>
         <p>This demo cannot read its enrollment settings. Membership setup is paused.</p>
         <p>Stop the demo with Control + C in Terminal. In the HumanLand folder, run <code>npm ci &amp;&amp; npm run demo</code>.</p>
         <p>Keep the <code>.data</code> folder. Reload this page after “Membership check passed” appears.</p>
       </section>
     </main>
   </WorkspaceFrame>;
 }
 const query=await searchParams;
 const guided=query.start==="1",circle=returnCircle(query.circle);
 if(guided && session?.labMembership==="ACTIVE")redirect(circle?"/circles?c="+circle.id:"/");
 let reconciliation=null,turn=null;
 if(session){try {[reconciliation,turn]=await Promise.all([reconcileLabInvitations(db,secret),getLabTurn(db,secret)])} catch(e){if(!(e instanceof WorkshopError) || e.status!==401) throw e}}
 return <WorkspaceFrame active="membership" title="MEMBERSHIP" account={reconciliation?session?.handle:null}><PasskeyLab guided={guided} circleId={circle?.id} session={reconciliation?session:null} reconciliation={reconciliation} turn={turn} cohort={cohort}/></WorkspaceFrame>;
}
