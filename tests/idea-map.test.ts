import { discussionOverview } from "../lib/discussion-overview";
import { describe, expect, it } from "vitest";
import { groupIdeas, ideaThreads, reviewSignals, type IdeaInput } from "../lib/idea-map";

const make=(id:string,changes:Partial<IdeaInput>={}):IdeaInput=>({
  id,phase:"Trace causes",cycleKey:"cycle-a",kind:"PRIMARY",replyToId:null,
  body:"Pressure fell by 1 mPa.",claimType:"HYPOTHESIS",shared:true,
  sourceUrl:null,sourceRole:null,revisions:[],...changes
});
const source="https://example.org/report";
const objection={sourceUrl:source,sourceRole:"DISPUTES"};

describe("private workshop idea map",()=>{
  it("keeps first appearance order when a claim is repeated by 1,000 accounts",()=>{
    const copies=Array.from({length:1000},(_,i)=>({...make("copy-"+i,{sourceUrl:source}),authorId:String(i)}));
    const items=[make("alternative",{body:"Different cause"}),...copies,make("last",{body:"Another possibility"})];
    const threads=ideaThreads(items);
    expect(threads.map(t=>t.idea.first.id)).toEqual(["alternative","copy-0","last"]);
    expect(threads[1].idea.sources.size).toBe(1);
    expect(threads[1].idea.originals).toEqual(copies);
    expect(threads.flatMap(t=>t.idea.originals)).toEqual(items);
  });
  it("preserves distinct source roles and source URLs for the same words",()=>{
    const group=groupIdeas([make("a",objection),make("b",{sourceUrl:source,sourceRole:"SUPPORTS"}),
      make("c",{sourceUrl:source+"?year=2"}),make("d",objection)]);
    expect(group).toHaveLength(1);
    expect(group[0].sources.get(source)).toEqual(new Set(["DISPUTES","SUPPORTS"]));
    expect(group[0].sources.has(source+"?year=2")).toBe(true);
  });
  it("does not equate different units, wording, labels, corrections or reopened phases",()=>{
    const items=[make("a"),make("b",{body:"Pressure fell by 1 MPa."}),make("c",{body:"Pressure did not fall."}),
      make("d",{claimType:"COUNTERARGUMENT"}),make("e",{cycleKey:"cycle-b"}),make("f",{phase:"Evaluate"}),
      make("g",{revisions:[{kind:"CORRECTION"}]})];
    expect(groupIdeas(items)).toHaveLength(items.length);
  });
  it("threads responses to every original without moving a reply between contexts",()=>{
    const response=(id:string,replyToId:string)=>make(id,{kind:"RESPONSE",replyToId,body:"Verify the units."});
    const threads=ideaThreads([response("ra","a"),make("a"),make("b"),response("rb","b"),response("rb2","b"),
      response("orphan","missing"),{...response("other","a"),cycleKey:"cycle-b"}]);
    expect(threads.map(t=>t.idea.first.id)).toEqual(["a","orphan","other"]);
    expect(threads[0].responses.map(r=>r.originals.map(c=>c.id))).toEqual([["ra"],["rb","rb2"]]);
  });
  it("keeps private and restricted material out of groups, sources and review prompts",()=>{
    const hidden=[make("a",{...objection,shared:false}),make("b",{...objection,restricted:true,canView:true}),
      make("c",{...objection,canView:false})];
    expect(ideaThreads(hidden)).toEqual([]);
    expect(reviewSignals(hidden,["a","b"])).toEqual({repeatedSource:false,unlinkedChallenges:[]});
    expect(reviewSignals(hidden,[]).unlinkedChallenges).toEqual([]);
  });
  it("surfaces unlinked dissent even when identical words with supporting sources were linked",()=>{
    const items=[make("a",{sourceUrl:source,sourceRole:"SUPPORTS"}),make("b",objection),make("c",objection),
      make("d",{claimType:"COUNTERARGUMENT"}),make("e",{...objection,sourceUrl:source+"/second"})];
    expect(reviewSignals(items,["a"]).unlinkedChallenges.map(c=>c.id)).toEqual(["b","d","e"]);
    const result=reviewSignals(items,["a","c","d","e"]);
    expect(result.repeatedSource).toBe(true);
    expect(result.unlinkedChallenges).toEqual([]);
  });
});

describe("discussion overview",()=>{
  const read=(items:IdeaInput[])=>discussionOverview(items,"Trace causes","cycle-a");
  it("excludes private, restricted, unavailable and out-of-round turns from every count",()=>{
    const hidden=[{shared:false},{restricted:true},{canView:false},{phase:"Evaluate"},{cycleKey:"old"}]
      .map((flags,i)=>make(String(i),{...flags,...objection,kind:"RESPONSE",replyToId:"root"}));
    expect(read(hidden).total).toBe(0);
    const root=make("root");
    expect(read([...hidden,root])).toEqual({total:1,lanes:{
      unanswered:[root],sources:[],challenges:[],assumptions:[root]
    }});
  });
  it("counts repeated ideas once and links to the relevant original for each category",()=>{
    const cited=make("b",{sourceUrl:source,sourceRole:"CONTEXT"});
    const disputed=make("c",objection);
    const reply=make("d",{kind:"RESPONSE",replyToId:"b",claimType:"QUESTION",body:"How was this measured?"});
    const result=read([make("a"),cited,disputed,reply]);
    expect(result.total).toBe(2);
    expect(result.lanes.unanswered).toEqual([]);
    expect(result.lanes.sources).toEqual([cited]);
    expect(result.lanes.challenges).toEqual([disputed]);
    expect(result.lanes.assumptions).toHaveLength(1);
  });
  it("keeps corrected claims separate and treats only primary ideas as awaiting replies",()=>{
    const corrected=make("b",{revisions:[{kind:"CORRECTION",body:"2 mPa"}]});
    const orphan=make("c",{kind:"RESPONSE",replyToId:"hidden",claimType:"COUNTERARGUMENT"});
    const original=make("a");
    const {lanes}=read([original,corrected,orphan]);
    expect(lanes.unanswered).toEqual([original,corrected]);
    expect(lanes.challenges).toEqual([orphan]);
  });
});
