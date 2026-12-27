import {describe, expect, it} from "vitest";
import {readSample, rentExample, rentId, sampleCard} from "../lib/investigations/housing";
import {findIssue, issueDocument, issueTemplate} from "../lib/issues/library";

describe("separate editorial sample", () => {
  it("resolves exactly the versioned fixture and exposes a minimal card", () => {
    expect(readSample(rentId, "1")).toEqual(rentExample);
    expect(sampleCard()?.href).toBe("/investigations/metro-vancouver-rent/1");
    expect(sampleCard()).not.toHaveProperty("assumptions");
    for (const edition of ["", "01", "1.0", " 1", "2", "-1"]) {
      expect(readSample(rentId, edition)).toBeUndefined();
    }
    expect(readSample("HL-HOUSING-0001", "1")).toBeUndefined();
  });

  it("holds back draft, real, withdrawn, missing and ambiguous editions", () => {
    for (const state of ["draft","review","approved","withdrawn"] as const) {
      expect(readSample(rentId,"1",[{...rentExample,state}])).toBeUndefined();
    }
    expect(readSample(rentId,"1",[{...rentExample,kind:"investigation"}])).toBeUndefined();
    expect(readSample(rentId,"1",[])).toBeUndefined();
    expect(readSample(rentId,"1",[rentExample,{...rentExample,state:"withdrawn"}])).toBeUndefined();
  });

  it("cannot become a signed issue, download or workshop import", () => {
    expect(findIssue(rentId)).toBeUndefined();
    expect(issueDocument(rentId,"1")).toBeUndefined();
    expect(issueTemplate(rentId,"1")).toBeUndefined();
    expect(issueTemplate("HL-HOUSING-0001","3")).toBeDefined();
  });
});
