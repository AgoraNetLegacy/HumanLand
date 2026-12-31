import type { ClaimType, SourceRole } from "./claim-types";

type Draft = {body:string;claimType:ClaimType;sourceUrl:string;sourceRole:SourceRole|"";response:boolean};

function normalized(value:string){
  return value.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
}

/** Local writing prompts only. No external model, factual judgment, bot score or automatic decision. */
export function draftPrompts(draft:Draft,visibleContributions:readonly string[]):string[]{
  if(!draft.body.trim())return [];
  const result:string[]=[];
  if(draft.claimType==="EVIDENCE"&&!draft.sourceUrl.trim())result.push("Add a source, describe a firsthand observation, or explain the evidence gap.");
  if(draft.sourceUrl.trim()&&!draft.sourceRole)result.push("Explain whether the source supports, disputes or adds context to your claim.");
  if(draft.claimType==="QUESTION")result.push("What would answer your question? Asking does not endorse the statement.");
  else if(draft.claimType==="FIRSTHAND")result.push("Separate what you saw from what you inferred. Leave out identifying details.");
  else if(draft.response||draft.claimType==="COUNTERARGUMENT")result.push("Identify the point at issue and explain what evidence could resolve the disagreement.");
  else if(draft.claimType==="HYPOTHESIS"||draft.claimType==="ASSUMPTION")result.push("Explain what evidence would make you reconsider this explanation.");
  else if(draft.claimType==="PROPOSAL")result.push("Identify the underlying cause this change addresses and who could act.");
  else if(draft.claimType==="UNCLASSIFIED")result.push("What does this add? Consider a new observation, a competing explanation or a way to test the idea.");
  else if(draft.claimType==="EVALUATION")result.push("Which measurable outcome would distinguish the proposals? Describe what would count as failure.");
  const text=normalized(draft.body);
  if(text.length>=20&&visibleContributions.some(c=>normalized(c)===text))result.push("This wording matches a contribution you can already see. Explain what your perspective adds if relevant.");
  return result;
}
