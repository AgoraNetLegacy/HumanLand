import {describe,it,expect,vi,afterEach} from "vitest";
import {spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {library} from "../lib/issues/library";
import {preview,snapshot} from "../lib/issues/edition";
import {correction} from "../lib/issues/public-edition";
import {checkDownload,packDirectory,checkMessage,parseDownload,maxBytes} from "../lib/issues/directory";
import {GET} from "../app/challenges/archive/route";
import pins from "../lib/issues/releases.json";

const histories=()=>[...library].sort((a,b)=>a.id<b.id?-1:1).map(preview);
type Bundle=Awaited<ReturnType<typeof packDirectory>>;
const check=(file:unknown,reference?:unknown)=>checkDownload(file,reference,pins);
function extend(title="Gate inspection",i=2){
  const all=histories(),files=all[i],record=files.at(-1)!;
  const issue=library.find(item=>item.id===record.record.id)!;
  const revised=correction(issue.editions.at(-1)!,{
    title,reason:"A revised sample.",observed:"7",impact:"Some routes failed.",
    experiment:"Repeat the observation.",next:"Which cases did we miss?",
    sourceTitle:"Another sample",sourceDate:"2026-10-10",method:"Review the register.",
    finding:"A difference.",limit:"One afternoon."
  },"2026-11-11");
  files.push(snapshot(issue.id,issue.topic,revised,record.manifest.digest));
  return packDirectory(all);
}
afterEach(()=>vi.unstubAllEnvs());

describe("saved World challenges history",()=>{
  it("compares a directory, a local correction and an earlier edition without assuming freshness",async()=>{
    const before=await packDirectory(histories()),after=await extend();
    expect((await check(before)).title).toContain("No saved reference");
    expect((await check(after,after)).title).toContain("Matches");
    expect((await check(after,before)).changes).toEqual(["HL-WATER-0001 · Edition 6 → 7"]);
    const file=after.histories[2].at(-1)!;
    await expect(check(file)).rejects.toThrow(/needs a saved/);
    await expect(check(file,before)).rejects.toThrow(/needs a saved/);
    expect((await check(file,after)).digest).toBe(file.manifest.digest);
    expect((await check(before.histories[2][5],after)).detail).toContain("newer edition");
    await expect(check({...file,reviewer:"hidden"},after)).rejects.toThrow(/conflicts/);
    expect((await check(before.histories[0][0])).title).toContain("bundled catalogue");
  });
  it("distinguishes rollback, conflicting same-version histories and incomparable copies",async()=>{
    const before=await packDirectory(histories()),after=await extend();
    await expect(check(before,after)).rejects.toThrow(/Newer release known/);
    await expect(check(await extend("Alternate inspection"),after)).rejects.toThrow(/Conflicting history/);
    await expect(check(await extend("Another report",0),after)).rejects.toThrow(/Neither contains/);
  });
  it("requires a complete deterministic directory and intact supplied reference",async()=>{
    const valid=await extend();
    for(const alter of [
      (b:Bundle)=>b.histories.pop(), (b:Bundle)=>b.histories.reverse(),
      (b:Bundle)=>b.histories[1]=b.histories[0], (b:Bundle)=>b.histories[2].splice(4,1),
      (b:Bundle)=>b.histories[2][6].record.previous=null,
      (b:Bundle)=>b.histories[2][6].manifest.digest="a".repeat(64),
      (b:Bundle)=>b.directory.entries.pop(),(b:Bundle)=>b.directory.count++,
      (b:Bundle)=>b.directory.entries[0].status="withdrawn",
      (b:Bundle)=>b.manifest.digest="f".repeat(64),
      (b:Bundle)=>Object.assign(b.histories[2][6].record.sources[0],{draft:"private text"}),
      (b:Bundle)=>Object.assign(b,{vote:"private text"})
    ]){
      const broken=structuredClone(valid);alter(broken);
      await expect(check(broken)).rejects.toThrow();
      await expect(check(valid,broken)).rejects.toThrow(/reference could not/);
    }
  });
  it("rejects a recomputed correction that changes protected dissent",async()=>{
    const b=await extend(),files=b.histories[2],r=files.pop()!.record;
    const {id,topic,previous,...edition}=r;
    files.push(snapshot(id,topic as "Water",{...edition,source:r.sources.at(-1)!,dissent:"Replaced"},previous));
    await expect(check(await packDirectory(b.histories))).rejects.toThrow(/mismatch/);
  });
  it("withholds invalid input and never repeats parser errors",()=>{
    const bytes=(s:string)=>new TextEncoder().encode(s);
    expect(()=>parseDownload(bytes('{"a":2,"a":1}'))).toThrow();
    expect(()=>parseDownload(new Uint8Array([255]))).toThrow();
    expect(()=>parseDownload(new Uint8Array(maxBytes+1))).toThrow();
    expect(checkMessage(Error("private text"))).not.toContain("private text");
  });
  it("gates the demo and refuses account-specific selectors",async()=>{
    vi.stubEnv("DEMO_MODE","false");
    expect((await GET(new Request("http://localhost/challenges/archive"))).status).toBe(404);
    vi.stubEnv("DEMO_MODE","true");
    expect((await GET(new Request("http://localhost/challenges/archive?member=any"))).status).toBe(404);
    vi.stubEnv("NODE_ENV","production");
    expect((await GET(new Request("http://localhost/challenges/archive"))).status).toBe(404);
  });
  it("checks real files using only the offline CLI and gives failure exit codes",async()=>{
    const dir=mkdtempSync(join(tmpdir(),"hl-library-"));
    const path=(name:string)=>join(dir,name);
    const run=(a:string,b?:string)=>spawnSync(process.execPath,["--experimental-strip-types","scripts/check-issues.mjs",
      path(a),...(b?[path(b)]:[])],{encoding:"utf8"});
    try{
      const after=await extend();
      writeFileSync(path("saved"),JSON.stringify(await packDirectory(histories())));
      writeFileSync(path("new"),JSON.stringify(after));
      writeFileSync(path("edition"),JSON.stringify(after.histories[2].at(-1)));
      writeFileSync(path("bad"),"private marker");
      expect(run("new","saved").stdout).toContain("New editions found");
      expect(run("edition","new").status).toBe(0);
      expect(run("saved","new").status).toBe(1);
      expect(run("bad").stderr).not.toContain("private marker");
    }finally{rmSync(dir,{recursive:true,force:true})}
  });
});
