import {dependencyChanges} from "../lib/issues/correction-impact";
import {catalogue} from "../lib/issues/catalogue";
import pins from "../lib/issues/releases.json";
import {noteEditions} from "../lib/issues/edition";
import {correction} from "../lib/issues/public-edition";
import {describe,it,expect} from "vitest";
import {examineClaim} from "../lib/claim-examination";
import type {IdeaInput} from "../lib/idea-map";
import {measurements,measurementsFor,measurementLine} from "../lib/issues/correction-impact";

const count=measurements.find(m=>m.issue==="HL-WATER-0001"&&m.edition===5&&m.field==="observed")!;
const target=measurements.find(m=>m.issue===count.issue&&m.edition===5&&m.field==="target")!;
const line=measurementLine(count,"Depends on","Used in shortfall");
function claim(id:string,body=line,patch:Partial<IdeaInput>={}):IdeaInput{
  return {id,body,phase:"Evaluate",kind:"PRIMARY",replyToId:null,cycleKey:"first",shared:true,
    claimType:"EVIDENCE",sourceUrl:null,sourceRole:null,revisions:[],...patch};
}
const read=(...items:IdeaInput[])=>examineClaim(items,"a")!.impact;

describe("Workshop correction preview",()=>{
  it("compares the exact pinned field and preserves the prior citation",()=>{
    const c=claim("a",line+"\n"+measurementLine(target,"Depends on","Goal"));
    const before=JSON.stringify(c);
    const {checks}=read(c);
    expect(checks.map(r=>r.measurement.status)).toEqual(["Review needed","Unchanged"]);
    expect(checks[0].measurement).toMatchObject({value:81,edition:5,correction:{edition:6,measure:{observed:72}}});
    expect(checks[1].affected).toEqual([]);
    expect(JSON.stringify(c)).toBe(before);
  });
  it("deduplicates replay and repeated reasons but keeps distinct contributions",()=>{
    const a=claim("a",[line,line,measurementLine(count,"Depends on","Forecast · second path")].join("\r\n"));
    const b=claim("b","Decision\n"+line,{revisions:[{kind:"EDIT"},{kind:"CORRECTION"}]});
    const rows=read(a,b,b).checks[0].affected;
    expect(rows).toHaveLength(2);
    expect(rows[0].reasons).toEqual(["Used in shortfall","Forecast · second path"]);
    expect(rows[1]).toMatchObject({selected:false,wording:2,corrections:1});
    expect(read(a,b)).toEqual(read(a,b,b));
  });
  it("does not infer reliance from background, matching numbers, URL or circular replies",()=>{
    const a=claim("a",line,{kind:"RESPONSE",replyToId:"b"});
    const b=claim("b","81 homes\n"+measurementLine(count,"Background","Prior count"),
      {kind:"RESPONSE",replyToId:"a",sourceUrl:"https://example.org/water"});
    expect(read(a,b).checks[0].affected).toHaveLength(1);
    expect(examineClaim([a,b],"b")!.impact).toMatchObject({checks:[],background:[count.title]});
  });
  it("rejects wrong pins, values, versions, empty reasons and unsupported relationships",()=>{
    for(const bad of [line.replace(count.digest,"0".repeat(64)),line.replace("81 homes","82 homes"),
      line.replace("Edition 5","Edition 4"),line.replace("Depends on","Approves"),line.replace("Used in shortfall","")]){
      expect(read(claim("a",bad))).toMatchObject({unmatched:true,checks:[]});
    }
    expect(measurementLine(count,"Depends on","one\ntwo")).toBe("");
  });
  it("drops withdrawn, hidden and out-of-round records on the next read",()=>{
    const a=claim("a"),b=claim("private-id","Secret estimate\n"+line);
    expect(read(a,b).checks[0].affected).toHaveLength(2);
    expect(JSON.stringify(read(a,b))).not.toContain("private-id");
    for(const patch of [{canView:false},{restricted:true},{shared:false},{cycleKey:"next"},{phase:"later"}]){
      expect(read(a,{...b,...patch})).toEqual(read(a));
    }
    expect(examineClaim([{...a,shared:false},b],"a")).toBeUndefined();
  });
  it("never transfers a dependency from an earlier draft or across unrelated editions",()=>{
    const a=claim("a","Updated",{revisions:[{kind:"EDIT",body:line}]});
    expect(read(a).checks).toEqual([]);
    const earlier=measurements.find(m=>m.issue===count.issue&&m.edition===4)!;
    expect(read(claim("a",measurementLine(earlier,"Depends on","Original plan"))).checks[0].affected).toEqual([]);
  });
});

describe("Published measurement successors",()=>{
  const water=catalogue[0];
  const editions=[...water.editions];
  for(const observed of ["71","69"]){
    editions.push(correction(editions.at(-1)!,{
      title:"Repeat walk",reason:"Updated count "+observed,impact:"Fewer homes qualified.",
      experiment:"Repeat.",next:"What changed?",observed,sourceTitle:"Walk "+observed,
      sourceDate:"2026-10-10",method:"Walk the route.",finding:observed+" homes qualify.",limit:"One day."
    },"2026-11-11"));
  }
  const extra=noteEditions({...water,editions},pins["HL-WATER-0001"]);
  const all=measurementsFor(extra);
  const field=(edition:number,name="observed")=>all.find(x=>x.issue===water.id&&x.edition===edition&&x.field===name)!;
  const depends=(edition:number,name="observed")=>measurementLine(field(edition,name),"Depends on","Compare the gap");
  it("traces a field across consecutive corrections without skipping a missing edition",()=>{
    const changes=dependencyChanges(extra)([line,line,depends(5,"target")].join("\n"));
    expect(changes).toHaveLength(1);
    expect(changes[0].editions.map(e=>e.measure.observed)).toEqual([72,71,69]);
    expect(dependencyChanges([extra[1]])(line)[0].editions.map(e=>e.edition)).toEqual([6]);
  });
  it("keeps each citation on its immediate correction even with later publications",()=>{
    const body=[line,depends(6),depends(7),depends(8)].join("\n");
    const {checks}=examineClaim([claim("a",body)],"a",true,extra)!.impact;
    expect(checks.map(({measurement:m,affected})=>[m.value,m.correction?.measure.observed,affected.length]))
      .toEqual([[81,72,1],[72,71,1],[71,69,1],[69,undefined,0]]);
    expect(checks.every(c=>c.measurement.latest===8)).toBe(true);
    expect(checks[1].measurement.correction?.previous).toBe(field(6).digest);
    expect(read(claim("a",depends(7)))).toMatchObject({unmatched:true,checks:[]});
    expect(read(claim("a",depends(6))).checks[0].measurement.correction).toBeNull();
  });
  it("preserves unchanged targets, background, deduplication and round visibility",()=>{
    const a=claim("a",[depends(6),depends(6),depends(6,"target"),
      measurementLine(field(7),"Background","Context")].join("\n"));
    const hidden=claim("b","Hidden\n"+depends(6),{restricted:true});
    const impact=examineClaim([a,hidden],"a",true,extra)!.impact;
    expect(impact.checks.map(c=>c.affected.length)).toEqual([1,0]);
    expect(impact.checks[1].measurement.status).toBe("Unchanged");
    expect(impact.background).toEqual([field(7).title]);
    expect(JSON.stringify(impact)).not.toContain("Hidden");
  });
  it("never bridges a gap, conflicting version, unrelated history or changed units",()=>{
    const [first,second]=extra;
    for(const rows of [[second],[first,first],[{...first,previous:"wrong"}],[{...first,id:"unknown"}],
      [{...first,measure:{...first.measure!,unit:"other"}}],[{...first,measure:{...first.measure!,total:99}}]]){
      expect(measurementsFor(rows)).toEqual(measurements);
    }
    const changed=depends(7).replace(field(7).digest,field(8).digest);
    expect(examineClaim([claim("a",changed)],"a",true,extra)!.impact).toMatchObject({unmatched:true,checks:[]});
  });
});
