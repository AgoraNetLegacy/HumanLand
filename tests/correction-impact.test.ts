import {describe,it,expect} from "vitest";
import {examineClaim} from "../lib/claim-examination";
import type {IdeaInput} from "../lib/idea-map";
import {measurements,measurementLine} from "../lib/issues/correction-impact";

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
