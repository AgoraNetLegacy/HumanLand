import {test} from "node:test";
import assert from "node:assert/strict";
import {copyFileSync,mkdirSync,renameSync,linkSync,mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from "node:fs";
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
    return execute(cwd,fileURLToPath(new URL(".",import.meta.url)),...args);
  }
  function execute(cwd,scripts,...args){
    const script=["build","audit"].includes(args[0])?"issue-mirror":["preserve","signed"].includes(args[0])?"issue-recovery":"issue-checkpoint";
    const path=join(scripts,script+".mjs");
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
  await t.test("independent folder maintenance, repair, withdrawal and clean offline restore",()=>{
    run("preserve","base","initial");
    run("preserve","next","newer");
    const a="initial/mirror-a",b="newer/mirror-b";
    const name=issue.id+".json";
    const initial=run("build",pub,"one","one","operator-a",a);
    assert.match(initial,/12 editions/);
    assert.throws(()=>run("audit",pub,"one","two","operator-a"),/older/);
    assert.throws(()=>run("build",pub,"two","one","stale",a),/Newer release/);
    assert.throws(()=>run("build",pub,"one","two","operator-a",b),/unused/);
    assert.throws(()=>run("build",pub,"one","two","incomplete",a),/Missing a permitted/);
    assert.ok(!existsSync(join(cwd,"incomplete")));
    assert.throws(()=>run("build",pub,"one","two",join(b,"nested"),b),/outside/);
    const second=run("build",pub,"one","two","operator-b",b);
    assert.match(second,/13 editions/);
    const first=all[0].id+".json";
    rmSync(join(cwd,"operator-b",first));
    assert.throws(()=>run("audit",pub,"two","two","operator-b"),/missing/);
    const repaired=run("build",pub,"one","two","repaired","operator-a","operator-b");
    const digest=output=>output.match(/Recovery index SHA-256 ([0-9a-f]{64})/)[1];
    assert.equal(digest(repaired),digest(second));
    save("operator-b/"+name,[{draft:"PRIVATE_MARKER"}]);
    assert.throws(()=>run("audit",pub,"two","two","operator-b"),e=>
      /invalid or unreadable/.test(e.message)&&!e.message.includes("PRIVATE_MARKER"));
    assert.throws(()=>run("audit",pub,"two","three","repaired"),/withheld material/);
    const limited=run("build",pub,"two","three","restricted","repaired");
    assert.ok(!existsSync(join(cwd,"restricted",name)));
    save("restricted/PRIVATE_MARKER",[]);
    assert.throws(()=>run("audit",pub,"three","three","restricted"),e=>
      /Unexpected/.test(e.message)&&!e.message.includes("PRIVATE_MARKER"));
    rmSync(join(cwd,"restricted/PRIVATE_MARKER"));
    linkSync(join(cwd,"restricted",first),join(cwd,"alias"));
    assert.throws(()=>run("audit",pub,"three","three","restricted"),/invalid or unreadable/);
    rmSync(join(cwd,"alias"));

    // A second installation gets only reader code, public verification
    // material and one surviving mirror. No npm install or database.
    const clean=join(cwd,"clean");
    for(const dir of ["scripts","lib/issues"])mkdirSync(join(clean,dir),{recursive:true});
    for(const file of ["scripts/issue-file.mjs","scripts/issue-mirror.mjs","scripts/issue-recovery.mjs",
      "lib/public-record-schema.mjs","lib/workshop-error.ts","lib/issues/releases.json",
      ...["catalogue","checkpoints","directory","recovery","offline-reader","public-edition","correction-fields"].map(n=>"lib/issues/"+n+".ts")]){
      copyFileSync(new URL("../"+file,import.meta.url),join(clean,file));
    }
    for(const file of [pub,"two","three"])copyFileSync(join(cwd,file),join(clean,file===pub?"public":file));
    for(const dir of ["initial","newer","operator-a","operator-b"])rmSync(join(cwd,dir),{recursive:true});
    renameSync(join(cwd,"repaired"),join(clean,"mirror"));
    const reader=(...args)=>execute(clean,join(clean,"scripts"),...args);
    const audit=reader("audit","public","two","two","mirror");
    assert.equal(digest(audit),digest(second));
    const full=reader("signed","two","result","public","two","mirror");
    assert.deepEqual(load("clean/result/library.json"),load("next"));
    assert.equal(load("clean/result/reference.json").manifest.digest,digest(audit));
    const redacted=reader("build","public","two","three","held","mirror");
    assert.equal(digest(redacted),digest(limited));
    assert.doesNotMatch(reader("signed","three","safe","public","three","held"),/Gate inspection/);
    assert.ok(!existsSync(join(clean,"safe",name)));
    console.log("Clean reader",audit.trim(),full.trim(),redacted.trim());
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
