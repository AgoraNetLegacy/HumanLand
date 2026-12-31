import {describe,expect,it} from "vitest";
import {busModel,departures,handovers,type Route} from "../lib/last-bus";
import {registerModel,delays,type Policy} from "../lib/simulations/seven-days";
import {discussionUrl,trial} from "../lib/simulations/trial";
import {appendTrial,readTrial,replays} from "../lib/simulations/replay";

const plans=(["bridge","local","express"] as Route[]).flatMap(route=>departures.map(departure=>({route,departure})));
const rules:Policy[]=[{rule:"wait"},{rule:"meeting"},{rule:"fallback"}];
const sample=trial(registerModel,{plan:rules[2],reference:rules[1],condition:0});

describe("trial handoff to a private turn",()=>{
  it("uniquely replays all 612 pairs of plans and delays from public choices alone",()=>{
    const codes=new Set<string>();
    function verify(item:typeof sample){
      expect(item.note.length).toBeLessThan(1000);
      expect(readTrial(item.code)?.note).toEqual(item.note);
      expect(replays("My thoughts\n\n"+item.note+"\nNext step.").map(r=>r.code)).toEqual([item.code]);
      codes.add(item.code);
    }
    for(const plan of plans)for(const reference of plans)for(const condition of handovers)
      verify(trial(busModel,{plan,reference,condition}));
    for(const plan of rules)for(const reference of rules)for(const condition of delays)
      verify(trial(registerModel,{plan,reference,condition}));
    expect(codes.size).toBe(612);
  });
  it("keeps the tie, provisional caveat, and lost groups in the draft",()=>{
    expect(sample.note).toContain("8 agreed · 2 provisional");
    expect(sample.note).toContain("10 agreed · 0 provisional");
    expect(sample.note).toContain("0 gained, 0 lost.");
    const item=trial(busModel,{plan:{route:"bridge",departure:15},reference:{route:"express",departure:5},condition:0});
    expect(item.note).toContain("6 gained (Mill Row), 6 lost (Heights)");
    expect(replays(sample.note+"\n\n"+item.note)).toHaveLength(2);
  });
  it("does not give replay controls to altered blocks, unknown models or malformed codes",()=>{
    for(const code of [null,[],{},sample.code+"\n",sample.code+".1","v2.seven-days.wait.wait.0",
      "v1.seven-days.wait.constructor.0","v1.seven-days.wait.wait.00","v1.last-bus.express-6.bridge-10.0",
      "v1.last-bus.wait.wait.0","v1.seven-days.wait.meeting.4","a".repeat(1000)])expect(readTrial(code)).toBeUndefined();
    expect(replays(sample.note.replace("8 agreed","10 agreed"))).toEqual([]);
    expect(replays(sample.note.replace("fallback.","wait."))).toEqual([]);
    expect(replays("[trial "+sample.code+"]")).toEqual([]);
    expect(replays(sample.note+"\n"+sample.note)).toHaveLength(1);
  });
  it("limits the link and note to fixed values, never copies caller metadata",()=>{
    const extra={rule:"fallback" as const,author:"PRIVATE",draft:"PRIVATE",vote:"PRIVATE"};
    const item=trial(registerModel,{plan:extra,reference:rules[1],condition:0});
    expect(item).toEqual(sample);
    expect(discussionUrl(registerModel.listing,item.code)).toBe(
      "/account-workshops?issue=HL-GOVERNANCE-0001&edition=3#trial=v1.seven-days.fallback.meeting.0");
  });
  it("appends explicitly without truncation, duplication or rewriting the author",()=>{
    const existing="  My point\n"+"x".repeat(4000-sample.note.length-2-"  My point\n".length);
    expect(appendTrial("",sample)).toEqual({body:sample.note});
    expect(appendTrial(existing,sample)).toEqual({body:existing+"\n\n"+sample.note});
    expect(appendTrial(existing+"y",sample).error).toMatch(/4,000/);
    expect(appendTrial(sample.note,sample).error).toMatch(/already/);
  });
});
