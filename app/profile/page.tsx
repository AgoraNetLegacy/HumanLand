import {CommunityUpdate} from "../components/community-update";
import {updateOnly} from "@/lib/community-db";
import {cookies,headers} from "next/headers";
import {db} from "@/lib/db";
import {demoEnabled} from "@/lib/demo";
import {passkeyLabConfig} from "@/lib/passkey-lab";
import {memberHome} from "@/lib/member-profile";
import {returnCircle} from "@/lib/profile-fields";
import {WorkspaceFrame} from "../components/navigation";
import Editor from "./editor";

export const dynamic="force-dynamic";
export default async function Profile({searchParams}:{searchParams:Promise<{start?:string;circle?:string}>}){
  if(!demoEnabled())return <main className="disabled">Profiles are available only in the local demo.</main>;
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const me=await memberHome(db,secret).catch(updateOnly);
  const query=await searchParams;
  return <WorkspaceFrame active="profile" title="MY PROFILE" account={me?.handle}>
    <main className="content product-content">
      {me===undefined?<CommunityUpdate section="Profile"/>:me?<Editor key={me.handle} handle={me.handle} initial={me.profile} welcome={query.start==="1"} circle={returnCircle(query.circle)}/>:
        <div className="page-intro"><h1>My profile</h1><p>Sign in and activate a fictional membership to edit your profile.</p>
          <a className="primary button-link" href="/passkeys?start=1">Continue to account setup →</a></div>}
    </main>
  </WorkspaceFrame>;
}
