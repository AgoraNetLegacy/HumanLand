import { canSeeContribution, readableContributions } from "@/lib/visibility";
import {NoteLibrary} from "../components/note-library";
import {workshopNotes} from "@/lib/issues/archive";
import { db } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { demoMember } from "@/lib/http";
import { PHASES } from "@/lib/phases";
import { createPublicRecord } from "@/lib/public-record.mjs";
import HumanLand from "../workshop";
export const dynamic = "force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{w?:string}>}) {
 if (!demoEnabled()) return <main className="disabled"><h1>HumanLand</h1><p>This early demonstration is available in local development only.</p></main>;
 const member=await demoMember();
 const query=await searchParams;
 const myWorkshops=member ? await db.workshop.findMany({where:{members:{some:{memberId:member.id}}},select:{id:true,title:true},orderBy:{createdAt:"desc"}}) : [];
 const workshop=await db.workshop.findFirst({where:{id:query.w || "council-demo",passkeyLabWorkshop:{is:null}},include:{
  members:{include:{member:true}},frames:{orderBy:{createdAt:"desc"}},rounds:{orderBy:{id:"asc"},include:{_count:{select:{contributions:{where:{kind:"PRIMARY"}}}}}},
  _count:{select:{contributions:true}},
  contributions:{where:member?{...readableContributions(member.id),workshop:{members:{some:{memberId:member.id}}}}:{id:{in:[]}},include:{author:{select:{displayName:true}},round:true,revisions:{orderBy:{createdAt:"asc"}}},orderBy:{createdAt:"asc"}},
  reviews:{include:{challenges:true,revisions:{orderBy:{createdAt:"desc"}}},orderBy:{createdAt:"asc"}},
  findings:{orderBy:{version:"desc"}}, publicationDrafts:{where:{status:"PENDING"},include:{consents:true},orderBy:{createdAt:"desc"}}, reopenings:{orderBy:{createdAt:"desc"}}
 }});
 if(!workshop) return <main className="disabled"><h1>Workshop not found</h1><a href="/workshop">Return to the demonstration</a></main>;
 const permitted=!!member && workshop.members.some(m=>m.memberId===member.id);
 const role=permitted?workshop.members.find(m=>m.memberId===member!.id)!.role:null;
 const round=workshop.rounds.find(r=>r.state==="OPEN") || null;
 const review=workshop.reviews.find(r=>r.status==="PENDING") || null;
 const phase=round?.phase||review?.phase||workshop.reviews.at(-1)?.phase||PHASES[0];
 const turn=member&&round?await db.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId:member.id,kind:round.kind}}}):null;
 const publicDigest=workshop.findings.length?createPublicRecord({title:workshop.title,question:workshop.question,findings:workshop.findings.map(f=>({version:f.version,summary:f.summary,dissent:f.dissent,nextStep:f.nextStep,publishedAt:f.publishedAt.toISOString(),invalidatedAt:f.invalidatedAt?.toISOString()??null}))}).manifest.digest:null;
 const publicInfo={id:workshop.id,title:workshop.title,question:workshop.question,solving:workshop.solving,needToKnow:workshop.needToKnow,success:workshop.success};
 return <NoteLibrary snapshot={permitted?await workshopNotes(db):undefined}><HumanLand myWorkshops={myWorkshops} demoParticipants={permitted ? workshop.members.map(m=>({handle:m.member.handle,name:m.member.displayName})) : []} canAddDemoParticipants={role==="facilitator" && !!round && round.phase==="Define the problem" && round.kind==="PRIMARY" && workshop._count.contributions===0 && workshop.reviews.length===0} publicDigest={publicDigest} workshop={publicInfo} member={member?{id:member.id,handle:member.handle,displayName:member.displayName}:null} role={role} round={permitted&&round?{id:round.id,kind:round.kind,phase:round.phase,cycleKey:round.cycleKey,closesAt:round.closesAt.toISOString()}:null} phase={phase} used={!!turn} primaryCount={role==="facilitator"&&round?round._count.contributions:0} frames={permitted?workshop.frames.map(f=>({id:f.id,solving:f.solving,needToKnow:f.needToKnow,success:f.success,createdAt:f.createdAt.toISOString()})):[]} contributions={permitted?workshop.contributions.filter(c=>canSeeContribution(c,member!.id)).map(c=>({id:c.id,body:c.body,sourceUrl:c.sourceUrl,assistance:c.assistance,claimType:c.claimType,sourceRole:c.sourceRole,kind:c.kind,phase:c.round.phase,shared:c.kind==="RESPONSE"||c.round.state==="CLOSED",cycleKey:c.round.cycleKey,replyToId:c.replyToId,author:c.author.displayName,authorId:c.memberId,canEdit:c.kind==="PRIMARY"&&c.round.state==="OPEN"&&c.round.closesAt>new Date(),revisions:c.revisions.map(r=>({id:r.id,kind:r.kind,body:r.body,assistance:r.assistance}))})):[]} review={permitted&&review?{id:review.id,phase:review.phase,summary:review.summary,dissent:review.dissent,proposerId:review.proposerId,challengeUntil:review.challengeUntil.toISOString(),windowShortened:review.windowShortened,revisions:review.revisions.map(r=>({id:r.id,summary:r.summary,dissent:r.dissent})),challenges:review.challenges.map(c=>({id:c.id,body:c.body,status:c.status,resolution:c.resolution}))}:null} completed={workshop.reviews.filter(r=>r.status==="APPROVED").map(r=>r.phase)} approved={permitted?workshop.reviews.filter(r=>r.status==="APPROVED"||r.status==="SUPERSEDED").map(r=>({id:r.id,status:r.status,phase:r.phase,summary:r.summary,dissent:r.dissent,reviewer:workshop.members.find(m=>m.memberId===r.reviewerId)?.member.displayName||"Participant",challenges:r.challenges.map(c=>({id:c.id,body:c.body,status:c.status,resolution:c.resolution}))})):[]} findings={workshop.findings.map(f=>({summary:f.summary,dissent:f.dissent,nextStep:f.nextStep,version:f.version,invalidatedAt:f.invalidatedAt?.toISOString()||null}))} publication={permitted&&workshop.publicationDrafts[0]?{id:workshop.publicationDrafts[0].id,summary:workshop.publicationDrafts[0].summary,dissent:workshop.publicationDrafts[0].dissent,nextStep:workshop.publicationDrafts[0].nextStep,consents:workshop.publicationDrafts[0].consents.map(c=>({memberId:c.memberId,name:workshop.members.find(m=>m.memberId===c.memberId)?.member.displayName||"Participant",decision:c.decision}))}:null} reopenings={permitted?workshop.reopenings.map(r=>({id:r.id,phase:r.phase,reason:r.reason})):[]} /></NoteLibrary>;
}
