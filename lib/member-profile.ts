import {incoming} from "./workshop-invitations";
import {blockedPeers} from "./community-access";
import {communityTransaction} from "./community-db";
import {randomUUID} from "node:crypto";
import {Prisma,PrismaClient} from "@prisma/client";
import {getLabSession,lockLabSession,passkeyLabConfig} from "./passkey-lab";
import {WorkshopError} from "./workshop";
import {topics} from "./circle-topics.mjs";
import {avatars,emptyProfile,type OwnProfile,type ProfileFields} from "./profile-fields";

export const profileFields={avatar:true,bio:true,interests:true,shareAvatar:true,shareBio:true,shareInterests:true} as const;

function validateProfile(raw:unknown):ProfileFields {
  if(!raw || typeof raw!=="object" || Array.isArray(raw))throw new WorkshopError("A profile is required.");
  const p=raw as Record<string,unknown>;
  const {bio,avatar,interests,shareAvatar,shareBio,shareInterests}=p;
  if(typeof avatar!=="string" || !avatars.includes(avatar))throw new WorkshopError("Choose a built-in avatar.");
  if(typeof bio!=="string" || bio.length>180 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(bio))
    throw new WorkshopError("Use up to 180 characters for your introduction.");
  if(!Array.isArray(interests) || interests.length>topics.length || new Set(interests).size!==interests.length ||
    interests.some(t=>typeof t!=="string" || !topics.includes(t)))throw new WorkshopError("Choose interests from the topic list.");
  if(typeof shareAvatar!=="boolean" || typeof shareBio!=="boolean" || typeof shareInterests!=="boolean")
    throw new WorkshopError("Choose your sharing preferences.");
  return {avatar,bio:bio.trim(),interests,shareAvatar:shareAvatar&&avatar!=="Initial",
    shareBio:shareBio&&!!bio.trim(),shareInterests:shareInterests&&interests.length>0};
}

export async function saveProfile(db:PrismaClient,secret:unknown,raw:Record<string,unknown>):Promise<OwnProfile> {
  passkeyLabConfig();
  return communityTransaction(db,async tx=>{
    const accountId=await lockLabSession(tx,secret);
    const member=await tx.passkeyLabMembership.findUnique({where:{accountId},
      select:{id:true,revokedAt:true,account:{select:{handle:true}},profile:{select:{revision:true}}}});
    if(!member || member.revokedAt)throw new WorkshopError("An active demo membership is required.",403);
    if(member.account.handle!==raw.handle)throw new WorkshopError("Account changed. Reload before editing.",409);
    // Even clearing a profile rotates its revision so an older tab cannot restore sharing.
    if((member.profile?.revision??null)!==raw.revision)
      throw new WorkshopError("Your profile changed in another tab. Reload before saving.",409);
    const data={...validateProfile(raw.profile),revision:randomUUID()};
    await tx.labMemberProfile.upsert({where:{membershipId:member.id},create:{membershipId:member.id,...data},update:data});
    return data;
  });
}

// The caller supplies only its session. Private cards never query contribution
// text, poll choices, other members' links or any public-facing profile index.
export async function memberHome(db:PrismaClient,secret:unknown) {
  passkeyLabConfig();
  if(!secret)return null;
  return communityTransaction(db,async tx=>{
    const session=await getLabSession(tx,secret);
    if(session?.labMembership!=="ACTIVE")return null;
    const member=await tx.passkeyLabMembership.findFirst({
      where:{account:{handle:session.handle},revokedAt:null},
      select:{id:true,muted:{select:{circleId:true}},memberId:true,profile:{select:{...profileFields,revision:true}},
        circleLinks:{where:{OR:[{saved:true},{joinedAt:{not:null}}]},
          orderBy:[{saved:"desc"},{circle:{name:"asc"}}],
          select:{saved:true,joinedAt:true,following:true,circle:{select:{id:true,name:true,topic:true,starter:true,ownerId:true,archivedAt:true}}}}}
    });
    if(!member)return null;
    const memberId=member.memberId;
    const excluded=await blockedPeers(tx,member.id);
    const invitations=await incoming(tx,member.id,excluded);
    const muted=member.muted.map(m=>m.circleId);
    const links=member.circleLinks.filter(l=>!l.circle.archivedAt&&!muted.includes(l.circle.id)&&
      (!l.circle.ownerId||!excluded.includes(l.circle.ownerId)));
    const followed=links.filter(l=>l.joinedAt&&l.following).map(l=>l.circle.id);
    const feed=followed.length?await tx.labCircleLink.findMany({
      where:{circleId:{in:followed},membershipId:{notIn:[member.id,...excluded]},membership:{revokedAt:null},
        joinedAt:{not:null},question:{not:null},postedAt:{not:null},
        OR:[{review:null},{review:{decision:null}},{review:{decision:"Keep"}},{review:{outcome:"Restore"}}]},
      select:{circle:{select:{id:true,name:true}},question:true,postedAt:true,membership:{select:{account:{select:{handle:true}}}}},
      orderBy:[{postedAt:"desc"},{id:"desc"}],take:10
    }):[];
    const next=memberId?await tx.round.findFirst({
      where:{state:"OPEN",closesAt:{gt:new Date()},turns:{none:{memberId}},
        workshop:{passkeyLabWorkshop:{isNot:null},members:{some:{memberId}}}},
      select:{phase:true,kind:true,closesAt:true,workshop:{select:{id:true,title:true}}},
      orderBy:[{closesAt:"asc"},{id:"asc"}]
    }):null;
    return {handle:session.handle,profile:member.profile??{...emptyProfile,revision:null},
      invitationCount:invitations.length,muted,followingCount:followed.length,
      feed:feed.map(row=>({circle:row.circle,text:row.question!,posted:row.postedAt!.toISOString(),author:row.membership.account.handle})),
      circles:links.map(({circle:c,joinedAt,saved})=>({id:c.id,name:c.name,topic:c.topic,starter:c.starter,joined:!!joinedAt,saved})),
      turn:next?{...next.workshop,phase:next.phase,kind:next.kind,due:next.closesAt.toISOString()}:null};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}
export type MemberHome=NonNullable<Awaited<ReturnType<typeof memberHome>>>;
