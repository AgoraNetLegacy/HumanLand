import {describe,it,expect} from "vitest";
import {categories,promptId} from "../lib/investigations/categories";
import {inquiries} from "../lib/investigations/topics";
import {catalogue} from "../lib/issues/catalogue";
import {examples} from "../lib/circle-topics.mjs";
import {validFilters,defaults} from "../lib/explore";
import {promptValues} from "../lib/prompt-values";
import {
  values,valueIds,matchesValues,valueHash,readValueHash,validSelection,
  caseValues,inquiryValues,circleValues
} from "../lib/values";

describe("The seven foundational Circles",()=>{
  it("covers every public subject with a reviewed reason and no orphan targets",()=>{
    expect(valueIds.map(id=>values[id].name)).toEqual(["Compassion","Justice","Freedom","Unity","Harmony","Hope","Progress"]);
    const ids=categories.flatMap(c=>c.issues.map(([label])=>promptId(label)));
    expect(Array.from(promptValues.keys()).sort()).toEqual(ids.sort());
    expect(Object.keys(inquiryValues).sort()).toEqual(inquiries.map(i=>i.id).sort());
    expect(Object.keys(caseValues).sort()).toEqual(catalogue.map(i=>i.id).sort());
    for(const {ids,why} of [...promptValues.values(),...Object.values(inquiryValues),...Object.values(caseValues)]){
      expect(validSelection(ids)&&ids.length>0).toBe(true);
      expect(why.trim().length).toBeGreaterThan(10);
    }
    for(const id of valueIds){
      expect(categories.filter(c=>c.issues.some(([l])=>promptValues.get(promptId(l))?.ids.includes(id))).length).toBeGreaterThan(1);
      expect(inquiries.some(i=>inquiryValues[i.id].ids.includes(id))).toBe(true);
      expect(examples.some(c=>circleValues(c).includes(id))).toBe(true);
    }
  });
  it("combines values as a union and keeps selection separate from topic preferences",()=>{
    const filter=(ids:Parameters<typeof matchesValues>[1])=>examples.filter(c=>matchesValues(circleValues(c),ids)).map(c=>c.id);
    expect(filter([])).toHaveLength(6);
    expect(filter(["harmony"])).toEqual(["water","energy"]);
    expect(filter(["harmony","compassion"])).toEqual(["water","energy","health"]);
    expect(circleValues({topic:"Water",valueIds:["hope"]})).toEqual(["hope"]);
    expect(circleValues({topic:"Other"})).toEqual([]);
    expect(validFilters({...defaults,values:["hope"]})).toBe(false);
  });
  it("round-trips allowlisted links and ignores malformed fragments",()=>{
    expect(readValueHash(valueHash(valueIds))).toEqual(valueIds);
    for(const hash of ["#values=unity,unity","#values=unknown","#values=constructor","#values=hope,","#topics","#values=freedom%20","#values="+"a".repeat(200)]){
      expect(readValueHash(hash)).toEqual([]);
    }
  });
});
