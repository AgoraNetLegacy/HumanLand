import {describe,it,expect} from "vitest";
import {examineClaim} from "../lib/claim-examination";
import {groupIdeas,type IdeaInput} from "../lib/idea-map";
import {branches} from "../lib/reasoning";
import {intentText,isClaimType} from "../lib/claim-types";
import {draftPrompts} from "../lib/discussion-coach";
import {decide,statusFor,type PracticeClaim} from "../lib/endorsement-practice";

const first:IdeaInput={id:"a",phase:"Evaluate",cycleKey:"r",kind:"PRIMARY",body:"Which gate",
  claimType:"QUESTION",sourceUrl:"https://example.org/map",sourceRole:"SUPPORTS",replyToId:null,shared:true,revisions:[]};

describe("V4-01 intent and visible wording",()=>{
  it("uses the explicit label even without punctuation and keeps the source role separate",()=>{
    expect(branches(groupIdeas([first])[0])).toContain("Questions");
    const original=examineClaim([first],"a")!.originals[0];
    expect(original).toMatchObject({intent:"Asking a question",turn:"Initial turn",wording:1,role:"SUPPORTS"});
    expect(original).not.toHaveProperty("endorsement");
    expect(isClaimType("ENDORSE")).toBe(false);
    expect(intentText("__proto__")).toBe("Intent unspecified");
    const unknown={...first,body:"Which gate?",claimType:"UNCLASSIFIED"};
    expect(examineClaim([unknown],"a")!.originals[0].intent).toBe("Intent unspecified");
  });
  it("keeps firsthand replies separate from their parent and author challenges",()=>{
    const reply={...first,id:"b",kind:"RESPONSE",replyToId:"a",claimType:"FIRSTHAND",sourceRole:"DISPUTES"};
    const challenge={...reply,id:"c",claimType:"COUNTERARGUMENT"};
    const items=[first,reply,challenge];
    expect(examineClaim(items,"b")!.originals[0]).toMatchObject({intent:"Reporting firsthand experience",turn:"Response",role:"DISPUTES"});
    expect(examineClaim(items,"b")!.parent?.intent).toBe("Asking a question");
    expect(examineClaim(items,"a")!.replies.map(r=>r.counter)).toEqual([false,true]);
    expect(examineClaim([{...first,restricted:true},reply],"b")!.parent).toBeNull();
    expect(branches(groupIdeas([reply])[0])).toContain("Evidence & observations");
  });
  it("numbers earlier wording and appended corrections independently",()=>{
    const item={...first,body:"Third wording",revisions:[
      {kind:"EDIT",body:"First wording"},{kind:"EDIT",body:"Second wording"},
      {kind:"CORRECTION",body:"Correction A"},{kind:"CORRECTION",body:"Correction B"}]};
    const view=examineClaim([item],"a")!.originals[0];
    expect(view).toMatchObject({wording:3,corrections:2,text:"Third wording"});
    expect(view.history.map(h=>h.version)).toEqual(["Wording 1","Wording 2","Correction 1","Correction 2"]);
  });
  it("asks specific writing questions without making an endorsement",()=>{
    const draft={response:true,sourceUrl:"",sourceRole:"" as const,body:"A fictional question"};
    expect(draftPrompts({...draft,claimType:"QUESTION"},[])[0]).toContain("answer your question");
    expect(draftPrompts({...draft,claimType:"FIRSTHAND"},[])[0]).toContain("what you saw");
  });
});

describe("fictional endorsement rehearsal",()=>{
  const claim:PracticeClaim={issue:"Water",edition:5,digest:"first",field:"observed",value:81};
  it("does not transfer a decision to other wording, fields or editions",()=>{
    const supported=decide({},claim,"support");
    expect(statusFor(supported,claim)).toBe("supported");
    for(const patch of [{edition:6},{digest:"second"},{field:"target" as const},{value:72},{issue:"Housing"}])
      expect(statusFor(supported,{...claim,...patch})).toBe("unmarked");
    expect(decide(supported,claim,"support")).toBe(supported);
  });
  it("withdraws only the selected edition and keeps a visible withdrawal",()=>{
    const later={...claim,edition:6,digest:"second",value:72};
    const both=decide(decide({},claim,"support"),later,"support");
    const withdrawn=decide(both,claim,"withdraw");
    expect(statusFor(withdrawn,claim)).toBe("withdrawn");
    expect(statusFor(withdrawn,later)).toBe("supported");
    expect(decide(withdrawn,claim,"withdraw")).toBe(withdrawn);
    expect(decide(withdrawn,claim,"support")).toBe(withdrawn);
  });
});
