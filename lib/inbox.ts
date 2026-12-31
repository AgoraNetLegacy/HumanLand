import {endorsementNoticeKey} from "./endorsement-version";
import {restrictedCase} from "./visibility";
import {answerCorrection,correctionRequests,openCorrection,reviewList} from "./correction-requests";
import {createHash} from "node:crypto";
import {Prisma,type PrismaClient} from "@prisma/client";
import {activeAccount,blockedPeers} from "./community-access";
import {hasProjectModels} from "./community-models.mjs";
import {CommunityUpdateRequired,communityTransaction} from "./community-db";
import {getLabSession,lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {topics} from "./circle-topics.mjs";
import {incoming} from "./workshop-invitations";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Member={id:string;memberId:string|null};
type ActivityItem={
  key:string; kind:"endorsement"|"turn"|"collaboration"|"invitation"|"circle"|"question"|"finding";
  label:string; title:string; href:string; date:string;
};
const eventKey=(...parts:(string|number)[])=>createHash("sha256").update(JSON.stringify(parts)).digest("hex");
const circleUrl=(id:string)=>"/circles?c="+encodeURIComponent(id);
const recordUrl=(id:string)=>"/public-record/"+encodeURIComponent(id);
const newest=(a:ActivityItem,b:ActivityItem)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key);

async function circleActivity(tx:Tx,id:string,excluded:string[]){
  const watches=await tx.labTopicWatch.findMany({where:{membershipId:id},select:{topic:true,muted:true,since:true}});
  const subscriptions=watches.filter(w=>!w.muted);
  const muted=(await tx.labCircleMute.findMany({where:{membershipId:id},select:{circleId:true}})).map(m=>m.circleId);
  const rows=await tx.labCircleLink.findMany({
    where:{membershipId:id,circle:{OR:[{ownerId:null},{owner:{revokedAt:null}}]},OR:[{saved:true},{joinedAt:{not:null}}]},
    orderBy:[{saved:"desc"},{circle:{name:"asc"}}],
    select:{saved:true,joinedAt:true,following:true,circle:{select:{id:true,name:true,topic:true,valueIds:true,starter:true,ownerId:true,archivedAt:true}}}
  });
  const visible=rows.filter(({circle:c})=>!c.archivedAt&&(!c.ownerId||!excluded.includes(c.ownerId)));
  const saved=visible.filter(l=>l.saved).map(({circle:c})=>({id:c.id,name:c.name,topic:c.topic}));
  const circles=visible.filter(l=>!muted.includes(l.circle.id)).map(({circle:c,joinedAt,saved,following})=>({
    id:c.id,name:c.name,topic:c.topic,valueIds:c.valueIds,starter:c.starter,joined:!!joinedAt,saved,following
  }));
  const followed=circles.filter(c=>c.joined&&c.following).map(c=>c.id);
  // Topic discovery reads directory fields only, never the unjoined board.
  const discoveries=subscriptions.length?await tx.labCircle.findMany({
    where:{topic:{in:subscriptions.map(w=>w.topic)},archivedAt:null,id:{notIn:muted},
      OR:[{ownerId:null},{ownerId:{notIn:[id,...excluded]},owner:{revokedAt:null}}],
      links:{none:{membershipId:id,joinedAt:{not:null}}}},
    select:{id:true,name:true,topic:true,createdAt:true}
  }):[];
  const posts=followed.length?await tx.labCircleLink.findMany({
    where:{circleId:{in:followed},membershipId:{notIn:[id,...excluded]},membership:{revokedAt:null},
      joinedAt:{not:null},questionKey:{not:null},question:{not:null},postedAt:{not:null},
      OR:[{review:null},{review:{decision:null}},{review:{decision:"Keep"}},{review:{outcome:"Restore"}}]},
    select:{questionKey:true,circle:{select:{id:true,name:true}},question:true,postedAt:true,membership:{select:{account:{select:{handle:true}}}}},
    orderBy:[{postedAt:"desc"},{id:"desc"}]
  }):[];
  const stream:ActivityItem[]=[],alerts:ActivityItem[]=[];
  for(const c of discoveries){
    const item:ActivityItem={kind:"circle",key:eventKey("circle",c.id),label:c.topic+" · Explore a circle",
      title:c.name,date:c.createdAt.toISOString(),href:circleUrl(c.id)};
    stream.push(item);
    if(subscriptions.some(s=>s.topic===c.topic&&c.createdAt>s.since))alerts.push(item);
  }
  const feed=posts.map(row=>({circle:row.circle,text:row.question!,posted:row.postedAt!.toISOString(),author:row.membership.account.handle}));
  for(const [index,row] of posts.entries()){
    const p=feed[index];
    const item:ActivityItem={kind:"question",key:eventKey("question",row.questionKey!),label:p.circle.name+" · "+p.author,
      title:p.text,date:p.posted,href:circleUrl(p.circle.id)};
    stream.push(item);
    alerts.push(item);
  }
  return {circles,muted,saved,feed:feed.slice(0,10),stream,alerts,
    followingCount:followed.length,topics:watches.map(({topic,muted})=>({topic,muted}))};
}

async function findingActivity(tx:Tx,membershipId:string){
  const links=await tx.labFindingLink.findMany({
    where:{membershipId,workshop:{findings:{some:{}}}},
    select:{workshopId:true,afterVersion:true,savedAt:true,muted:true,
      workshop:{select:{title:true,findings:{orderBy:{version:"desc"},
        select:{id:true,version:true,publishedAt:true,changeKind:true,invalidatedAt:true}}}}},
    orderBy:[{savedAt:"desc"},{workshopId:"asc"}]
  });
  const stream:ActivityItem[]=[],alerts:ActivityItem[]=[];
  const records=links.map(({workshopId:id,workshop:w,afterVersion,savedAt,muted})=>{
    const latest=w.findings[0];
    if(afterVersion!==null&&!muted){
      for(const f of w.findings){
        if(f.invalidatedAt){
          // Don't present superseded text as current after a reopening.
          if(f===latest){
            const review:ActivityItem={kind:"finding",key:eventKey("review",f.id),title:w.title,
              label:"Under review · Version "+f.version,href:recordUrl(id),date:f.invalidatedAt.toISOString()};
            stream.push(review);
            alerts.push(review);
          }
          continue;
        }
        const label=f.changeKind==="CORRECTION"?"Correction":f.changeKind==="FOLLOW_UP"?"Follow-up":f.changeKind==="REVISED"?"Revised finding":"Published finding";
        const item:ActivityItem={kind:"finding",key:eventKey("finding",f.id),title:w.title,
          label:label+" · Version "+f.version,href:recordUrl(id)+"#finding-"+f.version,date:f.publishedAt.toISOString()};
        if(f===latest||f.version>afterVersion)stream.push(item);
        if(f.version>afterVersion)alerts.push(item);
      }
    }
    return {id,title:w.title,version:latest.version,underReview:!!latest.invalidatedAt,
      saved:!!savedAt,following:afterVersion!==null,muted};
  });
  return {stream,alerts,records};
}

// Metadata only. Both current volunteer grants, active accounts, the exact
// approved edition and its source must still be present. No author or note text.
async function collaborationNotices(tx:Tx,id:string):Promise<ActivityItem[]>{
  if(!hasProjectModels(tx))throw new CommunityUpdateRequired();
  const rows=await tx.$queryRaw<Array<{id:string;workshopId:string;title:string;expiresAt:Date;
    status:string;position:number|null;myTurn:boolean|null;sent:boolean}>>`
    SELECT x."id", x."workshopId", w."title", x."expiresAt", x."status", n."position",
      n."fromFirst" <> (x."firstId"=${id}) AS "myTurn",
      x."firstSent" = (x."firstId"=${id}) AS "sent"
    FROM "LabProjectExchange" x
    JOIN "PasskeyLabWorkshop" lab ON lab."workshopId"=x."workshopId"
    JOIN "Workshop" w ON w."id"=x."workshopId"
    JOIN "LabProjectEdition" e ON e."workshopId"=w."id" AND e."version"=x."version"
    JOIN "Finding" f ON f."workshopId"=w."id" AND f."version"=e."sourceVersion"
    LEFT JOIN LATERAL (
      SELECT "position","fromFirst" FROM "LabProjectNote"
      WHERE "exchangeId"=x."id" ORDER BY "position" DESC LIMIT 1
    ) n ON TRUE
    WHERE ${id} IN (x."firstId",x."secondId") AND x."status" IN ('PENDING','OPEN')
      AND x."expiresAt" > ${new Date()} AND e."publishedAt" IS NOT NULL AND f."invalidatedAt" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "Finding" WHERE "workshopId"=w."id" AND "version">f."version")
      AND NOT EXISTS (SELECT 1 FROM "LabProjectEdition" WHERE "workshopId"=w."id" AND "version">x."version" AND "publishedAt" IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM "LabMemberBlock" WHERE "blockerId" IN (x."firstId",x."secondId")
        AND "blockedId" IN (x."firstId",x."secondId"))
      AND 2=(SELECT count(*) FROM "LabProjectVolunteer" v
        JOIN "PasskeyLabMembership" m ON m."id"=v."membershipId"
        JOIN "WorkshopMember" wm ON wm."memberId"=m."memberId" AND wm."workshopId"=v."workshopId"
        WHERE v."workshopId"=w."id" AND v."introVersion"=x."version" AND v."introKey" IS NOT NULL
        AND v."membershipId" IN (x."firstId",x."secondId") AND m."revokedAt" IS NULL)
    ORDER BY x."expiresAt",x."id"`;
  return rows.filter(r=>r.status==="PENDING"?!r.sent:r.position===null?r.sent:r.myTurn).map(r=>({
    key:eventKey("project",r.id,r.status,r.position??0),kind:"collaboration",title:r.title,
    label:r.status==="PENDING"?"Review a volunteer introduction":r.position?"A project note is waiting":"Introduction accepted",
    date:r.expiresAt.toISOString(),href:"/projects?w="+encodeURIComponent(r.workshopId)+"#introductions"
  }));
}

// Rebuild from current permissions in a single snapshot. Marks alone can
// never produce a notification or recover a removed preview.
async function endorsementNotices(tx:Tx,memberId:string,excluded:string[]):Promise<ActivityItem[]>{
  const rows=await tx.labEndorsement.findMany({
    where:{memberId,contribution:{revisions:{some:{kind:"CORRECTION"}},workshop:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}}}},
    select:{id:true,workshopId:true,correctionCount:true,contribution:{select:{
      id:true,workshopId:true,workshop:{select:{title:true}},author:{select:{passkeyLabMembership:{select:{id:true,revokedAt:true}}}},
      kind:true,claimType:true,round:{select:{state:true}},labModerationCases:{select:{disposition:true,appealStatus:true}},
      revisions:{where:{kind:"CORRECTION"},orderBy:[{createdAt:"desc"},{id:"desc"}],take:1,select:{id:true,createdAt:true}},
      _count:{select:{revisions:{where:{kind:"CORRECTION"}}}}
    }}}
  });
  return rows.flatMap(({id,workshopId,correctionCount,contribution:c})=>{
    const latest=c.revisions[0],author=c.author.passkeyLabMembership;
    if(!latest||c._count.revisions<=correctionCount||c.workshopId!==workshopId||!author||author.revokedAt||
      excluded.includes(author.id)||c.claimType==="QUESTION"||c.labModerationCases.some(restrictedCase)||
      (c.kind==="PRIMARY"&&c.round.state!=="CLOSED"))return [];
    return [{kind:"endorsement" as const,key:endorsementNoticeKey(id,latest.id),title:c.workshop.title,
      label:"You endorsed version "+(correctionCount+1)+". Review version "+(c._count.revisions+1)+" and decide whether to change your support.",
      href:"/account-workshops?w="+encodeURIComponent(workshopId)+"#contribution-"+encodeURIComponent(c.id),
      date:latest.createdAt.toISOString()}];
  });
}

export async function projectInbox(tx:Tx,member:Member){
  const {id,memberId}=member;
  const excluded=await blockedPeers(tx,id);
  const {stream,alerts,...circles}=await circleActivity(tx,id,excluded);
  const findings=await findingActivity(tx,id);
  const requests=memberId?await correctionRequests(tx,id):[];
  const reviews=await reviewList(tx,id,requests);
  const pending=new Set(reviews.filter(r=>!r.answered).map(r=>r.key));
  for(const r of requests){
    if(!r.projectId){
      // Keep the existing public update and its read/clear identity.
      const notice=findings.alerts.find(a=>a.key===eventKey("finding",r.correctionId));
      if(notice&&pending.has(r.key)){
        notice.label+=" · Review impact";
        notice.href=r.href;
      }
    }else if(pending.has(r.key)){
      findings.alerts.push({kind:"finding",key:r.key,title:r.title,label:r.label,href:r.href,date:r.publishedAt.toISOString()});
    }
  }
  const invitations=await incoming(tx,id,excluded);
  const rounds=memberId?await tx.round.findMany({
    where:{state:"OPEN",closesAt:{gt:new Date()},turns:{none:{memberId}},
      workshop:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}}},
    select:{id:true,phase:true,kind:true,closesAt:true,workshop:{select:{id:true,title:true}}},
    orderBy:[{closesAt:"asc"},{id:"asc"}]
  }):[];
  const next=rounds[0];
  const upcoming:ActivityItem[]=rounds.map(r=>({
    kind:"turn",key:eventKey("turn",r.id,r.closesAt.toISOString()),title:r.workshop.title,date:r.closesAt.toISOString(),
    label:r.phase+(r.kind==="RESPONSE"?" · Response":" · Initial turn"),
    href:"/account-workshops?w="+encodeURIComponent(r.workshop.id)
  }));
  if(invitations.length){
    const first=invitations.map(i=>i.expires).sort()[0];
    upcoming.push({kind:"invitation",key:eventKey("invites",...invitations.map(i=>i.id).sort()),
      title:"Workshop invitations · "+invitations.length,label:"Review in My workshops",date:first,href:"/account-workshops#invitations"});
  }
  if(memberId)upcoming.push(...await collaborationNotices(tx,id));
  if(memberId)alerts.push(...await endorsementNotices(tx,memberId,excluded));
  const following=[...stream,...findings.stream].sort(newest);
  const notices=[...upcoming.sort((a,b)=>a.date.localeCompare(b.date)),...[...alerts,...findings.alerts].sort(newest)];
  const marks=notices.length?await tx.labInboxMark.findMany({where:{membershipId:id,eventKey:{in:notices.map(n=>n.key)}},
    select:{eventKey:true,cleared:true}}):[];
  const state=new Map(marks.map(m=>[m.eventKey,m.cleared]));
  const inbox=notices.filter(n=>!state.get(n.key)).map(n=>({...n,read:state.has(n.key)}));
  return {...circles,reviews,records:findings.records,following,inbox,unread:inbox.filter(n=>!n.read).length,
    invitationCount:invitations.length,
    turn:next?{...next.workshop,phase:next.phase,kind:next.kind,due:next.closesAt.toISOString()}:null};
}
function forInbox({reviews,following,inbox,unread,records,topics,saved,circles}:Awaited<ReturnType<typeof projectInbox>>){
  return {reviews,following,inbox,unread,records,topics,saved,
    circles:circles.filter(c=>c.joined&&c.following).map(({id,name})=>({id,name}))};
}
export type Activity=ReturnType<typeof forInbox>;

export async function loadInbox(db:PrismaClient,secret:unknown,review?:unknown){
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const member=await tx.passkeyLabMembership.findFirst({where:{account:{handle:session.handle},revokedAt:null},select:{id:true,memberId:true}});
    return member?{handle:session.handle,activity:forInbox(await projectInbox(tx,member)),review:await openCorrection(tx,member.id,review)}:null;
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}

export async function inboxAction(db:PrismaClient,secret:unknown,input:Record<string,unknown>){
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    if(input.action==="assess-correction")return answerCorrection(tx,secret,input);
    const member=await activeAccount(tx,await lockLabSession(tx,secret),input.handle);
    const membershipId=member.id;
    const {action,target}=input;
    if(typeof target!=="string"||!target||target.length>128)throw new WorkshopError("Select a current item.");
    if(action==="read"||action==="unread"||action==="clear"){
      const current=await projectInbox(tx,member);
      if(!current.inbox.some(n=>n.key===target))throw new WorkshopError("This item is no longer available. Refresh the inbox.",409);
      const key={membershipId,eventKey:target};
      if(action==="unread")await tx.labInboxMark.deleteMany({where:key});
      else await tx.labInboxMark.upsert({where:{membershipId_eventKey:key},create:{...key,cleared:action==="clear"},update:{cleared:action==="clear"}});
      return;
    }
    if(action==="watch-topic"||action==="drop-topic"||action==="mute-topic"||action==="resume-topic"){
      if(!topics.includes(target))throw new WorkshopError("Choose a listed topic.");
      const key={membershipId,topic:target};
      const where={membershipId_topic:key};
      if(action==="drop-topic")await tx.labTopicWatch.deleteMany({where:key});
      else if(action==="watch-topic")await tx.labTopicWatch.upsert({where,create:key,update:{}});
      else {
        const mute=action==="mute-topic";
        await tx.labTopicWatch.updateMany({where:{...key,muted:!mute},data:{muted:mute,...(!mute?{since:new Date()}:{})}});
      }
      return;
    }
    if(action!=="save"&&action!=="unsave"&&action!=="follow"&&action!=="unfollow"&&action!=="mute"&&action!=="resume")
      throw new WorkshopError("Unknown inbox action.");
    const latest=await tx.finding.findFirst({where:{workshopId:target},orderBy:{version:"desc"},select:{version:true,invalidatedAt:true}});
    if(!latest)throw new WorkshopError("Published finding unavailable.",404);
    if(latest.version!==input.version)throw new WorkshopError("The record changed. Refresh before updating it.",409);
    const key={membershipId,workshopId:target};
    const where={membershipId_workshopId:key};
    const existing=await tx.labFindingLink.findUnique({where});
    let {afterVersion=null,savedAt=null,muted=false}=existing??{};
    if(action==="save")savedAt??=new Date();
    if(action==="unsave")savedAt=null;
    if(action==="follow"||action==="resume"){
      if(latest.invalidatedAt)throw new WorkshopError("Wait for a revised finding before following.",409);
      if(action==="follow"&&afterVersion===null)afterVersion=latest.version;
      if(action==="resume"&&muted){muted=false;afterVersion=latest.version}
    }
    if(action==="mute"&&afterVersion!==null)muted=true;
    if(action==="unfollow"){afterVersion=null;muted=false}
    if(!savedAt&&afterVersion===null)await tx.labFindingLink.deleteMany({where:key});
    else {
      const data={savedAt,afterVersion,muted};
      await tx.labFindingLink.upsert({where,create:{...key,...data},update:data});
    }
  });
}
