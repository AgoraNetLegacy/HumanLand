import {afterEach,describe,expect,it,vi} from "vitest";
import {configuredCheckpointProvider,selectedRound,verifyTurnstile} from "../lib/participation-checkpoints";
afterEach(()=>vi.unstubAllEnvs());
describe("checkpoint provider boundary",()=>{
 it("selects about a quarter of member-rounds stably without a client signal",()=>{
  const seed="36".repeat(32);
  const cases=Array.from({length:1000},(_,i)=>selectedRound(seed,"member-"+i,"round"));
  expect(cases.filter(Boolean).length).toBeGreaterThan(200);expect(cases.filter(Boolean).length).toBeLessThan(300);
  expect(cases).toEqual(Array.from({length:1000},(_,i)=>selectedRound(seed,"member-"+i,"round")));
 });
 it("does not silently fall back when configured Cloudflare keys are missing or dummy",()=>{
  vi.stubEnv("HUMANLAND_CHECKPOINT_PROVIDER","TURNSTILE");
  vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","");vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","");
  expect(()=>configuredCheckpointProvider()).toThrow("real, configured keys");
  vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","1x00000000000000000000AA");vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","1x0000000000000000000000000000000AA");
  expect(()=>configuredCheckpointProvider()).toThrow("real, configured keys");
 });
 it("verifies only success with the expected hostname, action, scope nonce and timestamp",async()=>{
  vi.stubEnv("HUMANLAND_TURNSTILE_SITE_KEY","local-test-mock-site");vi.stubEnv("HUMANLAND_TURNSTILE_SECRET_KEY","local-test-mock-secret");
  const nonce="n".repeat(32),ok={success:true,hostname:"localhost",action:"humanland_checkpoint",cdata:nonce,challenge_ts:new Date().toISOString()};
  const provider=vi.fn(async (_url:unknown,_options:unknown)=>Response.json(ok));
  await verifyTurnstile("fake-provider-response",nonce,provider as typeof fetch);
  expect(provider).toHaveBeenCalledTimes(1);
  const [url,options]=provider.mock.calls[0] as [string,RequestInit];
  expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
  expect(JSON.parse(String(options.body))).toEqual({secret:"local-test-mock-secret",response:"fake-provider-response"});
  for(const overrides of [{success:false},{hostname:"other.example"},{action:"other"},{cdata:"wrong"},{cdata:undefined},{challenge_ts:"invalid"},{challenge_ts:new Date(Date.now()-301000).toISOString()}]){
   await expect(verifyTurnstile("fake-provider-response",nonce,async()=>Response.json({...ok,...overrides}))).rejects.toThrow("did not validate");
  }
  await expect(verifyTurnstile("fake-provider-response",nonce,async()=>{throw Error("offline")})).rejects.toThrow("unavailable");
 });
});
