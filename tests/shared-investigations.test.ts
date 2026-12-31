import {it,expect} from "vitest";
import {compareCounts,connections,inquiries,inquiry,inquiryTemplate} from "../lib/investigations/topics";
import {revealedGoals} from "../lib/investigations/common";

it("links twelve distinct questions with reversible, challengeable hypotheses",()=>{
  expect(new Set(inquiries.map(i=>i.id)).size).toBe(12);
  for(const item of inquiries){
    expect(item.related).not.toBe(item.id);
    expect(connections(inquiry(item.related)!)).toContain(item);
    expect(item.challenge.length).toBeGreaterThan(12);
    expect(compareCounts(...item.counts)).not.toBeNull();
    expect(inquiryTemplate(item.id)?.question).toBe(item.question);
  }
});
it("does not import external, archive, repeated or unknown selections",()=>{
  for(const id of ["","HL-WATER-0001","metro-vancouver-rent","__proto__",["food"],"food?title=custom"])
    expect(inquiryTemplate(id)).toBeUndefined();
});
it("compares like counts in a fixed population",()=>{
  expect(compareCounts(6,4,10)).toEqual({change:-2,percentagePoints:-20});
  expect(compareCounts(0,10,10)?.percentagePoints).toBe(100);
  expect(compareCounts(3,3,5)?.change).toBe(0);
  for(const v of [NaN,-1,1.1,11])expect(compareCounts(1,v,10)).toBeNull();
  expect(compareCounts(0,0,0)).toBeNull();
});
it("only shows shared and unretracted opening ideas in the current cycle",()=>{
  const a={id:"1",body:"A",kind:"PRIMARY",phase:"Define the problem",cycleKey:"c",shared:true,
    canView:true,claimType:"UNCLASSIFIED",sourceUrl:null,sourceRole:null,replyToId:null,revisions:[]};
  const hidden=[{shared:false},{canView:false},{canView:undefined},{kind:"RESPONSE"},{restricted:true},
    {cycleKey:"old"},{phase:"Evaluate"},{revisions:[{kind:"CORRECTION"}]}];
  expect(revealedGoals([a,...hidden.map(p=>({...a,...p}))],"c")).toEqual([a]);
});
