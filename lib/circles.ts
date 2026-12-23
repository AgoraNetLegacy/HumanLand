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

// Project only the viewer's links. No reverse join to workshop, vote or draft data.
export async function circleDirectory(db:PrismaClient,secret:unknown,selected?:unknown) {
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    const active=session?.labMembership==="ACTIVE";
    const handle=session?.handle;
    const rows=await tx.labCircle.findMany({
      where:active?{}:{ownerId:null},
      orderBy:[{createdAt:"desc"},{id:"asc"}],
      select:{id:true,name:true,topic:true,purpose:true,starter:true,ownerId:true,
        links:active?{where:{membership:{account:{handle}}},select:{saved:true,joinedAt:true}}:false}
    });
    const items=rows.map(({ownerId,links,...circle})=>({
      ...circle,example:ownerId===null,joined:!!links?.[0]?.joinedAt,saved:!!links?.[0]?.saved
    }));
    const chosen=items.find(c=>c.id===selected);
    const posts=chosen?.joined ? await tx.labCircleLink.findMany({
      where:{circleId:chosen.id,joinedAt:{not:null},question:{not:null},membership:{revokedAt:null}},
      select:{id:true,question:true,membership:{select:{profile:{select:profileFields},account:{select:{handle:true}}}}},
      orderBy:[{joinedAt:"asc"},{id:"asc"}]
    }) : [];
    return {items,active,handle,chosen,questions:posts.map(p=>({
      id:p.id,text:p.question!,author:p.membership.account.handle,...boardProfile(p.membership.profile)
    }))};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type CircleView=Awaited<ReturnType<typeof circleDirectory>>;

// Prefill a new form only. A template never grants access or creates a workshop.
export async function circleTemplate(db:PrismaClient,secret:unknown,circle:unknown,idea?:unknown) {
  const {chosen,questions}=await circleDirectory(db,secret,circle);
  if(!chosen?.joined) throw new WorkshopError("Join the circle before using a question.",403);
  const question=idea===undefined ? chosen.starter : questions.find(q=>q.id===idea)?.text;
  if(!question) throw new WorkshopError("This question is no longer available.",404);
  return {title:chosen.name,question};
}

export async function circleAction(db:PrismaClient,secret:unknown,input:Record<string,unknown>) {
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const accountId=await lockLabSession(tx,secret);
    const member=await tx.passkeyLabMembership.findUnique({
      where:{accountId},select:{id:true,revokedAt:true,account:{select:{handle:true}}}
    });
    if(!member || member.revokedAt) throw new WorkshopError("Activate a demo membership first.",403);
    if(input.handle!==member.account.handle) throw new WorkshopError("Account changed. Reload the page.",409);
    const membershipId=member.id;
    const {action}=input;
    if(action==="create") {
      const name=field(input.name,"Circle name",3,60);
      const purpose=field(input.purpose,"Purpose",12,240);
      const starter=field(input.starter,"Opening question",8,240);
      if(typeof input.topic!=="string" || !topics.includes(input.topic)) throw new WorkshopError("Choose a topic.");
      if(await tx.labCircle.count({where:{ownerId:membershipId}})>=3)
        throw new WorkshopError("Each demo membership can create up to three circles.",409);
      try {
        return await tx.labCircle.create({data:{name,nameKey:name.toLowerCase(),purpose,starter,
          topic:input.topic,ownerId:membershipId,links:{create:{membershipId,joinedAt:new Date()}}},
          select:{id:true}});
      } catch(error) {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==="P2002")
          throw new WorkshopError("That circle name is already taken.",409);
        throw error;
      }
    }
    const circleId=field(input.circleId,"Circle ID",1,64);
    if(!await tx.labCircle.findUnique({where:{id:circleId},select:{id:true}}))
      throw new WorkshopError("Circle unavailable.",404);
    const key={membershipId,circleId};
    const where={membershipId_circleId:key};
    const link=await tx.labCircleLink.findUnique({where});
    if(action==="join" || action==="save") {
      const data=action==="join"?{joinedAt:link?.joinedAt??new Date()}:{saved:true};
      await tx.labCircleLink.upsert({where,create:{...key,...data},update:data});
    } else if(action==="leave" || action==="unsave") {
      if(link && (action==="leave"?link.saved:link.joinedAt))
        await tx.labCircleLink.update({where,data:action==="leave"?{joinedAt:null,question:null}:{saved:false}});
      else if(link) await tx.labCircleLink.delete({where});
    } else if(action==="ask" || action==="remove") {
      if(!link?.joinedAt) throw new WorkshopError("Join this circle first.",403);
      const question=action==="ask"?field(input.question,"Question",8,240):null;
      await tx.labCircleLink.update({where,data:{question}});
    } else throw new WorkshopError("Unknown circle action.");
    return {id:circleId};
  });
}
