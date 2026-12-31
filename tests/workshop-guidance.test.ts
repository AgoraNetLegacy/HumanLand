import {expect,it} from "vitest";
import {workshopStep} from "../app/account-workshops/next-step";
import {PHASES} from "../lib/discussion-steps";

type State=Parameters<typeof workshopStep>[0];
const primary={kind:"PRIMARY",expired:false,waitingForTurns:false} as const;
const response={...primary,kind:"RESPONSE"} as const;
const group:State={role:"facilitator",memberId:"a",members:["a","b"],round:primary,used:false,reviews:[],polls:[],publication:null,findings:[]};
const pending={phase:PHASES[0],status:"PENDING",proposerId:"a",challenges:[]};
const reviewed=PHASES.map(phase=>({...pending,phase,status:"APPROVED"}));
const target=(patch:Partial<State>,ideas=1)=>workshopStep({...group,...patch},ideas).target;

it("offers the right control for a turn, its facilitator and its readers",()=>{
 expect(target({})).toBe("write");
 expect(target({used:true})).toBe("advance");
 expect(target({used:true,role:"participant"})).toBe("ideas");
 expect(target({round:response},0)).toBe("round-controls");
 expect(target({round:response,used:true})).toBe("proposal");
 expect(target({round:response,used:true,role:"participant"})).toBe("ideas");
});
it("keeps the solo practice route separate from independent review",()=>{
 const solo={members:["a"],round:response,used:true};
 expect(target(solo)).toBe("/workshop");
 expect(target({...solo,round:null,reviews:[pending]})).toBe("/workshop");
 expect(target({...solo,polls:[{eligible:true,closed:false,voted:false}]})).toBe("polls");
 expect(target({...solo,polls:[{eligible:true,closed:false,voted:true}]})).toBe("/workshop");
});
it("does not direct users to submit expired turns or advance through protected turns",()=>{
 expect(target({round:{...primary,expired:true}})).toBe("extend-round");
 expect(target({round:{...primary,expired:true},role:"participant"})).toBe("ideas");
 expect(target({round:{...response,waitingForTurns:true},used:true})).toBe("ideas");
});
it("distinguishes objections, review, consent and publication",()=>{
 const base={round:null,reviews:reviewed};
 expect(target({round:null,reviews:[pending]})).toBe("pending-review");
 expect(target({round:null,reviews:[{...pending,challenges:[{status:"OPEN"}]}]})).toBe("pending-review");
 expect(target(base)).toBe("prepare-preview");
 expect(target({...base,role:"participant"})).toBe("review");
 expect(target({...base,publication:{consents:[{decision:"DECLINED"}]}})).toBe("consent");
 expect(target({...base,findings:[{invalidatedAt:null}]})).toBe("project-options");
 expect(target({...base,findings:[{invalidatedAt:"reopened"}]})).toBe("prepare-preview");
 expect(target({...base,reviews:reviewed.slice(1)})).not.toBe("prepare-preview");
});
