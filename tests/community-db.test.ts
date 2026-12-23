import {Prisma,type PrismaClient} from "@prisma/client";
import {describe,expect,it,vi} from "vitest";
import {CommunityUpdateRequired,communityTransaction,updateOnly} from "../lib/community-db";
import {circleAction,circleDirectory} from "../lib/circles";
import {memberHome,saveProfile} from "../lib/member-profile";

const delegates={
  labCircle:{findMany:vi.fn()},
  labCircleLink:{findMany:vi.fn()},
  labMemberProfile:{findUnique:vi.fn(),upsert:vi.fn()}
};

function client(tx:object) {
  return {$transaction:async(work:(value:object)=>Promise<unknown>)=>work(tx)} as unknown as PrismaClient;
}

describe("community upgrade guard",()=>{
  it.each([{}, {...delegates,labCircle:undefined},{...delegates,labCircleLink:undefined},
    {...delegates,labMemberProfile:undefined}])("fails closed before reading or writing through an obsolete client",async tx=>{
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
