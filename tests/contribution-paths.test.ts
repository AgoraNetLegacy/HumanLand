import {expect,it} from "vitest";
import {pathFor,acknowledgementKinds} from "../lib/contribution-paths";
import {hasContributionModels} from "../lib/community-models.mjs";
import {buildSentinelReport} from "../lib/sentinel.mjs";

it("uses transparent labels and source gaps, with no default assignment or popularity input",()=>{
  const claim=(claimType:string,sourceUrl:string|null=null,sourceRole:string|null=null)=>({claimType,sourceUrl,sourceRole});
  const url="https://example.org/fictional";
  for(const type of ["EVIDENCE","HYPOTHESIS"]){
    expect(pathFor(claim(type))).toBe("evidence");
    expect(pathFor(claim(type,url))).toBeNull();
  }
  expect(pathFor(claim("ASSUMPTION",url))).toBe("assumption");
  expect(pathFor(claim("PROPOSAL"))).toBe("test");
  expect(pathFor(claim("UNCLASSIFIED"))).toBeNull();
  expect(acknowledgementKinds(claim("EVIDENCE"))).toEqual([]);
  expect(acknowledgementKinds(claim("EVIDENCE",url,"CONTEXT"))).toEqual(["source"]);
  expect(acknowledgementKinds(claim("COUNTERARGUMENT"))).toEqual(["objection"]);
  expect(acknowledgementKinds(claim("PROPOSAL",url,"DISPUTES"))).toEqual(["source","objection"]);
});

it("detects absent delegates and clients without correction scoping",()=>{
  expect(hasContributionModels({})).toBe(false);
  expect(hasContributionModels({labAcknowledgement:{upsert:()=>{}}})).toBe(false);
  expect(hasContributionModels({labAcknowledgement:{upsert:()=>{},fields:{correctionCount:{}}}})).toBe(true);
});

it("isolates acknowledgement pressure in Sentinel without including identifiers",()=>{
  const report=buildSentinelReport([{layer:"account",scope:"acknowledge",activeBuckets:1,nearLimitBuckets:1,
    exhaustedBuckets:1,rejectionObservedBuckets:1,handle:"do-not-export"}]);
  expect(report.findings).toMatchObject([{scope:"acknowledge",type:"LIMIT_EXHAUSTED",recommendation:expect.stringContaining("acknowledgement")}]);
  expect(JSON.stringify(report)).not.toContain("do-not-export");
});
