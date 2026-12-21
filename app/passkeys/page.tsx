import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { getLabSession,passkeyLabConfig } from "@/lib/passkey-lab";
import PasskeyLab from "./panel";
export const dynamic="force-dynamic";
export default async function Page(){
 if(!demoEnabled())return <main className="disabled"><h1>Passkey Lab</h1><p>Available only in local development.</p></main>;
 const {origin}=passkeyLabConfig();
 const host=(await headers()).get("host");
 if(host!==new URL(origin).host) return <main className="disabled"><h1>Passkey Lab</h1><p>Open this local experiment at <a href={origin+"/passkeys"}>{origin}/passkeys</a>.</p></main>;
 const session=await getLabSession(db,(await cookies()).get("humanland-passkey-lab-session")?.value);
 return <PasskeyLab session={session}/>;
}
