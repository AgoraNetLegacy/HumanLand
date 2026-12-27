// Exercise a real production build, even with the local demo flag left on.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";

const origin="http://127.0.0.1:3198";
const server=spawn(process.execPath,[
  "node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3198"
],{stdio:"inherit",env:{
  ...process.env, NODE_ENV:"production", DEMO_MODE:"true", NEXT_TELEMETRY_DISABLED:"1",
  DATABASE_URL:"postgresql://127.0.0.1:1/unavailable"
}});
const stopped=once(server,"exit");
const request=(path,options={})=>fetch(origin+path,{
  ...options,redirect:"error",signal:AbortSignal.timeout(10000)
});
try {
  for (let attempt=0; attempt<100; attempt++) {
    assert.equal(server.exitCode,null,"Production server exited during startup");
    try {
      const response=await request("/");
      assert.equal(response.status,200);
      assert.match(await response.text(),/available in local development only/i);
      break;
    } catch(error) {
      if(error.cause?.code!=="ECONNREFUSED" || attempt===99) throw error;
      await delay(200);
    }
  }
  assert.equal((await request("/investigations/food")).status,404);
  const exercise=await request("/investigations/metro-vancouver-rent/1");
  assert.equal(exercise.status,404);
  assert.doesNotMatch(await exercise.text(),/Two earners and a two-bedroom home/);
  for (const path of ["/workshop","/account-workshops","/passkeys"]) {
    const response=await request(path);
    assert.equal(response.status,200);
    assert.match(await response.text(),/<main class="disabled">/,path);
  }
  for (const [path,status,body] of [
    ["/api/demo/session",404,{handle:"alice"}],
    ["/api/demo/passkey",403,{action:"register-start",handle:"alice"}],
    ["/api/contribution",401,{}]
  ]) {
    const response=await request(path,{method:"POST",headers:{
      origin,"Content-Type":"application/json",cookie:"humanland-demo=alice"
    },body:JSON.stringify(body)});
    assert.equal(response.status,status,path);
    assert.equal(response.headers.has("set-cookie"),false,path);
  }
  assert.equal(server.exitCode,null);
  console.log("Production blocked fictional sessions, passkey enrollment and contributions.");
} finally {
  server.kill();
  await stopped;
}
