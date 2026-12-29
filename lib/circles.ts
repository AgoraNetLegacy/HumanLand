import {validSelection,valueIds,isValue} from "./values";
import {randomUUID} from "node:crypto";
import {activeAccount,blockedPeers,blockPeer} from "./community-access";
import {restricted,reviewQueue,reviewCards,reviewAction} from "./circle-review";
import {communityTransaction} from "./community-db";
import {boardProfile} from "./profile-fields";
import {profileFields} from "./member-profile";
import { Prisma, PrismaClient } from "@prisma/client";
import { getLabSession, lockLabSession, passkeyLabConfig } from "./passkey-lab";
import { WorkshopError } from "./workshop";
import { topics } from "./circle-topics.mjs";

function field(value:unknown,label:string,min:number,max:number) {
  const text=typeof value==="string" ? value.normalize("NFC").trim().replace(/\s+/gu," ") : "";
  if(text.length<min || text.length>max || /[\u0000-\u001f]/.test(text))
    throw new WorkshopError(label+" needs "+min+"–"+max+" characters.");
  return text;
}

function charterValues(raw:unknown,existing:string[]=[]){
  // Legacy clients omit this field. Never clear a steward's choices by omission.
  if(raw===undefined)return existing;
  if(!validSelection(raw))throw new WorkshopError("Choose each listed value at most once.");
  return valueIds.filter(id=>raw.includes(id));
}

// Project only the viewer's links. No reverse join to workshop, vote or draft data.
export async function circleDirectory(db:PrismaClient,secret:unknown,selected?:unknown) {
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    const active=session?.labMembership==="ACTIVE";
    const handle=session?.handle;
    const me=active?await tx.passkeyLabMembership.findFirstOrThrow({where:{account:{handle}},select:{id:true}}):null;
    const excluded=me?await blockedPeers(tx,me.id):[];
    const blocked=me?await tx.labMemberBlock.findMany({where:{blockerId:me.id},select:{blocked:{select:{account:{select:{handle:true}}}}}}):[];
    const rows=await tx.labCircle.findMany({
      where:active?{}:{ownerId:null},
      orderBy:[{createdAt:"desc"},{id:"asc"}],
      select:{id:true,name:true,topic:true,valueIds:true,purpose:true,starter:true,ownerId:true,
        revision:true,rules:true,namedSteward:true,archivedAt:true,owner:{select:{revokedAt:true,account:{select:{handle:true}}}},
        mutes:me?{where:{membershipId:me.id},select:{circleId:true}}:false,
        links:active?{where:{membership:{account:{handle}}},select:{saved:true,joinedAt:true,following:true,reviewRole:true}}:false}
    });
    const items=rows.map(({ownerId,owner,links,mutes,archivedAt,namedSteward,...circle})=>({
      reviewRole:links?.[0]?.reviewRole??"MEMBER",
      steward:namedSteward&&owner&&!owner.revokedAt?owner.account.handle:null,manage:!!me&&ownerId===me.id,
      muted:!!mutes?.length,following:!!links?.[0]?.following,archived:!!archivedAt,
      ...circle,example:ownerId===null,joined:!!links?.[0]?.joinedAt,saved:!!links?.[0]?.saved
    }));
    const chosen=items.find(c=>c.id===selected);
    const history=chosen&&chosen.revision>1?await tx.labCircleRevision.findMany({where:{circleId:chosen.id},
      select:{revision:true,purpose:true,rules:true,valueIds:true},orderBy:{revision:"desc"}}):[];
    const reviewers=chosen?.joined?await tx.labCircleLink.findMany({
      where:{circleId:chosen.id,joinedAt:{not:null},membershipId:{notIn:excluded},membership:{revokedAt:null},
        reviewRole:chosen.manage?{in:["VOLUNTEER","MODERATOR"]}:"MODERATOR"},
      select:{reviewRole:true,membership:{select:{account:{select:{handle:true}}}}}
    }):[];
    const reviews=chosen?.joined&&me?reviewCards(await reviewQueue(tx,chosen.id,
      rows.find(r=>r.id===chosen.id)!.ownerId),me.id):[];
    const posts=chosen?.joined ? await tx.labCircleLink.findMany({
      where:{circleId:chosen.id,membershipId:{notIn:excluded},joinedAt:{not:null},question:{not:null},membership:{revokedAt:null}},
      select:{questionKey:true,question:true,review:true,membership:{select:{profile:{select:profileFields},account:{select:{handle:true}}}}},
      orderBy:[{joinedAt:"asc"},{id:"asc"}]
    }) : [];
    return {items,active,handle,chosen,history,reviews,reviewers:reviewers.map(v=>({handle:v.membership.account.handle,appointed:v.reviewRole==="MODERATOR"})),blocked:blocked.map(b=>b.blocked.account.handle),
      questions:posts.filter(p=>p.questionKey&&!restricted(p.review)).map(p=>({
      id:p.questionKey!,text:p.question!,author:p.membership.account.handle,...boardProfile(p.membership.profile)
    }))};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type CircleView=Awaited<ReturnType<typeof circleDirectory>>;

// Prefill a new form only. A template never grants access or creates a workshop.
export async function circleTemplate(db:PrismaClient,secret:unknown,circle:unknown,idea?:unknown) {
  const {chosen,questions}=await circleDirectory(db,secret,circle);
  if(!chosen?.joined || chosen.archived) throw new WorkshopError("Join the circle before using a question.",403);
  const question=idea===undefined ? chosen.starter : questions.find(q=>q.id===idea)?.text;
  if(!question) throw new WorkshopError("This question is no longer available.",404);
  return {title:chosen.name,question};
}

export async function circleAction(db:PrismaClient,secret:unknown,input:Record<string,unknown>) {
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const accountId=await lockLabSession(tx,secret);
    const member=await activeAccount(tx,accountId,input.handle);
    const membershipId=member.id;
    const {action}=input;
    if(action==="create") {
      const name=field(input.name,"Circle name",3,60);
      if(isValue(name.normalize("NFKC").toLowerCase()))throw new WorkshopError("That name belongs to a foundational Circle. Give your community a distinct name.");
      const tags=charterValues(input.valueIds);
      const purpose=field(input.purpose,"Purpose",12,240);
      const starter=field(input.starter,"Opening question",8,240);
      if(typeof input.topic!=="string" || !topics.includes(input.topic)) throw new WorkshopError("Choose a topic.");
      if(await tx.labCircle.count({where:{ownerId:membershipId}})>=3)
        throw new WorkshopError("Each demo membership can create up to three circles.",409);
      try {
        return await tx.labCircle.create({data:{name,nameKey:name.toLowerCase(),purpose,starter,valueIds:tags,
          namedSteward:input.namedSteward==="yes",rules:input.rules?field(input.rules,"Participation rules",12,320):undefined,
          topic:input.topic,ownerId:membershipId,links:{create:{membershipId,joinedAt:new Date()}}},
          select:{id:true}});
      } catch(error) {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==="P2002")
          throw new WorkshopError("That circle name is already taken.",409);
        throw error;
      }
    }
    if(action==="unblock"){
      const target=field(input.target,"Handle",3,24);
      await tx.labMemberBlock.deleteMany({where:{blockerId:membershipId,blocked:{account:{handle:target}}}});
      return {id:null};
    }
    const circleId=field(input.circleId,"Circle ID",1,64);
    await tx.$queryRaw`SELECT "id" FROM "LabCircle" WHERE "id"=${circleId} FOR UPDATE`;
    const circle=await tx.labCircle.findUnique({where:{id:circleId}});
    if(!circle)throw new WorkshopError("Circle unavailable.",404);
    const key={membershipId,circleId};
    const where={membershipId_circleId:key};
    const link=await tx.labCircleLink.findUnique({where,include:{review:true}});
    const joined=!!link?.joinedAt;
    if(action==="name-steward"||action==="hide-steward"){
      if(circle.ownerId!==membershipId)throw new WorkshopError("Only the owner can choose this.",403);
      await tx.labCircle.update({where:{id:circleId},data:{namedSteward:action==="name-steward"}});
      return {id:circleId};
    }
    if(action==="volunteer"||action==="step-down"){
      if(!joined||circle.ownerId===membershipId||!circle.ownerId)throw new WorkshopError("Only joined peers of a member circle can volunteer.",403);
      if(action==="step-down"||link?.reviewRole==="MEMBER")
        await tx.labCircleLink.update({where,data:{reviewRole:action==="volunteer"?"VOLUNTEER":"MEMBER"}});
      return {id:circleId};
    }
    if(action==="appoint"||action==="dismiss"){
      if(!joined||circle.ownerId!==membershipId)throw new WorkshopError("Only the joined steward can appoint moderators.",403);
      const target=field(input.target,"Handle",3,24);
      const changed=await tx.labCircleLink.updateMany({
        where:{circleId,joinedAt:{not:null},reviewRole:action==="appoint"?"VOLUNTEER":"MODERATOR",
          membership:{account:{handle:target},revokedAt:null},membershipId:{notIn:await blockedPeers(tx,membershipId)}},
        data:{reviewRole:action==="appoint"?"MODERATOR":"MEMBER"}});
      if(!changed.count)throw new WorkshopError("The volunteer list changed. Refresh the circle.",409);
      return {id:circleId};
    }
    if(action==="revise"||action==="archive"){
      if(circle.ownerId!==membershipId||!joined)throw new WorkshopError("Only the joined steward can manage this circle.",403);
      if(circle.revision!==input.revision||circle.archivedAt)throw new WorkshopError("Circle changed. Reload before editing.",409);
      if(action==="archive"){
        await tx.labCircle.update({where:{id:circleId},data:{archivedAt:new Date()}});
        await tx.labCircleLink.updateMany({where:{circleId},data:{following:false}});
      }else{
        const purpose=field(input.purpose,"Purpose",12,240);
        const rules=field(input.rules,"Participation rules",12,320);
        const tags=charterValues(input.valueIds,circle.valueIds);
        if(circle.purpose===purpose&&circle.rules===rules&&tags.join()===circle.valueIds.join())
          throw new WorkshopError("Change the purpose, rules or values before publishing.");
        await tx.labCircle.update({where:{id:circleId},data:{purpose,rules,valueIds:tags,revision:{increment:1},
          history:{create:{valueIds:circle.valueIds,purpose:circle.purpose,rules:circle.rules,revision:circle.revision}}}});
      }
      return {id:circleId};
    }
    if(circle.archivedAt&&["join","ask","follow","save"].some(a=>a===action))
      throw new WorkshopError("This circle is archived.",409);
    if(action==="join"&&circle.revision!==(input.revision??1))
      throw new WorkshopError("The rules changed. Refresh and review them before joining.",409);
    if(action==="mute"||action==="unmute"){
      if(action==="mute"){
        await tx.labCircleMute.upsert({where,create:key,update:{}});
        await tx.labCircleLink.updateMany({where:key,data:{following:false}});
      }else await tx.labCircleMute.deleteMany({where:key});
      return {id:circleId};
    }
    if(action==="follow"||action==="unfollow"){
      if(!joined)throw new WorkshopError("Join this circle first.",403);
      if(action==="follow")await tx.labCircleMute.deleteMany({where:key});
      await tx.labCircleLink.update({where,data:{following:action==="follow"}});
      return {id:circleId};
    }
    if(action==="block"){
      if(!joined||typeof input.questionKey!=="string")throw new WorkshopError("Select a current question.",403);
      const post=await tx.labCircleLink.findFirst({where:{circleId,questionKey:input.questionKey,
        joinedAt:{not:null},membership:{revokedAt:null}},include:{review:true}});
      if(!post||restricted(post.review)||post.membershipId===membershipId)throw new WorkshopError("Question unavailable.",404);
      await blockPeer(tx,membershipId,post.membershipId);
      return {id:circleId};
    }
    if(action==="report"||action==="decide"||action==="appeal"||action==="resolve"){
      if(!joined)throw new WorkshopError("Join this circle first.",403);
      await reviewAction(tx,circleId,circle.ownerId,membershipId,input);
      return {id:circleId};
    }
    if(action==="join" || action==="save") {
      if(action==="join"&&!joined)await tx.labCircleMute.deleteMany({where:key});
      const data=action==="join"?{joinedAt:link?.joinedAt??new Date()}:{saved:true};
      await tx.labCircleLink.upsert({where,create:{...key,...data},update:data});
    } else if(action==="leave" || action==="unsave") {
      if(action==="leave"&&joined){
        await tx.labCircleMute.upsert({where,create:key,update:{}});
        await tx.labCircleReview.deleteMany({where:{linkId:link.id}});
      }
      if(link && (action==="leave"?link.saved:link.joinedAt))
        await tx.labCircleLink.update({where,data:action==="leave"?{joinedAt:null,reviewRole:"MEMBER",question:null,postedAt:null,questionKey:null,following:false}:{saved:false}});
      else if(link) await tx.labCircleLink.delete({where});
    } else if(action==="ask" || action==="remove") {
      if(!link?.joinedAt) throw new WorkshopError("Join this circle first.",403);
      const question=action==="ask"?field(input.question,"Question",8,240):null;
      if(action==="ask"&&restricted(link.review))throw new WorkshopError("Appeal or remove your hidden question first.",409);
      if(link.review)await tx.labCircleReview.delete({where:{linkId:link.id}});
      await tx.labCircleLink.update({where,data:{question,questionKey:question?randomUUID():null,postedAt:question?new Date():null}});
    } else throw new WorkshopError("Unknown circle action.");
    return {id:circleId};
  });
}
