import { describe, expect, it } from "vitest";
import { summarizeFindings } from "../lib/finding-summary";
import type { IdeaInput } from "../lib/idea-map";

const review = {
  phase:"Define the problem", cycleKey:"one", status:"APPROVED", evidenceIds:["a"],
  challenges:[{status:"PRESERVED",body:"Weekend access is unclear."}]
};
const item: IdeaInput = {
  id:"a", phase:review.phase, cycleKey:"one", kind:"PRIMARY", replyToId:null,
  body:"Bus frequency fell.", claimType:"OBSERVATION", shared:true,
  sourceUrl:"https://example.org/schedule", sourceRole:"CONTEXT", revisions:[]
};

describe("workshop findings",()=>{
  it("separates active objections from preserved dissent and answered objections",()=>{
    const pending={...review,phase:"Establish evidence",status:"PENDING",challenges:[
      {status:"OPEN",body:"When?"},{status:"ANSWERED",body:"Where?"}
    ]};
    const result=summarizeFindings([review,pending],[item]);
    expect(result.approved).toEqual([review]);
    expect(result.pending).toEqual(pending);
    expect(result.open.map(c=>c.body)).toEqual(["When?"]);
    expect(result.preserved).toEqual(review.challenges);
    expect(result.rows.map(r=>r.review)).toEqual([pending,review]);
  });
  it("drops superseded findings, objections and evidence prompts when reopening",()=>{
    const old={...review,status:"SUPERSEDED"};
    expect(summarizeFindings([old],[])).toEqual({rows:[],approved:[],pending:undefined,open:[],preserved:[]});
    const replacement={...review,cycleKey:"two",challenges:[]};
    const result=summarizeFindings([old,replacement],[item]);
    expect(result.preserved).toEqual([]);
    expect(result.rows[0].checks).toEqual([expect.stringContaining("unavailable")]);
  });
  it("does not infer anything from private, restricted or out-of-scope challenges",()=>{
    const hidden=[{restricted:true},{canView:false},{shared:false},{phase:"Other"},{cycleKey:"two"}]
      .map((flags,i)=>({...item,id:String(i),claimType:"COUNTERARGUMENT",...flags}));
    expect(summarizeFindings([review],[item,...hidden]).rows[0].checks).toEqual([]);
    expect(summarizeFindings([{...review,cycleKey:null}],[item]).rows[0].checks[0]).toContain("unavailable");
  });
  it("distinguishes absent links from unavailable references",()=>{
    expect(summarizeFindings([{...review,evidenceIds:[]}],[item]).rows[0].checks[0]).toContain("No contributions");
    const restricted={...item,restricted:true,revisions:[{kind:"CORRECTION"}]};
    expect(summarizeFindings([review],[restricted]).rows[0].checks).toEqual([expect.stringContaining("unavailable")]);
  });
  it("flags corrections, repeated URLs and challenges outside the references",()=>{
    const items=[item,{...item,id:"b",revisions:[{kind:"CORRECTION"}]},{...item,id:"c",sourceRole:"DISPUTES"}];
    const {checks}=summarizeFindings([{...review,evidenceIds:["a","b"]}],items).rows[0];
    expect(checks).toEqual([expect.stringContaining("correction"),expect.stringContaining("challenges"),expect.stringContaining("same URL")]);
  });
});
