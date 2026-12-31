import {CommunityUpdateRequired} from "@/lib/community-db";
import {issueUnavailable} from "@/lib/issues/archive";
import {CommunityUpdate} from "../components/community-update";
import {WorkspaceFrame} from "../components/navigation";

// A missing client or table has a different remedy from a broken edition history.
export function archiveFailure(error:unknown) {
  if(error instanceof CommunityUpdateRequired)return "restart" as const;
  return issueUnavailable(error);
}

export function ArchiveNotice({update=false}:{update?:boolean}){
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES">
    <main className="content product-content">
      {update?<CommunityUpdate section="World challenges"/>:<section data-archive="unavailable">
        <h1>Issue archive unavailable</h1>
        <p role="alert">We couldn’t check the current edition. Corrections are paused.</p>
        <p>Keep your <code>.data</code> folder intact and check the local edition history before continuing.</p>
        <a href="">Retry this page →</a>
      </section>}
    </main>
  </WorkspaceFrame>;
}
