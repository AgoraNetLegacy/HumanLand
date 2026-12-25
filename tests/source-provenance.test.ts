import {describe,expect,it} from "vitest";
import {traceSourceGraph,type SourceNode,type SourceLink} from "../lib/issues/source-provenance";
const publication=(id:string):SourceNode=>({id,kind:"publication"});
const dataset:SourceNode={id:"dataset",kind:"dataset"};
const link=(from:string,to:string,extra:Partial<SourceLink>={}):SourceLink=>({id:from+"->"+to,from,to,status:"accepted",attribution:"human",reason:"Explicit citation",...extra});
describe("V4-03 source provenance",()=>{
  it("traces twenty distinct publications through an intermediate report to one origin",()=>{
    const ids=Array.from({length:20},(_,i)=>"report-"+i);
    const result=traceSourceGraph([...ids.map(publication),publication("intermediate"),dataset],[...ids.map(id=>link(id,"intermediate")),link("intermediate","dataset")],ids);
    expect(result).toEqual({origins:["dataset"],unresolved:[],disputes:[],suggestions:[],independence:"unknown"});
  });
  it("keeps disputed and AI-proposed links separate from accepted origins",()=>{
    const nodes=[publication("a"),publication("b"),publication("c"),dataset];
    const result=traceSourceGraph(nodes,[link("a","dataset"),link("b","dataset",{status:"disputed",reason:"Different sample"}),link("c","dataset",{attribution:"ai",status:"proposed"})],["a","b","c"]);
    expect(result.origins).toEqual(["dataset"]);
    expect(result.unresolved).toEqual(["b","c"]);
    expect(result.disputes).toEqual(["b->dataset"]);
    expect(result.suggestions).toEqual(["c->dataset"]);
  });
  it("does not let an AI-labelled accepted link establish an origin",()=>{
    expect(traceSourceGraph([publication("a"),dataset],[link("a","dataset",{attribution:"ai"})],["a"]).origins).toEqual([]);
  });
  it("terminates on cycles and marks missing origins unresolved",()=>{
    const result=traceSourceGraph([publication("a"),publication("b")],[link("a","b"),link("b","a"),link("b","missing")],["a"]);
    expect(result.origins).toEqual([]);
    expect(result.unresolved).toEqual(["a","b","missing"]);
  });
  it("does not claim independence for distinct datasets",()=>{
    expect(traceSourceGraph([dataset,{id:"other",kind:"observation"}],[],["dataset","other"]).independence).toBe("unknown");
  });
  it("rejects ambiguous duplicate identifiers",()=>{
    expect(()=>traceSourceGraph([dataset,dataset],[],["dataset"])).toThrow();
  });
});
