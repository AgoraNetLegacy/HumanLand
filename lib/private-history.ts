import {Prisma,type PrismaClient} from "@prisma/client";
import {getLabSession,passkeyLabConfig} from "./passkey-lab";
import {communityTransaction} from "./community-db";
import {moderationPermissions,restrictedCase} from "./visibility";
import {myForecast} from "./project-forecast";
import {WorkshopError} from "./workshop-error";
import {disclosure} from "./assistance";
import {supportVersion} from "./endorsement-version";
import {intentText} from "./claim-types";

// No opt-in table or linked profile. Resolve the viewer from the current cookie
// and restrict the entire read to one workshop in the same database snapshot.
export async function privateHistory(db:PrismaClient,secret:unknown,input:Record<string,unknown>){
  passkeyLabConfig();
  const {workshopId,expectedHandle,consent}=input;
  const unavailable=()=>new WorkshopError("History unavailable. Check your account and workshop access.",403);
  if(consent!==true||typeof workshopId!=="string"||!workshopId||workshopId.length>128)throw unavailable();
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE"||session.handle!==expectedHandle)throw unavailable();
    const viewer=await tx.passkeyLabMembership.findFirst({
      where:{account:{handle:session.handle},revokedAt:null,member:{is:{memberships:{some:{
        workshopId,workshop:{passkeyLabWorkshop:{isNot:null}}
      }}}}},select:{id:true,memberId:true}
    });
    if(!viewer?.memberId)throw unavailable();
    const memberId=viewer.memberId;
    const rows=await tx.contribution.findMany({
      where:{memberId,workshopId,OR:[{kind:"RESPONSE"},{kind:"PRIMARY",round:{state:"CLOSED"}}]},
      orderBy:[{createdAt:"desc"},{id:"desc"}],
      select:{id:true,kind:true,claimType:true,createdAt:true,body:true,assistance:true,round:{select:{phase:true}},
        revisions:{orderBy:[{createdAt:"asc"},{id:"asc"}],select:{kind:true,createdAt:true,body:true,assistance:true}},
        labModerationCases:{select:{id:true,authorId:true,reporterId:true,reviewerId:true,status:true,disposition:true,appealStatus:true}}}
    });
    const turns=rows.map(row=>{
      const date=row.createdAt.toISOString(),phase=row.round.phase;
      const restrictions=row.labModerationCases.filter(restrictedCase);
      if(restrictions.length){
        return {type:"restricted" as const,date,phase,cases:restrictions.map(c=>({
          anchor:"#moderation-"+c.id,canAppeal:moderationPermissions(c,memberId).canAppeal,
          pending:c.appealStatus==="PENDING"
        }))};
      }
      const edits=row.revisions.filter(r=>r.kind==="EDIT");
      const corrections=row.revisions.filter(r=>r.kind==="CORRECTION");
      return {type:"turn" as const,date,phase,anchor:"#contribution-"+row.id,
        turn:row.kind==="RESPONSE"?"Response":"Initial turn",intent:intentText(row.claimType),
        text:row.body,assistance:disclosure(row.assistance),
        // An EDIT row contains the wording replaced at that moment.
        earlier:edits.map(r=>({text:r.body,replaced:r.createdAt.toISOString(),assistance:disclosure(r.assistance)})),
        corrections:corrections.map(r=>({text:r.body,date:r.createdAt.toISOString(),assistance:disclosure(r.assistance)}))};
    });
    // An endorsement can concern another participant's shared statement.
    // Resolve only this member's active choices, in the same workshop snapshot.
    const saved=await tx.labEndorsement.findMany({
      where:{memberId,workshopId,contribution:{workshopId,OR:[
        {kind:"RESPONSE"},{kind:"PRIMARY",round:{state:"CLOSED"}}
      ]}},
      orderBy:{id:"desc"},
      select:{version:true,correctionCount:true,contribution:{select:{
        id:true,body:true,assistance:true,claimType:true,sourceUrl:true,sourceRole:true,
        round:{select:{phase:true}},
        labModerationCases:{select:{disposition:true,appealStatus:true}},
        revisions:{orderBy:[{createdAt:"asc"},{id:"asc"}],
          select:{id:true,kind:true,body:true,assistance:true,createdAt:true}}
      }}}
    });
    const endorsements=saved.map(({contribution:c,version,correctionCount})=>{
      const anchor="#contribution-"+c.id;
      const unavailable={type:"unavailable" as const,anchor};
      if(c.labModerationCases.some(restrictedCase))return unavailable;
      // Check the original fingerprint before labelling ANY wording as supported.
      const corrections=c.revisions.filter(r=>r.kind==="CORRECTION");
      if(correctionCount<0||correctionCount>corrections.length)return unavailable;
      const end=correctionCount===corrections.length?c.revisions.length:c.revisions.indexOf(corrections[correctionCount]);
      const verified=supportVersion({...c,revisions:c.revisions.slice(0,end)});
      if(verified.version!==version||verified.correctionCount!==correctionCount)return unavailable;
      const notes=corrections.map(r=>({date:r.createdAt.toISOString(),text:r.body,assistance:disclosure(r.assistance)}));
      return {type:"statement" as const,anchor,phase:c.round.phase,text:c.body,assistance:disclosure(c.assistance),
        supportedVersion:correctionCount+1,latestVersion:corrections.length+1,
        included:notes.slice(0,correctionCount),later:notes.slice(correctionCount)};
    });
    const f=await myForecast(tx,viewer.id,workshopId);
    const forecast=f?.plan.publishedAt?{
      prediction:f.prediction,rule:f.rule,confidence:f.confidence,rationale:f.rationale,date:f.createdAt.toISOString(),
      metric:f.plan.metric,target:f.plan.target,direction:f.plan.direction,reviewOn:f.plan.reviewOn,outcome:f.outcome,dispute:f.dispute,
      updates:f.updates.map(u=>({version:u.version,observed:u.observed,metric:u.metric,kind:u.kind,changeNote:u.changeNote}))
    }:null;
    return {turns,forecast,endorsements};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type PrivateHistory=Awaited<ReturnType<typeof privateHistory>>;
