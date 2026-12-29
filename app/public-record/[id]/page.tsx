import { readPublicRecord } from "@/lib/public-finding";
import { FindingHistory } from "../../components/finding-history";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { createPublicRecord } from "@/lib/public-record.mjs";
import { notFound } from "next/navigation";
import { WorkspaceFrame } from "../../components/navigation";

export const dynamic="force-dynamic";
export default async function PublicRecordPage({params}:{params:Promise<{id:string}>}){
 if(!demoEnabled())notFound();
 const {id}=await params;
 const w=await readPublicRecord(db,id);
 if(!w)notFound();
 const {manifest}=createPublicRecord(w);
 return <WorkspaceFrame active="explore" title="PUBLISHED FINDING"><main className="content product-content membership-content">
  <a href="/">← Return to HumanLand</a>
  <h1>{w.title}</h1><p>{w.question}</p>
  <p><strong>Fictional published record.</strong> The findings below are separate from private workshop contributions. No real human verification or independent consent is established by the demonstration.</p>
  <p><a href={"/api/finding?workshopId="+encodeURIComponent(id)}>Download public record (JSON)</a> · <a href="/verify">Verify this file</a></p>
  <p><a href={"/inbox?view=manage&record="+encodeURIComponent(id)}>Save or follow this finding in your private inbox →</a></p>
  <details className="record-check"><summary>Current record checksum</summary><p><code>{manifest.digest}</code></p><p>Save this separately if you want to detect later replacement.</p></details>
  <p><a href={"/projects?record="+encodeURIComponent(id)}>Check for an approved institution project →</a></p>
  <p><a href={"/contracts?record="+encodeURIComponent(id)}>Check for a published social contract proposal →</a></p>
  <FindingHistory findings={w.findings} />
 </main></WorkspaceFrame>
}
