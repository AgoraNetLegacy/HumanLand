import type {Edition} from "./catalogue";

export type Material = Pick<Edition, "version"|"question"|"assumption"|"dissent"|"reason"|"sources"> &
  {id:string; digest:string};
export const format = "humanland-research-v1";
export const prompts = {
  evidence: "What evidence could disprove this assumption?",
  access: "Whose experience could change the result?",
  timing: "Would the same finding hold at a different time?",
};
export type Focus = keyof typeof prompts;
// Fixed prompts for reasoning, never attributed to a source or copied into the draft.
export const objections:Record<Focus,string> = {
  access:"People left out of the observations might experience a different outcome. Who is missing from the method?",
  timing:"Conditions outside the observation period might reverse the result. Which times went unchecked?",
  evidence:"A different explanation might fit these observations. What measurement would distinguish the two explanations?",
};

export function findSources(m:Material, query:string) {
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return m.sources.flatMap(({title,date,finding,method,limit},i)=>{
    const fields=[title,date,finding,method,limit].join(" ").toLowerCase();
    return terms.every(term=>term==="s"+(i+1) || fields.includes(term)) ? [i+1] : [];
  });
}

type Citation = {number:number; field:"finding"|"method"|"limit"; role:"direct"|"context"|"counter"};
export type Suggestions = {sources:number[]; focus:Focus; citations?:Citation[]};
export type Decision = "keep"|"reject";
export type Review = {decisions: Record<number,Decision>; focus?: Decision; checked:boolean};

function exact(value:unknown, keys:string[]): value is Record<string,unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k));
}

export function selections(raw:unknown, count:number): Suggestions {
  if ((!exact(raw, ["sources","focus"]) && !exact(raw, ["sources","focus","citations"])) || !Array.isArray(raw.sources) ||
      !raw.sources.length || raw.sources.length > 3 ||
      new Set(raw.sources).size !== raw.sources.length ||
      raw.sources.some(n => !Number.isSafeInteger(n) || n < 1 || n > count) ||
      typeof raw.focus !== "string" || !Object.hasOwn(prompts,raw.focus))
    throw Error("Unknown source, duplicate selection or unsupported suggestion.");
  const result:Suggestions={sources:[...raw.sources],focus:raw.focus as Focus};
  if(Object.hasOwn(raw,"citations")){
    if(!Array.isArray(raw.citations)||raw.citations.length!==result.sources.length||
      raw.citations.some((c,i)=>!exact(c,["number","field","role"])||c.number!==result.sources[i]||
        typeof c.field!=="string"||!["finding","method","limit"].includes(c.field)||
        typeof c.role!=="string"||!["direct","counter","context"].includes(c.role))||
      raw.citations[0].role==="context")throw Error("Invalid citation.");
    result.citations=raw.citations as Citation[];
  }
  return result;
}

export function readSuggestions(text:string, m:Material): Suggestions {
  if (text.length > 2048) throw Error("Suggestion too long.");
  const data:unknown = JSON.parse(text);
  if (!exact(data,["format","issue","edition","digest","selection"]) ||
      data.format !== format || data.issue !== m.id || data.edition !== m.version ||
      data.digest !== m.digest) throw Error("Different issue or edition.");
  return selections(data.selection, m.sources.length);
}

// Rebuild every word of the note from this edition and a fixed question bank.
export function brief(m:Material, suggestion:Suggestions|null, review:Review) {
  const selected = suggestion && selections(suggestion,m.sources.length);
  const decision = (v:unknown) => v === "keep" || v === "reject";
  if (!review.checked || (selected && (!decision(review.focus) ||
      selected.sources.some(n => !decision(review.decisions[n]))))) return "";
  const kept = m.sources.flatMap((_,i) => review.decisions[i+1] === "keep"
    ? [{n:i+1,ai:!!selected?.sources.includes(i+1)}] : []);
  if (!kept.length) return "";
  const focus = selected && review.focus === "keep" ? selected.focus : null;
  return renderNote(m, kept, !!selected, focus, "HumanLand · Fictional research draft · Unpublished\n"+
    m.id+" · Edition "+m.version+" · "+m.question);
}

function renderNote(m:Material, kept:{n:number;ai:boolean}[], assisted:boolean, focus:Focus|null, heading:string) {
  const latest=m.sources.at(-1)!;
  const citations=kept.map(({n,ai})=>{
    const s=m.sources[n-1];
    const origin=ai?"AI suggestion retained by reviewer":"Reviewer selection";
    return [`[S${n}] ${s.title} · ${s.date} · ${origin}`,s.finding,
      "Method · "+s.method,"Limit · "+s.limit].join("\n");
  });
  return [
    heading,
    assisted ? "Local Qwen suggestions imported · Origin self-reported, not authenticated" : "Manual review · No AI suggestions imported",
    "Edition context · "+m.reason+"\n"+latest.title+" · "+latest.date+"\n"+latest.finding+"\nLimit · "+latest.limit,
    ...citations,
    "Assumption to test · "+m.assumption,
    ...(focus ? ["AI-selected review question · "+prompts[focus]] : []),
    "Unresolved disagreement · "+m.dissent,
    "/challenges/"+m.id+"?edition="+m.version+"#sources",
    "Edition SHA-256 · "+m.digest
  ].join("\n\n");
}

export const workshopLimit=4000;

// The download and the workshop have different headings. Always measure the
// same reconstructed note that the receiving editor will append.
// Transfer only source positions, provenance flags and the retained prompt key.
// Fragment contents are untrusted preferences, never proof of a human decision.
export function researchHandoff(m:Material, suggestion:Suggestions|null, review:Review) {
  if (!brief(m,suggestion,review)) return null;
  const sources = m.sources.flatMap((_,i) => review.decisions[i+1] === "keep"
    ? [(suggestion?.sources.includes(i+1) ? "a" : "m")+(i+1)] : []);
  const focus = suggestion && review.focus==="keep" ? suggestion.focus : "none";
  const code = ["v1",m.digest,suggestion?"ai":"manual",sources.join(","),focus].join(".");
  const note=researchNote(m,code);
  if(!note)return null;
  const remaining=workshopLimit-note.text.length;
  const href=remaining<0?"":"/account-workshops?issue="+encodeURIComponent(m.id)+"&edition="+m.version+"#research="+code;
  return {note,remaining,href};
}

export function researchLink(m:Material, suggestion:Suggestions|null, review:Review) {
  return researchHandoff(m,suggestion,review)?.href??"";
}

export function researchNote(m:Material, code:string) {
  const parts=code.split(".");
  if(code.length>1024 || parts.length!==5 || parts[0]!=="v1" || parts[1]!==m.digest) return null;
  const [, , mode, choices, focus]=parts;
  if(mode!=="manual" && mode!=="ai")return null;
  if(focus!=="none" && (mode!=="ai" || !Object.hasOwn(prompts,focus)))return null;
  const kept:{n:number;ai:boolean}[]=[];
  let last=0,aiCount=0;
  for(const choice of choices.split(",")){
    if(!/^[ma][1-9][0-9]*$/.test(choice))return null;
    const n=Number(choice.slice(1));
    if(n<=last || n>m.sources.length)return null;
    last=n;
    const ai=choice[0]==="a";
    if(ai && (mode!=="ai" || ++aiCount>3))return null;
    kept.push({n,ai});
  }
  const marker=`Research note · ${m.id} · Edition ${m.version}`;
  const text=renderNote(m,kept,mode==="ai",focus==="none"?null:focus as Focus,marker);
  return {code,marker,text,issue:m.id,edition:m.version};
}

export type IncomingResearch=NonNullable<ReturnType<typeof researchNote>>;

export function appendResearch(body:string,note:IncomingResearch) {
  if(body.includes("Edition SHA-256 · "+note.code.split(".")[1]))return {error:"This edition is already in your draft."};
  const next=body ? body+"\n\n"+note.text : note.text;
  const remaining=workshopLimit-next.length;
  if(remaining<0)return {error:"This would exceed 4,000 characters by "+(-remaining)+". Shorten your draft or select fewer sources."};
  return {next,remaining};
}

// An editable citation is a pointer for readers, not an attestation.
export function researchReferences(body:string) {
  return Array.from(new Set(Array.from(body.matchAll(
    /^\/challenges\/(HL-[A-Z]+-[0-9]{4})\?edition=([1-9][0-9]{0,5})#sources$/gm
  ), match=>match[0])));
}
