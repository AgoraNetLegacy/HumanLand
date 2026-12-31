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
  for (const path of [
    "/welcome","/investigations/food","/challenges/review","/labs/reasoning","/help","/progress",
    "/challenges/connections","/challenges/dependencies","/challenges/gambling","/contracts","/contracts/example","/contracts?w=private","/contracts?record=public"
  ]) {
    const response=await request(path);
    assert.equal(response.status,404,path);
    assert.equal(response.headers.has("set-cookie"),false,path);
  }
  const exercise=await request("/investigations/metro-vancouver-rent/1");
  assert.equal(exercise.status,404);
  assert.doesNotMatch(await exercise.text(),/Two earners and a two-bedroom home/);
  for (const path of ["/workshop","/account-workshops","/passkeys"]) {
    const response=await request(path);
    assert.equal(response.status,200);
    assert.match(await response.text(),/<main class="disabled">/,path);
  }
  for (const [path,status,body] of [
    ["/api/demo/help",404,{terms:["vote"]}],
    ["/api/demo/session",404,{handle:"alice"}],
    ["/api/demo/passkey",403,{action:"register-start",handle:"alice"}],
    ["/api/demo/account-workshops",403,{action:"my-history"}],
    ["/api/demo/evidence-review",403,{action:"save"}],
    ["/api/demo/inbox",403,{action:"read"}],
    ["/api/demo/projects",403,{action:"approve"}],
    ["/api/demo/projects",403,{action:"contract-publish"}],
    ["/api/contribution",401,{}]
  ]) {
    const response=await request(path,{method:"POST",headers:{
      origin,"Content-Type":"application/json",cookie:"humanland-demo=alice"
    },body:JSON.stringify(body)});
    assert.equal(response.status,status,path);
    // An origin or session error alone would also return 403.
    if (status===403 && path!=="/api/demo/passkey") {
      assert.equal((await response.json()).error,"Passkey Lab is available only in local demo mode.",path);
    }
    assert.equal(response.headers.has("set-cookie"),false,path);
  }
  assert.equal(server.exitCode,null);
  console.log("Production blocked demo pages, sessions, enrollment, private actions and contributions.");
} finally {
  server.kill();
  await stopped;
}
