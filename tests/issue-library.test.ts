import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {afterEach,describe,it,expect,vi} from "vitest";
import {canonicalJson} from "../lib/public-record-schema.mjs";
import {library,findIssue,issueTemplate,issueDocument} from "../lib/issues/library";
import {checkRelease,preview} from "../lib/issues/edition";
import {editionAt,compareEditions,pathForIssue} from "../lib/issues/reading";
import {indexIssue,searchIssues} from "../lib/issues/search";
import releases from "../lib/issues/releases.json";
import {GET} from "../app/challenges/[id]/download/route";

const water=findIssue("HL-WATER-0001")!;
const housing=findIssue("HL-HOUSING-0001")!;
afterEach(()=>vi.unstubAllEnvs());

describe("World challenges",()=>{
  it("links dated records and covers every fictional edition with a local checksum",()=>{
    expect(library.length).toBeGreaterThanOrEqual(3);
    expect(library.flatMap(i=>i.editions).length).toBeGreaterThanOrEqual(12);
    for(const issue of library){
      expect(issue.id).toMatch(/^HL-[A-Z]+-[0-9]{4}$/);
      let previous:string|null=null;
      let date="";
      for(const {record,manifest} of preview(issue)){
        expect(record.fictional).toBe(true);
        expect(record.previous).toBe(previous);
        expect(record.date>date).toBe(true);
        expect(record.sources).toHaveLength(record.version);
        expect(record.sources.every(s=>s.date<=record.date&&s.title&&s.method&&s.limit&&s.finding)).toBe(true);
        expect(record.reason&&record.dissent&&record.next).toBeTruthy();
        date=record.date;
        previous=createHash("sha256").update(canonicalJson(record)).digest("hex");
        expect(manifest.digest).toBe(previous);
        expect(releases[issue.id as keyof typeof releases][record.version-1]).toBe(previous);
      }
    }
  });
  it("preserves the failed prediction, dissent and original result when correcting the count",()=>{
    const [plan,first,correction]=water.editions.slice(3,6);
    expect([plan,first,correction].map(e=>e.measure?.target)).toEqual([90,90,90]);
    expect([plan,first,correction].map(e=>e.measure?.observed)).toEqual([null,81,72]);
    expect(correction.dissent).toBe(first.dissent);
    expect(issueDocument(water.id,"5")?.record.sources.some(s=>s.title==="Walking audit")).toBe(false);
    const differences=compareEditions(first,correction);
    expect(differences).toContainEqual({label:"Measurement",before:expect.stringContaining("81 of 100"),after:expect.stringContaining("72 of 100")});
    expect(differences.some(d=>d.label==="Unresolved disagreements")).toBe(false);
  });
  it("finds source limitations and old titles without breaking links on rename",()=>{
    const index=library.map(indexIssue);
    for(const [query,id] of [["  LOCKED gate ",water.id],["wheelchair access",water.id],["Homes near work",housing.id],["clerk","HL-GOVERNANCE-0001"]]){
      expect(searchIssues(index,query).map(i=>i.id)).toEqual([id]);
    }
    expect(searchIssues(index,"HL-HOUSING-000").map(i=>i.id)).toEqual([housing.id]);
    expect(searchIssues(index,"no-such-place")).toEqual([]);
    expect(editionAt(housing,"1")?.title).toBe("Homes near work");
    expect(editionAt(housing,"2")?.title).toBe("Getting home after the last shift");
    expect(pathForIssue(housing.id,1)).toBe("/challenges/HL-HOUSING-0001?edition=1");
    expect(editionAt(housing,undefined)).toEqual(housing.editions.at(-1));
  });
  it("only prepares prompts for explicit known editions",()=>{
    for(const v of [0,1,undefined,"","1e0","01","-1","1.0","99","1 ",["1"],null]){
      expect(issueTemplate(water.id,v)).toBeUndefined();
      expect(issueDocument(water.id,v)).toBeUndefined();
    }
    for(const id of ["draft","../water","__proto__",[water.id]])expect(issueTemplate(id,"1")).toBeUndefined();
    expect(issueTemplate(water.id,"5")).toEqual({title:water.editions[4].title,question:water.editions[4].next,issue:{id:water.id,version:5}});
  });
  it("excludes unknown fields at every level, including drafts and votes",()=>{
    const changed=structuredClone(water);
    Object.assign(changed,{members:["private account"]});
    Object.assign(changed.editions[5],{votes:["yes"],draft:"private text"});
    Object.assign(changed.editions[5].sources[0],{userId:"private id"});
    Object.assign(changed.editions[5].measure!,{voter:"private vote"});
    expect(preview(changed)).toEqual(preview(water));
    expect(indexIssue(changed)).toEqual(indexIssue(water));
  });
  it("detects unreviewed edits, missing records, reordering and duplicated issues",()=>{
    const changed=structuredClone(water);
    changed.editions[4].reason+=" Edited";
    const altered=preview(changed);
    expect(altered[3]).toEqual(preview(water)[3]);
    expect(altered[5].manifest.digest).not.toBe(preview(water)[5].manifest.digest);
    expect(()=>checkRelease(library.map(i=>i===water?changed:i),releases)).toThrow();
    expect(()=>checkRelease(library.slice(1),releases)).toThrow();
    expect(()=>checkRelease([...library,water],releases)).toThrow();
    expect(()=>preview({...water,editions:[...water.editions].reverse()})).toThrow();
  });
  it("serves explicit local editions only and rejects ambiguous requests",async()=>{
    const request=(query:string,id=water.id)=>GET(new Request("http://localhost/download?"+query),{params:Promise.resolve({id})});
    vi.stubEnv("DEMO_MODE","true");
    const response=await request("edition=5");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Disposition")).toContain("HL-WATER-0001-v5.json");
    expect(await response.json()).toEqual(issueDocument(water.id,"5"));
    for(const query of ["","edition=0","edition=1&edition=2","edition=999"])expect((await request(query)).status).toBe(404);
    expect((await request("edition=1","unknown")).status).toBe(404);
    vi.stubEnv("DEMO_MODE","false");
    expect((await request("edition=5")).status).toBe(404);
    vi.stubEnv("DEMO_MODE","true").stubEnv("NODE_ENV","production");
    expect((await request("edition=5")).status).toBe(404);
  });
  it("compares the downloaded JSON against the intended local edition offline",()=>{
    const check=(input:string)=>spawnSync(process.execPath,["--experimental-strip-types","scripts/preview-issues.mjs",water.id,"6","--check"],{input,encoding:"utf8"});
    const file=issueDocument(water.id,"6")!;
    expect(check(JSON.stringify(file)).status).toBe(0);
    expect(check(JSON.stringify(issueDocument(water.id,"5"))).status).toBe(1);
    file.record.dissent="removed";
    const failed=check(JSON.stringify(file));
    expect(failed.status).toBe(1);
    expect(failed.stderr).not.toContain("removed");
  });
});
