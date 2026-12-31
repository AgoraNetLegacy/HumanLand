import {describe,it,expect} from "vitest";
import {isAssistance,disclosure} from "../lib/assistance";
import {examineClaim} from "../lib/claim-examination";
import {parseDraft,blankDraft} from "../lib/workshop-drafts";
import {catalogue} from "../lib/issues/catalogue";
import pins from "../lib/issues/releases.json";
import {researchNote} from "../lib/issues/research";
import {inspectResearch} from "../lib/issues/workshop-origins";

const id="HL-WATER-0001",digest=pins[id][5];
const water={...catalogue[0].editions[5],id,digest};
const assisted=researchNote(water,"v1."+digest+".ai.m5,a6.access")!.text;
describe("Writing assistance",()=>{
  it("distinguishes an author's declaration from retained research suggestions",()=>{
    const note=inspectResearch(assisted)[0];
    expect(note).toMatchObject({matched:true,imported:true,retained:["S6"],question:true});
    const manual=researchNote(water,"v1."+digest+".manual.m5.none")!.text;
    expect(inspectResearch(manual)[0]).toMatchObject({matched:true,imported:false,retained:[],question:false});
    expect(inspectResearch(assisted.replace("AI suggestion retained by reviewer","Reviewer selection"))[0].retained).toEqual([]);
  });
  it("restores only missing disagreement and never validates an invented source or edited number",()=>{
    const omitted=assisted.replace("Unresolved disagreement · "+water.dissent+"\n\n","");
    const draft="Before\n\n"+omitted+"\n\nAfter";
    const check=inspectResearch(draft)[0];
    expect(check.repair).toEqual(assisted);
    expect(draft.slice(0,check.start)+check.repair+draft.slice(check.end)).toBe("Before\n\n"+assisted+"\n\nAfter");
    for(const bad of [omitted.replace("[S6]","[S99]"),assisted.replace("81 homes","80 homes"),assisted.replace(digest,"0".repeat(64))]){
      expect(inspectResearch(bad)[0]).toMatchObject({matched:false,repair:null,imported:false,retained:[]});
    }
  });
  it("keeps earlier disclosures attached to their own wording, including identical statements",()=>{
    const entry={id:"a",body:"Same",shared:true,kind:"PRIMARY",phase:"Evaluate",cycleKey:"one",replyToId:null,
      claimType:"EVIDENCE",sourceUrl:null,sourceRole:null,assistance:"OWN",revisions:[{kind:"EDIT",body:"Earlier",assistance:"AI_EDIT"}]};
    const other={...entry,id:"b",assistance:"AI_BOTH",revisions:[]};
    const hidden={...entry,id:"c",assistance:"AI_IDEAS",restricted:true};
    const view=examineClaim([entry,other,hidden],"a")!;
    expect(view.originals.map(o=>o.disclosure)).toEqual([disclosure("OWN"),disclosure("AI_BOTH")]);
    expect(view.originals[0].history[0].disclosure).toBe(disclosure("AI_EDIT"));
    expect(JSON.stringify(view)).not.toContain(disclosure("AI_IDEAS"));
    expect(examineClaim([{...entry,revisions:[{kind:"CORRECTION",body:"Correction",assistance:"AI_IDEAS"}]}],"a")!.originals[0].history[0].disclosure).toBe(disclosure("AI_IDEAS"));
  });
  it("does not infer authorship from old drafts or unrecognized labels",()=>{
    const draft=blankDraft("12345678-1234-1234-1234-123456789abc");
    for(const assistance of [undefined,"constructor","__proto__",false,null]){
      expect(isAssistance(assistance)).toBe(false);
      expect(parseDraft(JSON.stringify({...draft,savedAt:1,assistance}),1)?.assistance).toBe("UNDECLARED");
    }
    expect(parseDraft(JSON.stringify({...draft,savedAt:1,assistance:"AI_EDIT"}),1)?.assistance).toBe("AI_EDIT");
  });
});
