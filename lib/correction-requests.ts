import {createHash} from "node:crypto";
import type {Prisma} from "@prisma/client";
import {activeAccount} from "./community-access";
import {CommunityUpdateRequired} from "./community-db";
import {lockWorkshop} from "./locking";
import {getLabSession,lockLabSession} from "./passkey-lab";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Source={
  workshopId:string; title:string; correctionId:string; baseId:string;
  version:number; baseVersion:number; publishedAt:Date;
  projectId:string|null; projectVersion:number|null;
};

// A follower has to be a current workshop member to receive the private
// review. The ordinary public subscription remains separate. Only the last
// published project can be affected, and only by its direct source correction.
export async function correctionRequests(tx:Tx,membershipId:string){
  const sources=await tx.$queryRaw<Source[]>`
    SELECT w."id" AS "workshopId",w."title",c."id" AS "correctionId",b."id" AS "baseId",
      c."version",c."baseVersion",c."publishedAt",p."id" AS "projectId",p."version" AS "projectVersion"
    FROM "LabFindingLink" l
    JOIN "PasskeyLabMembership" m ON m."id"=l."membershipId" AND m."revokedAt" IS NULL
    JOIN "WorkshopMember" me ON me."memberId"=m."memberId" AND me."workshopId"=l."workshopId"
    JOIN "PasskeyLabWorkshop" lab ON lab."workshopId"=l."workshopId"
    JOIN "Workshop" w ON w."id"=l."workshopId"
    JOIN "Finding" c ON c."workshopId"=w."id" AND c."version">l."afterVersion"
    JOIN "Finding" b ON b."workshopId"=w."id" AND b."version"=c."baseVersion"
    LEFT JOIN "LabProjectEdition" p ON p."workshopId"=w."id" AND p."sourceVersion"=b."version"
      AND p."publishedAt" IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM "LabProjectEdition" x WHERE x."workshopId"=w."id"
        AND x."publishedAt" IS NOT NULL AND x."version">p."version")
    WHERE l."membershipId"=${membershipId} AND NOT l."muted"
      AND c."changeKind"='CORRECTION' AND c."version"=b."version"+1
      AND c."invalidatedAt" IS NULL AND b."invalidatedAt" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "Finding" f WHERE f."workshopId"=w."id" AND f."version">c."version")
      AND NOT EXISTS (
        SELECT 1 FROM "WorkshopMember" peer JOIN "PasskeyLabMembership" other ON other."memberId"=peer."memberId"
        JOIN "LabMemberBlock" edge ON (edge."blockerId"=other."id" AND edge."blockedId"=m."id")
          OR (edge."blockedId"=other."id" AND edge."blockerId"=m."id")
        WHERE peer."workshopId"=w."id")
    ORDER BY c."publishedAt" DESC,c."id"`;
  return sources.flatMap(row=>{
    const request=(projectId:string|null)=>{
      const key=createHash("sha256").update(JSON.stringify(["correction-review",membershipId,
        row.correctionId,row.baseId,projectId])).digest("hex");
      return {...row,projectId,key,href:"/inbox?view=reviews&review="+key,
        label:projectId?"Review project "+row.projectVersion+" after finding "+row.baseVersion+" changed"
          :"Review finding "+row.baseVersion+" against correction "+row.version};
    };
    return row.projectId?[request(null),request(row.projectId)]:[request(null)];
  });
}

type Requests=Awaited<ReturnType<typeof correctionRequests>>;
export async function reviewList(tx:Tx,membershipId:string,requests:Requests){
  if(!requests.length)return [];
  if(!tx.labCorrectionReview)throw new CommunityUpdateRequired();
  const done=await tx.labCorrectionReview.findMany({
    where:{membershipId,eventKey:{in:requests.map(r=>r.key)}},select:{eventKey:true}
  });
  const keys=new Set(done.map(r=>r.eventKey));
  return requests.map(({key,title,label,href})=>({key,title,label,href,answered:keys.has(key)}));
}

export async function openCorrection(tx:Tx,membershipId:string,key:unknown){
  if(typeof key!=="string"||!/^[a-f0-9]{64}$/.test(key))return null;
  const r=(await correctionRequests(tx,membershipId)).find(item=>item.key===key);
  if(!r)return null;
  const select={summary:true,dissent:true,nextStep:true,version:true};
  const before=await tx.finding.findUniqueOrThrow({where:{id:r.baseId},select});
  const after=await tx.finding.findUniqueOrThrow({where:{id:r.correctionId},select:{...select,changeNote:true}});
  const project=r.projectId?await tx.labProjectEdition.findUniqueOrThrow({where:{id:r.projectId},
    select:{version:true,institution:true,ruleChange:true,metric:true,target:true,evidence:true}}):null;
  const forecast=project?await tx.labProjectForecast.findFirst({
    where:{membershipId,plan:{workshopId:r.workshopId,version:1,sourceVersion:r.baseVersion,publishedAt:{not:null}}},
    select:{plan:{select:{metric:true}}}
  }):null;
  const answer=await tx.labCorrectionReview.findUnique({where:{membershipId_eventKey:{membershipId,eventKey:key}},
    select:{decision:true,reason:true}});
  return {key,title:r.title,label:r.label,before,after,project,answer,
    forecastHref:forecast?"/projects?w="+encodeURIComponent(r.workshopId)+"#forecast":null,
    href:"/public-record/"+encodeURIComponent(r.workshopId)+"#finding-"+after.version};
}

export async function answerCorrection(tx:Tx,secret:unknown,input:Record<string,unknown>){
  const {target,decision,reason}=input;
  if(typeof target!=="string"||typeof decision!=="string"||!["REVISIT","STANDS","DISPUTED"].includes(decision)
    ||typeof reason!=="string"||!reason.trim()||reason.length>500||reason.includes("\0"))
    throw new WorkshopError("Choose an assessment and explain it in up to 500 characters.");
  const unavailable=()=>new WorkshopError("This review is unavailable. Refresh your inbox.",409);
  const session=await getLabSession(tx,secret);
  if(session?.labMembership!=="ACTIVE"||session.handle!==input.handle)throw unavailable();
  const member=await tx.passkeyLabMembership.findFirst({where:{account:{handle:session.handle},revokedAt:null},select:{id:true}});
  if(!member)throw unavailable();
  const candidate=(await correctionRequests(tx,member.id)).find(r=>r.key===target);
  if(!candidate)throw unavailable();
  // Match publication lock order, then recheck the exact request after waits.
  await lockWorkshop(tx,candidate.workshopId);
  const current=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
  const request=(await correctionRequests(tx,current.id)).find(r=>r.key===target);
  if(!request)throw unavailable();
  const membershipId=current.id,eventKey=target;
  await tx.labCorrectionReview.createMany({skipDuplicates:true,data:[{membershipId,eventKey,
    correctionId:request.correctionId,projectId:request.projectId,decision,reason:reason.trim()}]});
  const saved=await tx.labCorrectionReview.findUniqueOrThrow({where:{membershipId_eventKey:{membershipId,eventKey}}});
  if(saved.decision!==decision||saved.reason!==reason.trim())
    throw new WorkshopError("You already recorded a different assessment. Refresh to read it.",409);
}
