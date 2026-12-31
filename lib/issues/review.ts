import {randomUUID} from "node:crypto";
import {Prisma,type LabIssueReview,type PrismaClient} from "@prisma/client";
import {activeAccount,lockPair} from "../community-access";
import {communityTransaction} from "../community-db";
import {getLabSession,lockLabSession,passkeyLabConfig,validateLabHandle} from "../passkey-lab";
import {canonicalJson} from "../public-record-schema.mjs";
import {WorkshopError} from "../workshop-error";
import {findIssue} from "./library";
import {preview} from "./edition";
import {propose,publishedLibrary,readChange,today} from "./archive";
import type {Issue} from "./catalogue";

type Tx=Prisma.TransactionClient;
type Input=Record<string,unknown>;
type Team=Pick<LabIssueReview,"authorId"|"reviewerId"|"publisherId">;
function denied():never{throw new WorkshopError("This review is unavailable to this account.",403)}
function outdated():never{throw new WorkshopError("The proposal or current edition changed. Reload before deciding.",409)}
function roleOf(team:Team,id:string){
  if(team.authorId===id)return "author";
  if(team.reviewerId===id)return "reviewer";
  if(team.publisherId===id)return "publisher";
  return denied();
}
function teamIds(team:Team){return [team.authorId,team.reviewerId,team.publisherId].sort()}

async function checkTeam(tx:Tx,team:Team){
  const ids=teamIds(team);
  if(new Set(ids).size!==3)throw new WorkshopError("Choose three distinct active demo accounts.");
  const members=await tx.$queryRaw<{id:string}[]> `
    SELECT "id" FROM "PasskeyLabMembership" WHERE "id" IN (${Prisma.join(ids)})
    AND "revokedAt" IS NULL ORDER BY "id" FOR SHARE`;
  if(members.length!==3)denied();
  for(const [i,a] of ids.entries())for(const b of ids.slice(i+1))await lockPair(tx,a,b);
  if(await tx.labMemberBlock.findFirst({where:{blockerId:{in:ids},blockedId:{in:ids}}}))denied();
}

function inspect(row:LabIssueReview,issue:Issue){
  const base=issue.editions[row.version-2];
  if(!base)outdated();
  const previous=preview(issue)[base.version-1].manifest.digest;
  return readChange(issue,base,previous,row.preview,row.digest).file;
}

export async function reviewBoard(db:PrismaClient,secret:unknown,issueId:string){
  passkeyLabConfig();
  if(!findIssue(issueId)||!secret)return null;
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const [issue]=await publishedLibrary(tx,issueId);
    const me=await tx.passkeyLabMembership.findFirstOrThrow({where:{account:{handle:session.handle}}});
    const current=issue.editions.at(-1)!;
    const rows=await tx.labIssueReview.findMany({where:{issueId,publishedAt:null,
      OR:[{authorId:me.id},{reviewerId:me.id},{publisherId:me.id}]},orderBy:{id:"asc"}});
    const ids=[...new Set(rows.flatMap(teamIds))];
    const active=await tx.passkeyLabMembership.findMany({where:{id:{in:ids},revokedAt:null},select:{id:true}});
    const allowed=new Set(active.map(m=>m.id));
    const blocks=await tx.labMemberBlock.findMany({where:{blockerId:{in:ids},blockedId:{in:ids}}});
    const cards=rows.flatMap(row=>{
      const role=roleOf(row,me.id);
      const members=teamIds(row);
      const blocked=members.some(id=>!allowed.has(id))||blocks.some(b=>members.includes(b.blockerId)&&members.includes(b.blockedId));
      if(blocked&&role!=="author")return [];
      return [{role,id:row.id,revision:row.revision,digest:row.digest,
        stale:row.version!==current.version+1,approved:row.approved===row.digest,
        reviewHold:row.reviewHold,publishHold:row.publishHold,file:blocked?null:inspect(row,issue)}];
    });
    return {handle:session.handle,issueId,current,base:preview(issue).at(-1)!.manifest.digest,day:today(),cards};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type Board=NonNullable<Awaited<ReturnType<typeof reviewBoard>>>;

async function assign(tx:Tx,authorId:string,input:Input){
  const reviewer=validateLabHandle(input.reviewer),publisher=validateLabHandle(input.publisher);
  const people=await tx.passkeyLabMembership.findMany({where:{account:{handle:{in:[reviewer,publisher]}},revokedAt:null},
    select:{id:true,account:{select:{handle:true}}}});
  if(people.length!==2)throw new WorkshopError("Choose two different active demo handles.");
  const team={authorId,reviewerId:people.find(m=>m.account.handle===reviewer)!.id,
    publisherId:people.find(m=>m.account.handle===publisher)!.id};
  await checkTeam(tx,team);
  return team;
}

export async function reviewAction(db:PrismaClient,secret:unknown,input:Input){
  passkeyLabConfig();
  const known=findIssue(input.issueId);
  if(!known)throw new WorkshopError("Choose an available issue.",404);
  const issueId=known.id;
  const action=input.action;
  return communityTransaction(db,async tx=>{
    // Serialize edits, holds and publication on the issue, even before its
    // first database edition. Read the head only after acquiring this lock.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7094,hashtext(${issueId}))`;
    const me=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
    const [issue]=await publishedLibrary(tx,issueId);
    const latest=issue.editions.at(-1)!;
    if(action==="preview"||action==="submit"||action==="revise"){
      const file=propose(issue,input.patch,input.base);
      if(action==="preview")return {file};
      if(input.confirm!==true||file.manifest.digest!==input.confirmDigest)outdated();
      if(action==="submit"){
        const pending=await tx.labIssueReview.findFirst({where:{issueId,authorId:me.id,publishedAt:null}});
        if(pending)throw new WorkshopError("Revise or withdraw your open proposal first.",409);
        const team=await assign(tx,me.id,input);
        await tx.labIssueReview.create({data:{...team,issueId,version:file.record.version,
          preview:canonicalJson(file),digest:file.manifest.digest,revision:randomUUID()}});
        return {saved:true};
      }
    }
    if(typeof input.id!=="string"||input.id.length>64)denied();
    const row=await tx.labIssueReview.findUnique({where:{id:input.id}});
    if(!row||row.issueId!==issueId)denied();
    const role=roleOf(row,me.id);
    if(row.revision!==input.revision||row.digest!==input.digest)outdated();
    const where={id:row.id};
    if(row.publishedAt){
      if(role==="publisher"&&action==="publish"&&input.confirm===true){
        const saved=await tx.labIssueEdition.findUnique({where:{issueId_version:{issueId,version:row.version}}});
        if(saved?.digest===row.digest&&saved.document===row.preview)return {version:row.version};
      }
      outdated();
    }
    if(role==="author"&&action==="withdraw"){
      await tx.labIssueReview.delete({where});
      return {withdrawn:true};
    }
    if(row.version!==latest.version+1)outdated();
    await checkTeam(tx,row);
    const file=inspect(row,issue);
    const revision=randomUUID();
    if(role==="author"&&action==="revise"){
      const replacement=propose(issue,input.patch,input.base);
      if(replacement.manifest.digest!==input.confirmDigest)outdated();
      await tx.labIssueReview.update({where,data:{revision,approved:null,
        preview:canonicalJson(replacement),digest:replacement.manifest.digest}});
    }else if(role==="reviewer"&&(action==="hold"||action==="approve"&&input.confirm===true)){
      await tx.labIssueReview.update({where,data:{revision,reviewHold:action==="hold",
        approved:action==="approve"?file.manifest.digest:null}});
    }else if(role==="publisher"&&(action==="pause"||action==="resume")){
      await tx.labIssueReview.update({where,data:{revision,publishHold:action==="pause"}});
    }else if(role==="publisher"&&action==="publish"&&input.confirm===true){
      if(row.reviewHold||row.publishHold||row.approved!==file.manifest.digest)outdated();
      // The public row is also the durable, ready-to-download export. No
      // credentials, reviewer IDs, private decision rows or worker required.
      const saved=await tx.labIssueEdition.create({data:{issueId,version:row.version,
        digest:row.digest,document:row.preview}});
      await tx.labIssueReview.update({where,data:{publishedAt:saved.releasedAt}});
      return {version:row.version};
    }else denied();
    return {saved:true};
  });
}
