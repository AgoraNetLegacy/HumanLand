import {it,expect} from "vitest";
import {waterTrial,rounds} from "../lib/water-trial";
import {citationRound,amplification,waterHypothesis} from "../lib/amplification";
import {traceWorkshop} from "../lib/issues/workshop-origins";

it("keeps 51 citations across 14 cards separate from 39 uses of two repeated cards",()=>{
 for(const phase of rounds){
  const {entries,refs}=citationRound(waterTrial().items,phase,"first");
  expect(traceWorkshop(refs,{}).unresolved).toHaveLength(3);
  const result=traceWorkshop(refs,waterHypothesis(refs)!);
  expect(result.shared).toHaveLength(1);
  expect(result.independence).toBe("unknown");
  const data=amplification(entries,result.shared[0].paths);
  expect(data).toMatchObject({links:3,uses:51,challenges:3});
  expect(data.cards).toHaveLength(14);
  expect(data.repeated.map(g=>g.originals.length)).toEqual([26,13]);
  expect(data.repeated[0].originals.filter(c=>c.sourceRole==="DISPUTES")).toHaveLength(1);
 }
});
it("follows a chain, excludes disputed paths and never resolves a cycle as an origin",()=>{
 const {refs,entries}=citationRound(waterTrial().items,rounds[0],"first");
 const [root,brief,news]=refs;
 const reading=waterHypothesis(refs)!;
 reading[news.id].target=brief.id;
 const read=()=>traceWorkshop(refs,reading);
 expect(amplification(entries,read().shared[0].paths).uses).toBe(51);
 reading[brief.id].dispute="No attribution";
 expect(amplification(entries,read().shared[0].paths).uses).toBe(38);
 expect(read().unresolved).toHaveLength(2);
 delete reading[brief.id].dispute;
 reading[root.id].target=news.id;
 expect(read().shared).toEqual([]);
 expect(read().unresolved).toHaveLength(3);
});
it("removes hidden and out-of-round contributions before deriving any URL or pattern",()=>{
 const c=waterTrial().items[0];
 const hidden=[{shared:false},{restricted:true},{canView:false},{cycleKey:"second"},{phase:"later"}]
   .map((patch,i)=>({...c,...patch,id:String(i),sourceUrl:"https://secret.example",body:"secret"}));
 const {refs,entries}=citationRound([c,...hidden],c.phase,c.cycleKey);
 expect(entries).toEqual([c]);
 expect(JSON.stringify(refs)).not.toContain("secret");
 expect(waterHypothesis(refs)).toBeUndefined();
 expect(amplification(entries,refs).repeated).toHaveLength(0);
});
