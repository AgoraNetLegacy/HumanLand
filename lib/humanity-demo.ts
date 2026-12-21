import { PrismaClient } from "@prisma/client";
import { DEMO_HANDLES, demoEnabled } from "./demo";
import { WorkshopError } from "./workshop";

function requireLocalDemo() {
  if (!demoEnabled()) throw new WorkshopError("The humanity simulation is available only in local demo mode.",403);
}
async function requireFixture(db:PrismaClient, id:string) {
  const member=await db.member.findUnique({where:{id}});
  if (!member || !DEMO_HANDLES.includes(member.handle as typeof DEMO_HANDLES[number])) throw new WorkshopError("A fictional participant is required.",403);
  return member;
}
export async function applyDemoHumanity(db:PrismaClient, actorId:string) {
  requireLocalDemo();
  await requireFixture(db, actorId);
  return db.demoHumanityApplication.upsert({where:{applicantId:actorId},update:{},create:{applicantId:actorId}});
}
export async function reviewDemoHumanity(db:PrismaClient, actorId:string, applicationId:string, decision:unknown) {
  requireLocalDemo();
  await requireFixture(db, actorId);
  if (decision !== "APPROVE" && decision !== "OBJECT") throw new WorkshopError("Choose approve or raise an objection.");
  return db.$transaction(async tx=>{
    const rows=await tx.$queryRaw<Array<{id:string;applicantId:string;status:string}>>`SELECT "id", "applicantId", "status" FROM "DemoHumanityApplication" WHERE "id"=${applicationId} FOR UPDATE`;
    const application=rows[0];
    if(!application) throw new WorkshopError("Application not found.",404);
    if(application.applicantId===actorId) throw new WorkshopError("Applicants cannot review themselves.",403);
    if(application.status!=="PENDING") throw new WorkshopError("This application is no longer accepting reviews.",409);
    const prior=await tx.demoHumanityReview.findUnique({where:{applicationId_reviewerId:{applicationId,reviewerId:actorId}}});
    if(prior) throw new WorkshopError("This reviewer already responded.",409);
    await tx.demoHumanityReview.create({data:{applicationId,reviewerId:actorId,decision}});
    const approvals=await tx.demoHumanityReview.count({where:{applicationId,decision:"APPROVE"}});
    const status=decision==="OBJECT"?"ON_HOLD":approvals>=2?"DEMO_COMPLETE":"PENDING";
    return tx.demoHumanityApplication.update({where:{id:applicationId},data:{status}});
  });
}

export async function resetDemoHumanity(db:PrismaClient, actorId:string) {
  requireLocalDemo();
  await requireFixture(db, actorId);
  await db.demoHumanityApplication.deleteMany({where:{applicantId:actorId}});
}

/** Demo-only appeal: no personal details, no real credential or eligibility change. */
export async function requestDemoAppeal(db:PrismaClient, actorId:string, applicationId:string) {
  requireLocalDemo();
  await requireFixture(db,actorId);
  return db.$transaction(async tx=>{
    const rows=await tx.$queryRaw<Array<{id:string;applicantId:string;status:string}>>`SELECT "id", "applicantId", "status" FROM "DemoHumanityApplication" WHERE "id"=${applicationId} FOR UPDATE`;
    const app=rows[0];
    if(!app) throw new WorkshopError("Application not found.",404);
    if(app.applicantId!==actorId) throw new WorkshopError("Only the applicant can request an appeal.",403);
    if(app.status!=="ON_HOLD") throw new WorkshopError("An appeal is available only after an objection.",409);
    await tx.demoHumanityAppeal.create({data:{applicationId}});
    return tx.demoHumanityApplication.update({where:{id:applicationId},data:{status:"APPEAL_PENDING"}});
  });
}
export async function decideDemoAppeal(db:PrismaClient, actorId:string, applicationId:string, decision:unknown) {
  requireLocalDemo();
  await requireFixture(db,actorId);
  if(decision!=="UPHOLD" && decision!=="OVERTURN") throw new WorkshopError("Choose whether to uphold or overturn the objection.");
  return db.$transaction(async tx=>{
    const rows=await tx.$queryRaw<Array<{id:string;applicantId:string;status:string}>>`SELECT "id", "applicantId", "status" FROM "DemoHumanityApplication" WHERE "id"=${applicationId} FOR UPDATE`;
    const app=rows[0];
    if(!app) throw new WorkshopError("Application not found.",404);
    if(app.applicantId===actorId) throw new WorkshopError("Applicants cannot decide their own appeal.",403);
    if(app.status!=="APPEAL_PENDING") throw new WorkshopError("This appeal is not awaiting a decision.",409);
    if(await tx.demoHumanityReview.findUnique({where:{applicationId_reviewerId:{applicationId,reviewerId:actorId}}})) throw new WorkshopError("An earlier reviewer cannot decide the appeal.",403);
    const appeal=await tx.demoHumanityAppeal.findUnique({where:{applicationId}});
    if(!appeal || appeal.decision) throw new WorkshopError("This appeal is not awaiting a decision.",409);
    await tx.demoHumanityAppeal.update({where:{id:appeal.id},data:{reviewerId:actorId,decision,decidedAt:new Date()}});
    return tx.demoHumanityApplication.update({where:{id:applicationId},data:{status:decision==="UPHOLD"?"APPEAL_UPHELD":"APPEAL_OVERTURNED"}});
  });
}
