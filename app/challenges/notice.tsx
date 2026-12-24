import {WorkspaceFrame} from "../components/navigation";

export function ArchiveNotice(){
  return <WorkspaceFrame active="challenges" title="WORLD CHALLENGES">
    <main className="content product-content">
      <h1>Issue archive unavailable</h1>
      <p role="alert">We couldn’t check the current edition. Corrections are paused.</p>
      <p>After an update, stop the demo and run <code>npm run demo</code> again. If this continues, keep your data and check the local edition history.</p>
      <a href="/challenges">Retry the library →</a>
    </main>
  </WorkspaceFrame>;
}
