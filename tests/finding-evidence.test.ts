import {it,expect} from "vitest";
import {findingEvidence} from "../lib/finding-evidence";
import {waterTrial} from "../lib/water-trial";
const round=waterTrial().items.slice(0,100);
const copies=round.filter(c=>c.body===round[13].body);
const ids=copies.filter(c=>c.sourceRole==="SUPPORTS").map(c=>c.id);
it("keeps an omitted dispute visible even when 20 selected turns repeat its words and URL",()=>{
 const r=findingEvidence(round,ids.slice(0,20));
 expect(r.linked).toHaveLength(20);
 expect(r.groups).toHaveLength(1);
 expect(r.urls).toMatchObject([{uses:20,supports:20,challenges:0}]);
 expect(r.unlinkedChallenges).toContain(round[14]);
 const both=findingEvidence(round,[ids[0],round[14].id]);
 expect(both.disputes).toEqual([round[14]]);
 expect(both.urls).toMatchObject([{supports:1,challenges:1}]);
 expect(both.unlinkedChallenges).not.toContain(round[14]);
});
it("excludes hidden text and stale IDs and never double counts selections",()=>{
 const a=round[13];
 const hidden=[{restricted:true},{shared:false},{canView:false}].map((patch,i)=>({...round[14],id:String(i),body:"secret",...patch}));
 const r=findingEvidence([a,a,...hidden],[a.id,a.id,...hidden.map(c=>c.id),"unknown"]);
 expect(r.missing).toBe(true);
 expect(r.linked).toEqual([a]);
 expect(r.unlinkedChallenges).toEqual([]);
 expect(JSON.stringify(r)).not.toContain("secret");
});
it("keeps corrected statements and distinct query strings separate",()=>{
 const a=round[13],b={...a,id:"second",sourceUrl:a.sourceUrl+"?q=1",revisions:[{kind:"CORRECTION",body:"Rechecked."}]};
 const r=findingEvidence([a,b],[a.id,b.id]);
 expect(r.groups).toHaveLength(2);
 expect(r.urls).toHaveLength(2);
});
