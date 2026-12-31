import {Prisma,PrismaClient} from "@prisma/client";
import {describe,expect,it,vi} from "vitest";
import {lockAdmission} from "../lib/cohort-lab.mjs";
import {MembershipUpdateRequired,readMembershipPolicy,requireMembershipClient} from "../lib/membership-db";

function fixture(missing?:string) {
  const fields=(keys:string[])=>Object.fromEntries(keys.filter(k=>k!==missing).map(k=>[k,{}]));
  const lookup=vi.fn();
  const db={
    labAdmissionCohort:{findUnique:lookup,fields:fields(["id","capacity","closedAt","witnessed","releasedAt"])},
    labAttendanceWitness:{findUnique:vi.fn(),fields:fields(["cohortId","accountId","seat","observed","submittedAt"])}
  } as unknown as PrismaClient;
  return {db,lookup};
}

describe("Membership schema updates",()=>{
  it("accepts the actual generated client without a database connection",()=>{
    expect(()=>requireMembershipClient(new PrismaClient())).not.toThrow();
  });
  it.each(["witnessed","releasedAt","observed"])("stops before admission when %s is missing",async key=>{
    const {db,lookup}=fixture(key);
    expect(()=>requireMembershipClient(db)).toThrow(MembershipUpdateRequired);
    await expect(readMembershipPolicy(db)).rejects.toMatchObject({status:503});
    await expect(lockAdmission(db)).rejects.toThrow("updated Prisma client");
    expect(lookup).not.toHaveBeenCalled();
  });
  it.each(["P2021","P2022"])("keeps setup paused on database error %s",async code=>{
    const {db,lookup}=fixture();
    lookup.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("private marker",{code,clientVersion:"test"}));
    const result=readMembershipPolicy(db);
    await expect(result).rejects.toMatchObject({status:503,message:expect.stringContaining("npm run demo")});
    await expect(result).rejects.not.toMatchObject({message:expect.stringContaining("private marker")});
  });
  it("preserves missing, held, released and closed cohort states",async()=>{
    const {db,lookup}=fixture();
    const held={capacity:5,witnessed:true,releasedAt:null,closedAt:null};
    lookup.mockResolvedValueOnce(null).mockResolvedValueOnce(held)
      .mockResolvedValueOnce({...held,releasedAt:new Date()})
      .mockResolvedValueOnce({...held,witnessed:false,closedAt:new Date()});
    await expect(readMembershipPolicy(db)).resolves.toBeNull();
    await expect(readMembershipPolicy(db)).resolves.toEqual({capacity:null,closed:false});
    await expect(readMembershipPolicy(db)).resolves.toEqual({capacity:5,closed:false});
    await expect(readMembershipPolicy(db)).resolves.toEqual({capacity:5,closed:true});
    const error=new TypeError("unrelated failure");
    lookup.mockRejectedValue(error);
    await expect(readMembershipPolicy(db)).rejects.toBe(error);
  });
});
