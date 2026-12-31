import {afterEach,describe,expect,it,vi} from "vitest";
import type {Prisma} from "@prisma/client";
import {presenceOptions,verifyPresence} from "../lib/passkey-presence";
import {presenceFixture} from "./presence-fixture";
import {configuredCheckpointProvider,roundCheckpointProvider} from "../lib/participation-checkpoints";

afterEach(()=>vi.unstubAllEnvs());
describe("scoped passkey presence with the real WebAuthn verifier",()=>{
 it("checks the signed flags, origin, RP, challenge and current credential before updating a counter",async()=>{
  vi.stubEnv("DEMO_MODE","true");
  vi.stubEnv("HUMANLAND_PASSKEY_LAB_ORIGIN","http://localhost:3000");
  const f=presenceFixture();
  const updateMany=vi.fn(async()=>({count:1}));
  const session={expiresAt:new Date(Date.now()+60000),account:{id:"local",counter:0n,credentialId:f.credentialId,
   publicKey:f.publicKey,transports:[],membership:{memberId:"m",revokedAt:null}}};
  const tx={passkeyLabSession:{findUnique:async()=>session},passkeyLabAccount:{updateMany}} as unknown as Prisma.TransactionClient;
  const nonce="a".repeat(32);
  const options=await presenceOptions(tx,"m","s",nonce);
  expect(options).toMatchObject({rpId:"localhost",userVerification:"required",challenge:nonce,allowCredentials:[{id:f.credentialId}]});
  const verify=(response:unknown)=>verifyPresence(tx,"m","s",nonce,response);
  for(const bad of [null,"8",f.assertion(nonce,{flags:1}),f.assertion(nonce,{flags:4}),f.assertion("other"),
    f.assertion(nonce,{origin:"http://localhost:4000"}),f.assertion(nonce,{rp:"example.org"}),presenceFixture().assertion(nonce)]){
   await expect(verify(bad)).rejects.toThrow("Could not verify");
  }
  expect(updateMany).not.toHaveBeenCalled();
  await expect(verify(f.assertion(nonce))).resolves.toEqual(session.expiresAt);
  expect(updateMany).toHaveBeenCalledWith({where:{id:"local",counter:0n,credentialId:f.credentialId},data:{counter:1n}});
  await expect(verifyPresence(tx,"other","s",nonce,f.assertion(nonce))).rejects.toThrow("active workshop account");
  session.expiresAt=new Date(0);
  await expect(verify(f.assertion(nonce))).rejects.toThrow("active workshop account");
 });
 it("keeps provider selection stable across configuration changes",()=>{
  vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","PASSKEY");
  const policy={checkpointProvider:configuredCheckpointProvider(),checkpointSeed:"36".repeat(32)};
  vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","PUZZLE");
  const selected=Array.from({length:50},(_,i)=>roundCheckpointProvider(policy,"member"+i,"round"));
  expect(new Set(selected)).toEqual(new Set(["PASSKEY",null]));
 });
});
