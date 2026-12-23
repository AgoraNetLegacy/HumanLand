"use client";
import { draftPrompts } from "@/lib/discussion-coach";
import { PHASES,PHASE_CRITERIA } from "@/lib/discussion-steps";
import type { ClaimType,SourceRole } from "@/lib/claim-types";

export function DraftCoach({draft,visibleContributions}:{draft:{body:string;claimType:ClaimType;sourceUrl:string;sourceRole:SourceRole|"";response:boolean};visibleContributions:readonly string[]}){
  const prompts=draftPrompts(draft,visibleContributions);
  if(!prompts.length)return null;
  return <aside className="draft-coach" aria-label="Writing guidance"><strong>Consider before submitting</strong><ul>{prompts.map(p=><li key={p}>{p}</li>)}</ul><small>Local writing prompts. Not an AI judgment or a fact-check.</small></aside>;
}

export function ReviewCriteria({phase}:{phase:string}){
  const key=PHASES.find(p=>p===phase);
  if(!key)return null;
  return <aside className="review-criteria"><h4>What to look for in this phase</h4><ul>{PHASE_CRITERIA[key].map(c=><li key={c}>{c}</li>)}</ul><p>Check original sources, distinguish repetition from independent evidence and record unresolved objections. Polls express preferences.</p></aside>;
}
