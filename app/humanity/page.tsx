import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { demoMember } from "@/lib/http";
import HumanityLab from "./panel";
import { WorkspaceFrame } from "../components/navigation";
export const dynamic="force-dynamic";
export default async function Page() {
 if(!demoEnabled()) return <main className="disabled"><h1>Humanity Lab</h1><p>The fictional lab is available in local development only.</p></main>;
 const actor=await demoMember();
 const applications=await db.demoHumanityApplication.findMany({include:{applicant:true,appeal:{include:{reviewer:true}},reviews:{include:{reviewer:true},orderBy:{createdAt:"asc"}}},orderBy:{createdAt:"asc"}});
 return <WorkspaceFrame active="labs" title="HUMANITY LAB"><HumanityLab actor={actor?{id:actor.id,name:actor.displayName,handle:actor.handle}:null} applications={applications.map(a=>({id:a.id,applicantId:a.applicantId,name:a.applicant.displayName,status:a.status,appeal:a.appeal?{decision:a.appeal.decision,reviewer:a.appeal.reviewer?.displayName||null}:null,reviews:a.reviews.map(r=>({reviewerId:r.reviewerId,name:r.reviewer.displayName,decision:r.decision}))}))}/></WorkspaceFrame>;
}
