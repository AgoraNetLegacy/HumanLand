import { expect,it } from "vitest";
import { checkedMidnightEvidence } from "../lib/midnight-evidence";

it("checks and exports the preserved isolated devnet evidence without claiming network verification",()=>{
  const {evidence,check,json,sha256}=checkedMidnightEvidence();
  expect(check).toEqual({consistent:true,networkVerified:false,entries:2,transactions:5});
  expect(evidence.network).toBe("undeployed");
  expect(evidence.proofOfHumanity).toBe(false);
  expect(evidence.events.filter(e=>e.outcome==="rejected-before-confirmation")).toHaveLength(2);
  expect(JSON.parse(json)).toEqual(evidence);
  expect(sha256).toBe("088dbf272857606dd5017fa37514fe96b811751523455639989704f166bffb3f");
});
