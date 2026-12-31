import {expect,it} from "vitest";
import {roundRepetition} from "../lib/round-repetition";
import {waterTrial,rounds} from "../lib/water-trial";

it("retains the dissenting use and lone question among repetitions in all five fictional rounds",()=>{
 const {items}=waterTrial();
 for(const phase of rounds){
  const r=roundRepetition(items,phase,"first");
  expect(r.total).toBe(100);
  expect(r.repeats.map(g=>g.originals.length)).toEqual([26,13]);
  expect(r.reused.map(([,uses])=>uses.length)).toEqual([38,7,6]);
  expect(r.reused[0][1]).toHaveLength(38);
  const dispute=r.repeats[0].originals.filter(c=>c.sourceRole==="DISPUTES");
  expect(dispute).toHaveLength(1);
  expect(r.challenges).toContain(dispute[0]);
  expect(r.questions).toHaveLength(1);
 }
});
it("excludes unavailable material before counting or copying any excerpt",()=>{
 const c=waterTrial().items[0];
 const hidden=[{shared:false},{restricted:true},{canView:false},{cycleKey:"later"},{phase:"later"}]
  .map((change,i)=>({...c,...change,id:String(i),body:"secret?",sourceRole:"DISPUTES"}));
 const r=roundRepetition([c,...hidden],c.phase,c.cycleKey);
 expect(r).toEqual({total:1,cards:1,urls:1,repeats:[],reused:[],questions:[],challenges:[]});
});
it("keeps corrections, quantities and URL parameters distinct through a large repeated group",()=>{
 const c=waterTrial().items[0];
 const copies=Array.from({length:1000},(_,i)=>({...c,id:String(i)}));
 const r=roundRepetition([...copies,{...c,id:"change",revisions:[{kind:"CORRECTION"}]},
  {...c,id:"diff",body:c.body+" 10%",sourceUrl:c.sourceUrl+"?year=2"}],c.phase,c.cycleKey);
 expect(r.cards).toBe(3);
 expect(r.urls).toBe(2);
 expect(r.repeats[0].originals).toEqual(copies);
 expect(r.reused[0][1]).toHaveLength(1001);
});
