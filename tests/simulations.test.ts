import {describe,it,expect} from "vitest";
import {issueDocument} from "../lib/issues/library";
import {busModel} from "../lib/last-bus";
import {simulations,simulationFor,simulationPath} from "../lib/simulations/catalogue";
import {chosen,compare,proposal,score,sweep} from "../lib/simulations/model";
import {registerModel as model,registerProposal as copy,delays,type Policy} from "../lib/simulations/seven-days";

const wait:Policy={rule:"wait"},meeting:Policy={rule:"meeting"},fallback:Policy={rule:"fallback"};

describe("shared simulation framework",()=>{
  it("offers only the approved exercise for the correct issue and edition",()=>{
    expect(new Set(simulations.map(simulationPath)).size).toBe(simulations.length);
    expect(simulationFor("HL-WATER-0001",6)).toBeUndefined();
    for(const m of [busModel,model]){
      const listing=m.listing;
      expect(simulationFor(listing.issueId,listing.edition-1)).toBeUndefined();
      expect(simulationFor(listing.issueId,listing.edition)).toBe(listing);
      expect(simulationFor(listing.issueId,listing.edition+1)).toBe(listing);
      const record=issueDocument(listing.issueId,String(listing.edition))!.record;
      expect(record.topic).toBe(listing.topic);
      expect(record.measure).toMatchObject({target:m.target,total:m.total});
    }
    expect(simulationPath(busModel.listing)).toBe("/projects/last-bus");
    for(const group of busModel.controls)expect(group.options.filter(o=>chosen(busModel.initial,o))).toHaveLength(1);
  });
  it("compares by stable ID even when a model reorders the output",()=>{
    const reordered={...model,run:(p:Policy,d:0|1|2|3)=>{
      const r=model.run(p,d);
      if(p.rule==="meeting")r.rows.reverse();
      return r;
    }};
    const diff=compare(reordered,meeting,wait,0);
    expect(diff.gains.map(r=>r.id)).toEqual(["crossing","bridge"]);
    expect(diff.gains.map(r=>r.previous)).toEqual(["No date","No date"]);
    expect(diff.gained).toBe(2);
    expect(diff.lost).toBe(0);
  });
  it("rejects missing groups, duplicate IDs, weight changes and invalid settings",()=>{
    type Rows=ReturnType<typeof model.run>["rows"];
    for(const change of [
      (rows:Rows)=>rows.pop(),
      (rows:Rows)=>rows[0].id=rows[1].id,
      (rows:Rows)=>rows[0].id="other",
      (rows:Rows)=>{rows[0].weight--;rows[1].weight++},
      (rows:Rows)=>{rows[0].weight=0;rows[1].weight=6}
    ]){
      const broken={...model,run:(p:Policy,d:0|1|2|3)=>{
        const r=model.run(p,d);
        if(p.rule==="wait")change(r.rows);
        return r;
      }};
      expect(()=>compare(broken,wait,meeting,0)).toThrow();
    }
    expect(()=>score({...model,target:11},wait,0)).toThrow();
    expect(()=>score(model,wait,7 as 0)).toThrow();
  });
});

describe("Seven Days",()=>{
  it("mirrors the public result, distinguishes a check-in from agreement and counts day seven",()=>{
    const source=issueDocument(model.listing.issueId,"3")!;
    expect(source.record.measure?.observed).toBe(score(model,wait,0).count);
    expect(score(model,wait,0)).toMatchObject({count:8,agreed:8,checks:0,met:false});
    expect(score(model,meeting,0)).toMatchObject({count:10,agreed:10,checks:0,met:true});
    expect(score(model,fallback,0)).toMatchObject({count:10,agreed:8,checks:2,met:true});
    const diff=compare(model,fallback,meeting,0);
    expect(diff.current.warning).toContain("still need to agree");
    expect(diff.gained+diff.lost).toBe(0);
    expect(diff.rows.find(r=>r.id==="crossing")).toMatchObject({previous:"Agreed · day 7",result:"Clerk · day 5"});
  });
  it("never substitutes a clerk’s date for missing details",()=>{
    const worst=score(model,fallback,3);
    expect(worst.rows.find(r=>r.id==="crossing")).toMatchObject({ready:8,result:"Details late",reached:false,provisional:false});
    expect(worst.rows.find(r=>r.id==="bridge")).toMatchObject({ready:7,result:"Clerk · day 7",reached:true});
    expect(worst.count).toBe(7);
  });
  it("keeps both plans on the same delay through all 36 comparisons",()=>{
    const plans=[wait,meeting,fallback];
    expect(plans.map(p=>sweep(model,p).map(r=>r.count))).toEqual([[8,8,6,6],[10,9,6,6],[10,10,8,7]]);
    for(const p of plans)for(const ref of plans)for(const d of delays){
      const {current,other,gained,lost}=compare(model,p,ref,d);
      expect(other.count).toBe(score(model,ref,d).count);
      expect(current.count).toBe(other.count+gained-lost);
      expect(current.agreed+current.checks).toBe(current.count);
    }
  });
  it("labels provisional dates and omits arbitrary caller data from exports",()=>{
    const plan={...fallback,secret:"private marker"};
    const note=proposal(model,copy,plan,meeting,0);
    for(const term of ["Fictional","HL-GOVERNANCE-0001","10 of 10 updates filed","8 agreed · 2 provisional","10 agreed · 0 provisional","Agreed · day 7 → Clerk · day 5","3 days late"])
      expect(note).toContain(term);
    expect(note).not.toContain(plan.secret);
  });
});
