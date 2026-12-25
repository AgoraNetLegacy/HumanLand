import {describe,it,expect} from "vitest";
import {comparePlans,departures,handovers,housingId,routes,simulate,target,total,trial,trialNote,type Plan,type Route} from "../lib/last-bus";
import {issueDocument} from "../lib/issues/library";

const plans=(Object.keys(routes) as Route[]).flatMap(route=>departures.map(departure=>({route,departure})));
const express:Plan={route:"express",departure:5};
const bridge:Plan={route:"bridge",departure:15};

describe("The Last Bus",()=>{
  it("recreates the fictional Housing totals without adding to the archive",()=>{
    const record=issueDocument(housingId,"3")!.record;
    expect(record.measure).toMatchObject({total,target,observed:simulate(trial,0).count});
    expect(record.experiment).toContain("up from 12");
    expect(simulate(trial,0).rows.filter(r=>r.walk).map(r=>r.homes)).toEqual([12]);
    expect(JSON.stringify(record)).not.toContain("Mill Row");
  });
  it("counts boarding and arrival at the exact cutoffs, with a fixed midnight deadline",()=>{
    const result=simulate(bridge,10);
    expect(result.ready).toBe(15);
    expect(result.count).toBe(34);
    expect(result.rows.find(r=>r.name==="Northbank")).toMatchObject({arrival:30,reached:true});
    expect(simulate(bridge,15).count).toBe(12);
    const shifted=simulate({...trial,departure:20},15);
    expect(shifted.rows.find(r=>r.name==="Mill Row")).toMatchObject({arrival:30,reached:true});
    expect(shifted.rows.find(r=>r.name==="Orchard")).toMatchObject({arrival:35,reached:false});
    expect(shifted.count).toBe(18);
  });
  it("shows a loss even when the total exceeds the target",()=>{
    const r=comparePlans(express,trial,0);
    expect(r.current.met).toBe(true);
    expect([r.current.count,r.gained,r.lost]).toEqual([34,16,6]);
    expect(r.losses.map(a=>a.name)).toEqual(["Mill Row"]);
    expect(r.losses[0].result).toBe("Stop skipped");
    const swap=comparePlans(bridge,express,0);
    expect([swap.current.count,swap.other.count,swap.gained,swap.lost]).toEqual([34,34,6,6]);
    expect(swap.losses.map(a=>a.name)).toEqual(["Heights"]);
  });
  it("compares all 48 scenarios against every baseline at the same handover time",()=>{
    expect(plans.length*handovers.length).toBe(48);
    for(const p of plans)for(const d of handovers){
      const result=simulate(p,d);
      expect(result.rows.reduce((n,r)=>n+r.homes,0)).toBe(40);
      expect(new Set(result.rows.map(r=>r.name)).size).toBe(5);
      expect(result.met).toBe(result.count>=30);
      if(result.ready>p.departure)expect(result.count).toBe(12);
      for(const ref of plans){
        const comparison=comparePlans(p,ref,d);
        expect(comparison.other.count).toBe(simulate(ref,d).count);
        expect(comparison.other.count+comparison.gained-comparison.lost).toBe(result.count);
        if(ref===p)expect(comparison.lost+comparison.gained).toBe(0);
      }
    }
  });
  it("exports the selected assumptions, both schedules and all sensitivity checks only",()=>{
    const note=trialNote({...bridge,private:"private marker"} as Plan,trial,10);
    for(const text of ["Fictional","Open the footbridge · 00:15","All stops · 00:05","34 of 40","22 gained","15 min · 12","daytime","weekend","bridge hours"])
      expect(note).toContain(text);
    expect(note).not.toContain("private marker");
  });
});
