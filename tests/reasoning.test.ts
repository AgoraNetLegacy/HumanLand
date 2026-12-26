import { describe,expect,it } from "vitest";
import { groupIdeas, type IdeaInput } from "../lib/idea-map";
import { branches, compareText, connections, createReader } from "../lib/reasoning";
import { waterTrial } from "../lib/water-trial";
import { measureTrial } from "../lib/facilitator-trial.mjs";
import { runFacilitator } from "../lib/facilitator-qwen.mjs";

const entry=(id:string,extra:Partial<IdeaInput>={}):IdeaInput=>({
  id,kind:"PRIMARY",claimType:"HYPOTHESIS",body:"Zoning restricts housing construction.",
  shared:true,phase:"Causes",cycleKey:"a",replyToId:null,sourceUrl:null,sourceRole:null,revisions:[],...extra
});
const other="Land use limits building homes.";
describe("workshop reasoning links",()=>{
  it("offers transparent symmetric links without combining claims or counting repetitions",()=>{
    const equal=compareText(entry("a").body,other);
    expect(equal.related).toBe(true);
    expect(equal.shared).toEqual(["build","housing","restrict","zoning"]);
    expect(compareText(other,entry("a").body)).toEqual(equal);
    const many=Array.from({length:1000},(_,i)=>entry(String(i)));
    const groups=groupIdeas([...many,entry("b",{body:other})]);
    expect(groups).toHaveLength(2);
    expect(connections(groups[0],groups)).toEqual([{idea:groups[1],label:"Possibly related",hint:equal}]);
    expect(compareText("Housing","Housing").related).toBe(false);
    expect(compareText("","").related).toBe(false);
  });
  it("preserves case-sensitive quantities, negation and direction as cautions",()=>{
    expect(compareText("Pressure fell by 1 mPa.","Pressure fell by 1 MPa.").cautions).toContain("Check figures and units");
    expect(compareText("Metering cuts bills","Meters do not increase bills").cautions).toEqual(["Check negation","Check direction"]);
    expect(compareText("Tests showed 10% loss.","Tests showed 10 litres loss.").cautions).toContain("Check figures and units");
  });
  it("keeps hidden records out and respects phase, cycle, correction and reply boundaries",()=>{
    const list=groupIdeas([entry("a"),entry("hidden",{shared:false}),entry("masked",{restricted:true}),
      entry("private",{canView:false}),entry("past",{body:other,cycleKey:"b"}),entry("future",{body:other,phase:"Proposal"}),
      entry("changed",{body:other,revisions:[{kind:"CORRECTION"}]}),entry("orphan",{kind:"RESPONSE",replyToId:"masked",body:other})]);
    expect(list.flatMap(g=>g.originals.map(c=>c.id))).toEqual(["a","past","future","changed","orphan"]);
    for(const g of list)expect(connections(g,list)).toEqual([]);
  });
  it("connects replies to the right original despite changed wording and keeps disagreements in both branches",()=>{
    const groups=groupIdeas([entry("1"),entry("2",{sourceRole:"DISPUTES",sourceUrl:"https://water.example"}),
      entry("3",{kind:"RESPONSE",replyToId:"2",body:"Why?",revisions:[{kind:"CORRECTION"}]})]);
    expect(branches(groups[0])).toEqual(["Challenges","Hypotheses"]);
    expect(branches(groups[1])).toContain("Questions");
    expect(connections(groups[0],groups)[0].label).toBe("Direct reply");
    expect(connections(groups[1],groups)[0].label).toBe("Responds to");
  });
  it("reuses features across reads but invalidates updated text and keeps all 499 suggestions reachable",()=>{
    const nodes=groupIdeas(Array.from({length:500},(_,i)=>entry(String(i),{body:other+" Site "+i})));
    const read=createReader(nodes);
    expect(read(nodes[0])).toHaveLength(499);
    expect(read(nodes[1]).map(x=>x.idea)).toEqual(nodes.filter(n=>n!==nodes[1]));
    nodes[2].first.body="Entirely different topic.";
    expect(read(nodes[0])).toHaveLength(498);
    expect(read(nodes[2])).toEqual([]);
  });
  it("never infers an edge via a third idea",()=>{
    const groups=groupIdeas(["Housing supply","Housing supply pump fees","Pump fees"].map((body,i)=>entry(String(i),{body})));
    expect(connections(groups[1],groups)).toHaveLength(2);
    expect(connections(groups[0],groups).map(r=>r.idea.first.id)).toEqual(["1"]);
  });
});
describe("fixed water exercise",()=>{
  it("retains the exact original set, one alias per round and each dissenting source",()=>{
    const {items}=waterTrial();
    expect(new Set(items.map(i=>[i.phase,i.alias].join("/"))).size).toBe(500);
    expect(groupIdeas(items).flatMap(g=>g.originals.map(c=>c.id)).sort()).toEqual(items.map(c=>c.id).sort());
    const lab=measureTrial();
    expect(lab).toMatchObject({participants:100,originals:500,ideas:315,rounds:5,checksPassed:15,checksTotal:15});
    expect(lab.counts.PARAPHRASE.suggested).toBeGreaterThanOrEqual(9);
    expect(lab.counts.DISPUTE.suggested).toBe(10);
    expect(lab.counts.UNRELATED.suggested).toBe(0);
    expect(lab.audit.hits).toBe(1320);
    expect(lab.audit.controls).toBe(4320);
    expect(lab.audit.extra).toBeLessThanOrEqual(56);
  });
  it("sends just the fixed statements to the mock Qwen server and validates its exact response",async()=>{
    const {items,pairs}=waterTrial();
    let calls=0;
    const requests:{url:string;init:RequestInit}[]=[];
    const fake=async(input:RequestInfo|URL,init:RequestInit={})=>{
      requests.push({url:String(input),init});
      if(String(input).endsWith("/models"))return Response.json({data:[{id:"Qwen-35B",owned_by:"llamacpp"}]});
      const content=calls++===0?'{"relation":"DISPUTE","extra":"leak"}':'{"relation":"UNCERTAIN"}';
      return Response.json({choices:[{message:{content}}]});
    };
    const {rows}=await runFacilitator(fake);
    expect(calls).toBe(30);
    expect(rows[0].answer).toBe("MISSING");
    expect(rows.slice(1).every(r=>r.answer==="UNCERTAIN")).toBe(true);
    for(const {url,init} of requests){
      expect(new URL(url).hostname).toBe("127.0.0.1");
      expect(init.redirect).toBe("error");
    }
    requests.slice(1).forEach(({init},i)=>{
      const {messages}=JSON.parse(String(init.body));
      expect(JSON.parse(messages[1].content)).toEqual({left:items.find(c=>c.id===pairs[i].left)!.body,right:items.find(c=>c.id===pairs[i].right)!.body});
      expect(JSON.stringify(messages)).not.toMatch(/Reader |water\.example|expected|alias|sourceRole/);
    });
  });
  it("stops after three consecutive unavailable answers",async()=>{
    let calls=0;
    const {rows}=await runFacilitator(async()=>{
      if(!calls++)return Response.json({data:[{owned_by:"llamacpp",id:"Qwen"}]});
      throw Error("unreachable");
    });
    expect(calls).toBe(4);
    expect(rows.filter(r=>r.answer==="SKIPPED")).toHaveLength(27);
  });
});
