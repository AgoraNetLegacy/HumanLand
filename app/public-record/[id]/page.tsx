import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { createPublicRecord } from "@/lib/public-record.mjs";
import { notFound } from "next/navigation";
import { WorkspaceFrame } from "../../components/navigation";

export const dynamic="force-dynamic";
export default async function PublicRecordPage({params}:{params:Promise<{id:string}>}){
 if(!demoEnabled())notFound();
 const {id}=await params;
 // Deliberate allowlist: never return framing, membership, drafts or private discussion.
 const w=await db.workshop.findUnique({where:{id},select:{title:true,question:true,findings:{orderBy:{version:"desc"},select:{version:true,summary:true,dissent:true,nextStep:true,publishedAt:true,invalidatedAt:true}}}});
 if(!w||!w.findings.length)notFound();
 const {manifest}=createPublicRecord({title:w.title,question:w.question,findings:w.findings.map(f=>({...f,publishedAt:f.publishedAt.toISOString(),invalidatedAt:f.invalidatedAt?.toISOString()??null}))});
 return <WorkspaceFrame active="explore" title="PUBLISHED FINDING"><main className="content product-content membership-content">
  <a href="/">← Return to HumanLand</a>
  <h1>{w.title}</h1><p>{w.question}</p>
  <p><strong>Fictional published record.</strong> The findings below are separate from private workshop contributions. No real human verification or independent consent is established by the demonstration.</p>
  <p><a href={"/api/finding?workshopId="+encodeURIComponent(id)}>Download public record (JSON)</a> · <a href="/verify">Verify this file</a></p>
  <details className="record-check"><summary>Current record checksum</summary><p><code>{manifest.digest}</code></p><p>Save this separately if you want to detect later replacement.</p></details>
  {w.findings.map(f=><article className="public-finding" key={f.version}>
   <h2>Published finding · version {f.version}</h2>
   <p>Published <time dateTime={f.publishedAt.toISOString()}>{f.publishedAt.toISOString().slice(0,10)}</time></p>
   {f.invalidatedAt&&<p className="revisit-warning">Historical finding under review after an earlier phase was reopened.</p>}
   <p>{f.summary}</p><h3>Disagreement and uncertainty</h3><p>{f.dissent}</p><h3>Next step</h3><p>{f.nextStep}</p>
  </article>)}
 </main></WorkspaceFrame>
}
