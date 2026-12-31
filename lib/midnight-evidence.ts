import { createHash } from "node:crypto";
import evidence from "../midnight-demo/evidence/devnet-scoped-2026-12-21.json";
import { verifyScopeEvidence } from "../midnight-demo/network/scope.mjs";

// This is a preserved fictional experiment, not a connection to a running ledger.
export function checkedMidnightEvidence(){
  const check=verifyScopeEvidence(evidence);
  const json=JSON.stringify(evidence,null,2)+"\n";
  const sha256=createHash("sha256").update(json).digest("hex");
  return {evidence,check,json,sha256};
}
