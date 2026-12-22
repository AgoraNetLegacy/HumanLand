// Author-supplied classifications, never a fact-check or moderation result.
export const CLAIM_TYPES={
 UNCLASSIFIED:"Unclassified thought",
 OBSERVATION:"Observation or experience",
 EVIDENCE:"Evidence claim",
 ASSUMPTION:"Assumption",
 HYPOTHESIS:"Causal hypothesis",
 COUNTERARGUMENT:"Counterargument",
 PROPOSAL:"Proposed change",
 EVALUATION:"Evaluation criterion",
} as const;
export const SOURCE_ROLES={SUPPORTS:"Supports the claim",DISPUTES:"Challenges the claim",CONTEXT:"Provides context"} as const;
export type ClaimType=keyof typeof CLAIM_TYPES;
export type SourceRole=keyof typeof SOURCE_ROLES;
export function isClaimType(value:unknown):value is ClaimType{return typeof value==="string"&&Object.hasOwn(CLAIM_TYPES,value)}
export function isSourceRole(value:unknown):value is SourceRole{return typeof value==="string"&&Object.hasOwn(SOURCE_ROLES,value)}
