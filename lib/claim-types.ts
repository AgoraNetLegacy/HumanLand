// Author-supplied classifications, never a fact-check or moderation result.
export const CLAIM_TYPES={
 UNCLASSIFIED:"Unclassified thought",
 QUESTION:"Question",
 FIRSTHAND:"Firsthand account",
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

// A URL role describes the citation. It cannot supply the author's intent.
const intents:Record<ClaimType,string>={
 UNCLASSIFIED:"Intent unspecified",
 QUESTION:"Asking a question",
 FIRSTHAND:"Reporting firsthand experience",
 OBSERVATION:"Describing an observation or experience",
 EVIDENCE:"Presenting evidence",
 ASSUMPTION:"Stating an assumption",
 HYPOTHESIS:"Suggesting an explanation",
 COUNTERARGUMENT:"Challenging an argument",
 PROPOSAL:"Proposing a change",
 EVALUATION:"Suggesting how to evaluate an outcome"
};

export function intentText(value:unknown){
 return isClaimType(value)?intents[value]:intents.UNCLASSIFIED;
}
