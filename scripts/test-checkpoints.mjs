import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {catalogue} from "../lib/issues/catalogue.ts";
import {correction} from "../lib/issues/public-edition.ts";
import {preview,snapshot} from "../lib/issues/edition.ts";
import {packDirectory} from "../lib/issues/directory.ts";
import {publicKey,chain,checkSnapshot} from "../lib/issues/checkpoints.ts";

test("signed directory and offline recovery",async t=>{
  const cwd=mkdtempSync(join(tmpdir(),"hl-check-"));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  function run(...args){
    const script=["preserve","signed"].includes(args[0])?"issue-recovery":"issue-checkpoint";
    const path=fileURLToPath(new URL("./"+script+".mjs",import.meta.url));
    const result=spawnSync(process.execPath,["--experimental-strip-types",path,...args],{cwd,encoding:"utf8",timeout:15000});
    assert.equal(result.status,0,result.stdout+result.stderr);
    return result.stdout;
  }
  const save=(name,data)=>writeFileSync(join(cwd,name),JSON.stringify(data));
  const load=name=>JSON.parse(readFileSync(join(cwd,name),"utf8"));
  const all=[...catalogue].sort((a,b)=>a.id<b.id?-1:1);
  const histories=all.map(preview);
  save("base",await packDirectory(histories));
  const issue=all.at(-1),water=histories.at(-1);
  const update=correction(issue.editions.at(-1),{
    title:"Gate inspection",reason:"A revised sample.",observed:"7",impact:"Some routes failed.",
    experiment:"Repeat the observation.",next:"Which cases did we miss?",
    sourceTitle:"Another sample",sourceDate:"2026-10-10",method:"Review the register.",
    finding:"A difference.",limit:"One afternoon."
  },"2026-11-11");
  water.push(snapshot(issue.id,issue.topic,update,water.at(-1).manifest.digest));
  save("next",await packDirectory(histories));
  const pub="keys/public.json",priv="keys/private.json";
  run("keys","keys");
  run("sign",priv,"base","new","one");
  run("sign",priv,"next","one","two");
  run("sign",priv,"next","two","three",issue.id);
  await t.test("shared verifier agrees with CLI on an extension",async()=>{
    const checked=await chain(load("two"),await publicKey(load(pub)));
    assert.equal(await checkSnapshot(load("next"),checked),load("next").manifest.digest);
    assert.match(run("check",pub,"next","two","one"),/Extends saved/);
    assert.doesNotMatch(JSON.stringify(load("two")),/Gate inspection|private|draft|votes/);
  });
  await t.test("reject rollback, mismatched snapshot, stale signing and a competing release",()=>{
    assert.throws(()=>run("check",pub,"base","one","two"),/Newer release known/);
    assert.throws(()=>run("check",pub,"base","two"),/Missing or conflicting/);
    assert.throws(()=>run("sign",priv,"base","two","bad"));
    run("sign",priv,"base","one","fork",issue.id);
    assert.throws(()=>run("check",pub,"next","two","fork"),/Conflicting signed/);
  });
  await t.test("reject wrong key, omissions, extra fields and edits",()=>{
    run("keys","other");
    assert.throws(()=>run("check","other/public.json","next","two"));
    for(const edit of [r=>r.shift(),r=>r[0].draft="excluded",r=>r[1].manifest.entries.pop(),
      r=>r[1].manifest.previous="0".repeat(64),r=>r[0].signature="0".repeat(128)]){
      const rows=load("two");edit(rows);save("altered",rows);
      assert.throws(()=>run("check",pub,"next","altered"));
    }
  });
  await t.test("survive loss of one mirror and suppress held history",()=>{
    run("preserve","next","copies");
    const mirror="copies/mirror-b";
    rmSync(join(cwd,"copies/mirror-a"),{recursive:true});
    run("signed","two","full",pub,"one",mirror);
    assert.deepEqual(load("full/library.json"),load("next"));
    assert.throws(()=>run("signed","two","rollback",pub,"three",mirror),/Newer release/);
    assert.ok(!existsSync(join(cwd,"rollback")));
    run("signed","three","partial",pub,"three",mirror);
    assert.ok(!existsSync(join(cwd,"partial/library.json")));
    assert.ok(!existsSync(join(cwd,"partial",issue.id+".json")));
    assert.doesNotMatch(readFileSync(join(cwd,"partial/index.html"),"utf8"),/Gate inspection/);
    rmSync(join(cwd,mirror,all[0].id+".json"));
    assert.throws(()=>run("signed","three","missing",pub,"three",mirror),/No complete match/);
    assert.ok(!existsSync(join(cwd,"missing")));
  });
});
