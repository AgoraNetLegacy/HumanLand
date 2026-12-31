import {describe,expect,it} from "vitest";
import {examineClaim,readingQuestions} from "../lib/claim-examination";
import type {IdeaInput} from "../lib/idea-map";
import {waterTrial} from "../lib/water-trial";

const url="https://example.org/visit";
function make(id:string,patch:Partial<IdeaInput>={}):IdeaInput{
  return {id,body:"Ten dates were agreed.",kind:"PRIMARY",phase:"Evaluate",cycleKey:"first",
    sourceUrl:url,sourceRole:"SUPPORTS",claimType:"EVIDENCE",shared:true,replyToId:null,revisions:[],...patch};
}
function reply(id:string,target:string,patch:Partial<IdeaInput>={}){
  return make(id,{replyToId:target,kind:"RESPONSE",body:"How many were provisional?",...patch});
}

describe("Examine this claim",()=>{
  it("finds the dissenting citation in each crowded round without counting copies as evidence",()=>{
    const {items,sentinels}=waterTrial();
    for(const {id} of sentinels.filter(s=>s.role==="campaign")){
      const r=examineClaim(items,id,true)!;
      expect(r.originals).toHaveLength(26);
      expect(r.sources).toHaveLength(1);
      expect(r.sources[0]).toMatchObject({roles:["SUPPORTS","DISPUTES"],conflict:true});
      expect(r.originals[r.sources[0].challenge!].name).toBe("Reader 015");
      expect(readingQuestions(r).at(-1)?.text).toMatch(/same source/);
    }
  });
  it("keeps disputed links visible and distinct without guessing whether reports are independent",()=>{
    const cases=Array.from({length:1000},(_,i)=>make("copy-"+i));
    const contrary=make("last",{sourceRole:"DISPUTES",sourceUrl:url+"?edition=2"});
    const r=examineClaim([...cases,contrary],"last")!;
    expect(r.selectedIndex).toBe(1000);
    expect(r.sources.map(s=>s.url)).toEqual([url+"?edition=2",url]);
    expect(r.sources[0].challenge).toBe(1000);
    expect(r.conflict).toBe(false);
    expect(r.repeated).toBe(true);
  });
  it("resolves only explicit replies, including a reply to another copy in the group",()=>{
    const items=[make("a"),make("b"),reply("c","b",{claimType:"COUNTERARGUMENT"}),
      reply("d","b",{sourceRole:"DISPUTES"}),make("e",{body:"Ten dates were NOT agreed.",claimType:"COUNTERARGUMENT"})];
    const r=examineClaim(items,"a")!;
    expect(r.replies.map(x=>x.counter)).toEqual([true,false]);
    expect(r.conflict).toBe(false);
    expect(examineClaim(items,"c")!.parent?.text).toBe("Ten dates were agreed.");
    expect(examineClaim(items,"c")!.replies).toEqual([]);
  });
  it("retains earlier wording and corrections on the right claim and leaves missing origins unknown",()=>{
    const original=make("a",{sourceUrl:null,revisions:[{kind:"EDIT",body:"Earlier"},{kind:"CORRECTION",body:"Eight dates."}]});
    const result=examineClaim([original,make("b")],"a")!;
    expect(result.originals).toHaveLength(1);
    expect(result.originals[0].history.map(c=>c.text)).toEqual(["Earlier","Eight dates."]);
    expect(result.sources).toEqual([]);
    expect(readingQuestions(result).at(-1)?.text).toMatch(/firsthand/);
  });
  it("does not reconstruct an inaccessible original or carry it across a reopened round",()=>{
    for(const patch of [{shared:false},{restricted:true,canView:true},{canView:false},{cycleKey:"later"},{phase:"Define the problem"}]){
      const hidden=make("secret",{body:"sensitive",sourceUrl:"https://secret.example",...patch});
      const answer=reply("r","secret");
      expect(examineClaim([answer,hidden],"r")?.parent).toBeNull();
      const items=[make("a"),make("secret",{sourceUrl:"https://secret.example",...patch}),reply("r","a",{body:"sensitive",...patch})];
      const r=examineClaim(items,"a")!;
      expect(r.originals).toHaveLength(1);
      expect(JSON.stringify(r)).not.toMatch(/secret|sensitive/);
      if(!("cycleKey" in patch||"phase" in patch))expect(examineClaim(items,"secret")).toBeUndefined();
    }
    expect(examineClaim([],"missing")).toBeUndefined();
  });
  it("never spreads account fields or unrelated revisions into the reading view",()=>{
    const c={...make("private-id"),alias:"private-alias",authorId:"private-author",draft:"private-draft",
      poll:"private-poll",moderation:["private-case"],revisions:[{kind:"unknown",body:"private-edit"}]};
    expect(JSON.stringify(examineClaim([c],c.id))).not.toContain("private-");
  });
});
