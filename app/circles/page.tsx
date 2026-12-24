import {CommunityUpdate} from "../components/community-update";
import {updateOnly} from "@/lib/community-db";
import { cookies,headers } from "next/headers";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { passkeyLabConfig } from "@/lib/passkey-lab";
import { circleDirectory } from "@/lib/circles";
import { WorkspaceFrame } from "../components/navigation";
import Circles from "./circles";

export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{c?:string;view?:string}>}) {
  if(!demoEnabled()) return <main className="disabled"><h1>Circles</h1><p>Only available in local development.</p></main>;
  const local=(await headers()).get("host")===new URL(passkeyLabConfig().origin).host;
  const secret=local?(await cookies()).get("humanland-passkey-lab-session")?.value:undefined;
  const {c,view:filter}=await searchParams;
  const view=await circleDirectory(db,secret,c).catch(updateOnly);
  return <WorkspaceFrame active="circles" title="CIRCLES" account={view?.handle}>
    <main className="content product-content" data-circle-id={view?.chosen?.id}>
      {!view?<CommunityUpdate section="Circles"/>:c!==undefined && !view.chosen ? <><h1>Circle unavailable</h1><a href="/circles">Browse circles</a></> :
        <Circles key={view.chosen?.id+"-"+view.handle} view={view} initialFilter={view.active&&(filter==="Saved"||filter==="Joined"||filter==="Following"||filter==="Muted"||filter==="Archived")?filter:"All"}/>}
    </main>
  </WorkspaceFrame>;
}
