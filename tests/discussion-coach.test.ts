import { describe,expect,it } from "vitest";
import { draftPrompts } from "../lib/discussion-coach";
import { PHASES,PHASE_CRITERIA } from "../lib/discussion-steps";

const base={body:"Fictional account of an institutional decision",claimType:"EVIDENCE" as const,sourceUrl:"",sourceRole:"" as const,response:false};
describe("local first-principles writing prompts",()=>{
 it("suggests a source or evidence gap without treating a missing source as a violation",()=>{
  expect(draftPrompts(base,[])).toEqual(["Add a source, describe a firsthand observation, or explain the evidence gap."]);
  expect(draftPrompts({...base,sourceUrl:"https://example.org",sourceRole:"SUPPORTS"},[])).toEqual([]);
 });
 it("compares only the caller's visible contributions and distinguishes exact matches",()=>{
  expect(draftPrompts({...base,claimType:"OBSERVATION"},["  FICTIONAL ACCOUNT of an institutional decision "])).toHaveLength(1);
  expect(draftPrompts({...base,claimType:"OBSERVATION"},["A different observation"])).toEqual([]);
 });
 it("helps evaluate assumptions and responses and stays silent for empty drafts",()=>{
  expect(draftPrompts({...base,claimType:"HYPOTHESIS"},[])[0]).toContain("reconsider");
  expect(draftPrompts({...base,claimType:"COUNTERARGUMENT",response:true},[])[0]).toContain("disagreement");
  expect(draftPrompts({...base,body:" "},[])).toEqual([]);
 });
 it("invites a useful next contribution without making labels mandatory",()=>{
  expect(draftPrompts({...base,claimType:"UNCLASSIFIED"},[])[0]).toContain("What does this add");
  expect(draftPrompts({...base,claimType:"EVALUATION"},[])[0]).toContain("measurable outcome");
 });
 it("provides criteria for every discussion phase",()=>{
  expect(Object.keys(PHASE_CRITERIA)).toEqual([...PHASES]);
  for(const phase of PHASES)expect(PHASE_CRITERIA[phase].length).toBeGreaterThan(1);
 });
});
