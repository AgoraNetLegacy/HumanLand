import {publicContracts} from "../lib/contracts";
import {publishedProjects,projectWorkspace,projectAction} from "../lib/institution-projects";
import {Prisma,type PrismaClient} from "@prisma/client";
import {describe,expect,it,vi} from "vitest";
import {CommunityUpdateRequired,communityTransaction,updateOnly} from "../lib/community-db";
import {circleAction,circleDirectory} from "../lib/circles";
import {memberHome,saveProfile} from "../lib/member-profile";

const delegates={
  ...Object.fromEntries(["labTopicWatch","labInboxMark","labFindingLink","labCircleRevision","labMemberBlock","labCircleMute","labCircleReview","labWorkshopInvitation"].map(k=>[k,{findMany:vi.fn()}])),
  labCircleRevision:{fields:{valueIds:{}},findMany:vi.fn()},
  labCircle:{fields:{namedSteward:{},valueIds:{}},findMany:vi.fn()},
  labCircleLink:{fields:{reviewRole:{}},findMany:vi.fn()},
  labMemberProfile:{findUnique:vi.fn(),upsert:vi.fn()}
};

function client(tx:object) {
  return {$transaction:async(work:(value:object)=>Promise<unknown>)=>work(tx)} as unknown as PrismaClient;
}

describe("community upgrade guard",()=>{
  it.each([{}, {...delegates,labCircle:{fields:{namedSteward:{}},findMany:vi.fn()}}, {...delegates,labInboxMark:undefined}, {...delegates,labCircle:undefined},{...delegates,labCircleLink:undefined},
    {...delegates,labCircleReview:undefined},{...delegates,labWorkshopInvitation:undefined},{...delegates,labMemberProfile:undefined}])("fails closed before reading or writing through an obsolete client",async tx=>{
    vi.stubEnv("DEMO_MODE","true");
    try {
      const db=client(tx);
      await expect(circleDirectory(db,undefined)).rejects.toBeInstanceOf(CommunityUpdateRequired);
      await expect(circleAction(db,"session",{action:"join"})).rejects.toMatchObject({status:503});
      await expect(memberHome(db,"session").catch(updateOnly)).resolves.toBeUndefined();
      await expect(saveProfile(db,"session",{})).rejects.toMatchObject({status:503});
      expect(delegates.labCircle.findMany).not.toHaveBeenCalled();
      expect(delegates.labMemberProfile.upsert).not.toHaveBeenCalled();
    } finally {vi.unstubAllEnvs()}
  });
  it("detects a pre-project client on public, private and mutation paths",async()=>{
    vi.stubEnv("DEMO_MODE","true");
    try{
      const db=client(delegates);
      await expect(publishedProjects(db)).rejects.toBeInstanceOf(CommunityUpdateRequired);
      await expect(projectWorkspace(db,"session").catch(updateOnly)).resolves.toBeUndefined();
      await expect(projectAction(db,"session",{workshopId:"test"})).rejects.toMatchObject({status:503});
    }finally{vi.unstubAllEnvs()}
  });
  it.each(["P2021","P2022"])("handles an older database schema (%s) without exposing query details",async code=>{
    const error=new Prisma.PrismaClientKnownRequestError("private query marker",{code,clientVersion:"test"});
    const result=communityTransaction(client(delegates),async()=>{throw error});
    await expect(result).rejects.toMatchObject({status:503,message:expect.stringContaining("npm run demo")});
    await expect(result).rejects.not.toMatchObject({message:expect.stringContaining("private query marker")});
  });
  it("keeps unrelated failures visible and returns healthy results unchanged",async()=>{
    const db=client(delegates);
    const error=new TypeError("unrelated error");
    await expect(communityTransaction(db,async()=>{throw error}).catch(updateOnly)).rejects.toBe(error);
    await expect(communityTransaction(db,async()=>42)).resolves.toBe(42);
  });
});

it("blocks proposal reads on a pre-contract Prisma client",async()=>{
  vi.stubEnv("DEMO_MODE","true");
  try{
    await expect(publicContracts(client(delegates))).rejects.toBeInstanceOf(CommunityUpdateRequired);
  }finally{vi.unstubAllEnvs()}
});
