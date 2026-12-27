import {findingEvidence} from "../lib/finding-evidence";
import {correction} from "../lib/issues/public-edition";
import {noteEditions} from "../lib/issues/edition";
import {inspectResearch} from "../lib/issues/workshop-origins";
import {describe,it,expect} from "vitest";
import {examineClaim} from "../lib/claim-examination";
import {traceWorkshop,type Reading} from "../lib/issues/workshop-origins";
import {researchNote} from "../lib/issues/research";
import {catalogue} from "../lib/issues/catalogue";
import pins from "../lib/issues/releases.json";
import type {IdeaInput} from "../lib/idea-map";

function entry(id:string,patch:Partial<IdeaInput>={}):IdeaInput{
  return {id,phase:"Evaluate",cycleKey:"a",kind:"PRIMARY",replyToId:null,body:"The same claim",
    sourceUrl:"https://example.org/"+id,sourceRole:"SUPPORTS",claimType:"EVIDENCE",shared:true,revisions:[],...patch};
}
function note(version:number,sources:string){
  const digest=pins["HL-WATER-0001"][version-1];
  const m={...catalogue[0].editions[version-1],id:"HL-WATER-0001",digest};
  return researchNote(m,"v1."+digest+".manual."+sources+".none")!.text;
}
const report=entry("report",{sourceUrl:null,body:"My question\n\n"+note(5,"m5")});
const later=entry("later",{sourceUrl:null,body:note(6,"m5")});

describe("visible workshop origins",()=>{
  it("identifies the same excerpt across two different editions without inferring independence",()=>{
    const refs=examineClaim([report,later],"report")!.citations;
    const result=traceWorkshop(refs,{});
    expect(result.origins).toEqual(["HL-WATER-0001/S5"]);
    expect(result.shared[0].paths.map(r=>r.selected)).toEqual([1,0]);
    expect(result.independence).toBe("unknown");
    expect(refs[0].record?.title).toBe("First route count");
    expect(refs[1].record?.limit).toContain("gate hours");
  });
  it("leaves edited text, invented selections and stale digests unresolved",()=>{
    for(const body of [later.body.replace("81 homes","80 homes"),later.body.replace("[S5]","[S9]"),
      later.body.replace(/SHA-256 · .+$/,"SHA-256 · "+"0".repeat(64))]){
      const refs=examineClaim([{...later,body}],"later")!.citations;
      expect(traceWorkshop(refs,{})).toMatchObject({origins:[],unresolved:["p0"]});
    }
  });
  it("keeps all contrary uses and twenty retellings visible without manufacturing a dataset",()=>{
    const entries=Array.from({length:20},(_,i)=>entry(String(i),{sourceRole:i?"SUPPORTS":"DISPUTES"}));
    const refs=examineClaim([...entries,report],"0")!.citations;
    expect(traceWorkshop(refs,{}).origins).toEqual([]);
    const reading:Reading={};
    for(let i=0;i<20;i++)reading["p"+i]={target:i===0?"p20":"p0",reason:"Explicit route map citation"};
    const result=traceWorkshop(refs,reading);
    expect(result.origins).toEqual(["HL-WATER-0001/S5"]);
    expect(result.shared[0].paths).toHaveLength(21);
    expect(refs[0].challenges).toBe(1);
    reading.p0.dispute="Different survey dates";
    expect(traceWorkshop(refs,reading)).toMatchObject({origins:[],disputes:["link:p0"]});
    delete reading.p0.dispute;
    expect(traceWorkshop(refs,reading).origins).toEqual(result.origins);
  });
  it("drops unavailable paths, counts and every trace of a hidden citation",()=>{
    for(const hidden of [{restricted:true},{shared:false},{canView:false},{phase:"Other"},{cycleKey:"b"}]){
      const items=[report,{...later,...hidden},entry("PRIVATE",{...hidden,body:"PRIVATE"})];
      const refs=examineClaim(items,"report")!.citations;
      expect(refs).toHaveLength(1);
      expect(JSON.stringify(refs)).not.toMatch(/PRIVATE|Edition 6/);
      expect(traceWorkshop(refs,{}).shared[0].paths).toHaveLength(1);
      expect(examineClaim(items,"report")!.citations).toEqual(examineClaim([report],"report")!.citations);
    }
  });
  it("separates tentative observations, rejects missing targets and terminates cycles",()=>{
    const refs=examineClaim([entry("a"),entry("b")],"a")!.citations;
    const reading:Reading={p0:{target:"p1",reason:"Cites B"},p1:{target:"p0",reason:"Cites A"}};
    expect(traceWorkshop(refs,reading).unresolved).toEqual(["p0","p1"]);
    for(const target of ["p1","p99","HL-WATER-0001/S5"]){
      reading.p1.target=target;
      expect(traceWorkshop(refs,reading).origins).toEqual([]);
    }
    reading.p1.target="original";
    expect(traceWorkshop(refs,reading).origins).toEqual(["observation:p1"]);
    reading.p1.reason="  ";
    expect(traceWorkshop(refs,reading).origins).toEqual([]);
  });
  it("keeps disputes on one selected source and ignores an unrelated reply",()=>{
    const item={...later,body:note(6,"m5,m6")};
    const refs=examineClaim([item,entry("reply",{kind:"RESPONSE",replyToId:"later"})],"later")!.citations;
    const result=traceWorkshop(refs,{p0:{target:"",reason:"",dispute:"Scope differs"}});
    expect(result.origins).toEqual(["HL-WATER-0001/S6"]);
    expect(result.unresolved).toEqual(["p0"]);
    expect(result.links.find(l=>l.from==="p0")?.reason).toBe("Scope differs");
  });
});

describe("Published corrections in workshop notes",()=>{
  const issue=catalogue[0];
  const next=correction(issue.editions[5],{
    title:"Route review",reason:"Weekend check",impact:"One fewer route.",observed:"71",
    experiment:"Walk again.",next:"Which routes changed?",sourceTitle:"Weekend walk",
    sourceDate:"2026-10-10",method:"Walk the detour.",finding:"71 homes qualify.",limit:"One Sunday."
  },"2026-11-11");
  const extra=noteEditions({...issue,editions:[...issue.editions,next]},pins[issue.id as keyof typeof pins]);
  const edition=extra[0];
  const body=researchNote(edition,"v1."+edition.digest+".manual.m5,m7.none")!.text;
  it("checks the same exact text in the editor and the visible claim",()=>{
    expect(extra).toHaveLength(1);
    expect(inspectResearch(body,extra)[0]).toMatchObject({matched:true,unavailable:false});
    const view=examineClaim([entry("a",{sourceUrl:null,body})],"a",true,extra)!;
    expect(view.citations.map(c=>c.record?.title)).toEqual(["First route count","Weekend walk"]);
    const omitted=body.replace("Unresolved disagreement · "+next.dissent+"\n\n","");
    expect(inspectResearch(omitted,extra)[0].repair).toBe(body);
    expect(inspectResearch(note(6,"m5"),extra)[0].matched).toBe(true);
  });
  it("distinguishes unavailable material from altered citations without trusting pasted data",()=>{
    expect(inspectResearch(body)[0]).toMatchObject({unavailable:true,matched:false,repair:null});
    const refs=examineClaim([entry("a",{sourceUrl:null,body})],"a",true)!.citations;
    expect(refs[0].title).toBe("Research edition unavailable");
    expect(refs[0].record).toBeUndefined();
    for(const bad of [body.replace("71 homes","72 homes"),body.replace("[S7]","[S8]"),
      body.replace(edition.digest,"0".repeat(64))]){
      expect(inspectResearch(bad,extra)[0]).toMatchObject({matched:false,unavailable:false,repair:null});
    }
  });
});

it("counts an inherited research record once per linked turn across editions",()=>{
 const both=entry("both",{body:note(5,"m5")+"\n\n"+note(6,"m5"),sourceUrl:null});
 const r=findingEvidence([report,later,both],["report","later","both"]);
 expect(r.records).toMatchObject([{uses:3}]);
 expect(r.urls).toEqual([]);
 expect(r.unresolved).toBe(false);
});
