import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync,existsSync,rmSync,symlinkSync,writeFileSync,renameSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {library} from "../lib/issues/library";
import {preview,snapshot} from "../lib/issues/edition";
import {correction} from "../lib/issues/public-edition";
import {packDirectory,checkDownload} from "../lib/issues/directory";
import {referenceFor} from "../lib/issues/recovery";
import {renderReader} from "../lib/issues/offline-reader";
import {GET} from "../app/challenges/offline/route";
import pins from "../lib/issues/releases.json";

const water="HL-WATER-0001",hold="--withhold="+water,file=water+".json";
function histories(title?:string){
  const issues=[...library].sort((a,b)=>a.id<b.id?-1:1);
  const all=issues.map(preview);
  if(title){
    const issue=issues.find(i=>i.id===water)!;
    const files=all[issues.indexOf(issue)];
    const next=correction(issue.editions.at(-1)!,{
      title,reason:"The count included a locked gate.",observed:"71",impact:"One more home is out of reach.",
      experiment:"Check the gate at night.",next:"Which routes are open?",
      sourceTitle:"Follow-up visit",sourceDate:"2026-10-10",method:"Walk each route.",
      finding:"One locked gate.",limit:"Only one night."
    },"2026-11-11");
    files.push(snapshot(water,issue.topic,next,files.at(-1)!.manifest.digest));
  }
  return all;
}

let dir:string;
const path=(name:string)=>join(dir,name);
const save=(name:string,data:unknown)=>writeFileSync(path(name),JSON.stringify(data));
const load=(name:string)=>readFileSync(path(name),"utf8");
function cli(...args:string[]){
  return spawnSync(process.execPath,["--experimental-strip-types",join(process.cwd(),"scripts/issue-recovery.mjs"),...args],
    {cwd:dir,encoding:"utf8",env:{NODE_ENV:"test"},timeout:10000});
}
const a="store/mirror-a",b="store/mirror-b",ref="trusted.json";
async function prepare(...options:string[]){
  const bundle=await packDirectory(histories("Gate audit"));
  save("original",bundle);
  const result=cli("preserve","original","store",...options);
  expect(result.status,result.stderr).toBe(0);
  renameSync(path("store/reference.json"),path(ref));
  rmSync(path("original"));
  return bundle;
}
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),"hl-recovery-"))});
afterEach(()=>{rmSync(dir,{recursive:true,force:true});vi.unstubAllEnvs()});

describe("public library recovery without the publisher",()=>{
  it("rebuilds the exact snapshot and reading copy after losing one mirror and the original",async()=>{
    const original=await prepare();
    rmSync(path(a),{recursive:true});
    const result=cli("recover",ref,"read",a,b);
    expect(result.status,result.stderr).toBe(0);
    expect(result.stdout).toContain("missing");
    expect(load("read/library.json")).toBe(JSON.stringify(original));
    expect((await checkDownload(JSON.parse(load("read/library.json")),original,pins)).title).toContain("Matches");
    const html=load("read/index.html");
    const latest=original.histories.at(-1)!.at(-1)!;
    for(const s of ["Gate audit","13 editions","Only one night.",latest.record.dissent,latest.manifest.digest,
      "81 homes appear within a ten-minute walk.","default-src 'none'"])expect(html).toContain(s);
    expect(html).not.toMatch(/<script|<iframe|<form|\ssrc=|href="(?!#)/i);
    expect(cli("recover",ref,"read",b).status).toBe(1);
    expect(load("read/index.html")).toBe(html);
  });
  it("combines only complete matching histories, refuses missing files and ignores mirror extras",async()=>{
    const bundle=await prepare();
    const other=bundle.histories[0][0].record.id+".json";
    rmSync(path(a+"/"+other));
    save(b+"/"+file,{draft:"hidden marker"});
    save(b+"/extra.json",{vote:"hidden marker"});
    const r=cli("recover",ref,"ok",a,b);
    expect(r.status,r.stderr).toBe(0);
    expect(r.stdout+r.stderr+load("ok/index.html")+load("ok/library.json")).not.toContain("hidden marker");
    rmSync(path(a+"/"+file));
    symlinkSync(path("ok/"+file),path(a+"/"+file));
    const bad=cli("recover",ref,"bad",a,b);
    expect(bad.status).toBe(1);
    expect(bad.stdout+bad.stderr).not.toContain("hidden marker");
    expect(existsSync(path("bad"))).toBe(false);
  });
  it("rejects a rollback, a conflicting correction and an extension beyond the reference",async()=>{
    const saved=await prepare();
    save(a+"/"+file,histories().at(-1));
    save(b+"/"+file,histories("Other audit").at(-1));
    const r=cli("recover",ref,"bad",a,b);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("older");
    expect(r.stdout).toContain("conflict");
    expect(existsSync(path("bad"))).toBe(false);
    save("old",referenceFor(new Map(histories().map(h=>[h[0].record.id,h]))));
    const newer=cli("recover","old","future",b);
    expect(newer.status).toBe(1);
    expect(newer.stdout).toContain("newer than reference");
    const altered=JSON.parse(load(ref));
    altered.plan.entries[0].id="../outside";
    save("broken",altered);
    expect(cli("recover","broken","bad",a).status).toBe(1);
    saved.histories[0].pop();
    save("incomplete",saved);
    expect(cli("preserve","incomplete","bad").status).toBe(1);
    expect(existsSync(path("bad"))).toBe(false);
  });
  it.each([true,false])("keeps withheld histories out of every restored file, early hold %s",async early=>{
    const original=await prepare(...(early?[hold]:[]));
    const files=original.histories.at(-1)!;
    if(early){
      expect(existsSync(path(a+"/"+file))||existsSync(path(b+"/"+file))).toBe(false);
      save(a+"/"+file,files);
    }
    expect(cli("recover",ref,"bad",a,"--withhold=unknown").status).toBe(2);
    expect(cli("recover",ref,"read",a,...(early?[]:[hold])).status).toBe(0);
    expect(cli("recover","read/reference.json","repeat",a).status).toBe(0);
    for(const folder of ["read","repeat"]){
      expect(existsSync(path(folder+"/library.json"))||existsSync(path(folder+"/"+file))).toBe(false);
      const output=load(folder+"/index.html")+load(folder+"/reference.json");
      expect(output).toContain("Withheld");
      for(const f of files){
        expect(output).not.toContain(f.record.title);
        expect(output).not.toContain(f.manifest.digest);
      }
    }
  });
  it("renders record text as text and limits downloads to an unfiltered local demo",async()=>{
    const h=histories();
    h[0][0].record.title="<script>alert(1)</script>";
    const data=new Map(h.map(files=>[files[0].record.id,files]));
    const html=renderReader(data,referenceFor(data));
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    vi.stubEnv("DEMO_MODE","true");
    expect((await GET(new Request("http://localhost/challenges/offline?account=test"))).status).toBe(404);
    vi.stubEnv("NODE_ENV","production");
    expect((await GET(new Request("http://localhost/challenges/offline"))).status).toBe(404);
  });
});
