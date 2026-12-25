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
export type Suggestions = {sources:number[]; focus:Focus};
export type Decision = "keep"|"reject";
export type Review = {decisions: Record<number,Decision>; focus?: Decision; checked:boolean};

function exact(value:unknown, keys:string[]): value is Record<string,unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k));
}

export function selections(raw:unknown, count:number): Suggestions {
  if (!exact(raw, ["sources","focus"]) || !Array.isArray(raw.sources) ||
      !raw.sources.length || raw.sources.length > 3 ||
      new Set(raw.sources).size !== raw.sources.length ||
      raw.sources.some(n => !Number.isSafeInteger(n) || n < 1 || n > count) ||
      typeof raw.focus !== "string" || !Object.hasOwn(prompts,raw.focus))
    throw Error("Unknown source, duplicate selection or unsupported suggestion.");
  return {sources:[...raw.sources],focus:raw.focus as Focus};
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
  const citations = m.sources.flatMap((s,i) => {
    const n = i+1;
    if (review.decisions[n] !== "keep") return [];
    const origin = selected?.sources.includes(n) ? "AI suggestion retained by reviewer" : "Reviewer selection";
    return [[`[S${n}] ${s.title} · ${s.date} · ${origin}`, s.finding,
      "Method · "+s.method, "Limit · "+s.limit].join("\n")];
  });
  if (!citations.length) return "";
  const latest = m.sources.at(-1)!;
  return [
    "HumanLand · Fictional research draft · Unpublished",
    m.id+" · Edition "+m.version+" · "+m.question,
    selected ? "Local Qwen suggestions imported · Origin self-reported, not authenticated" : "Manual review · No AI suggestions imported",
    "Edition context · "+m.reason+"\n"+latest.title+" · "+latest.date+"\n"+latest.finding+"\nLimit · "+latest.limit,
    ...citations,
    "Assumption to test · "+m.assumption,
    ...(selected && review.focus === "keep" ? ["AI-selected review question · "+prompts[selected.focus]] : []),
    "Unresolved disagreement · "+m.dissent,
    "/challenges/"+m.id+"?edition="+m.version+"#sources",
    "Edition SHA-256 · "+m.digest
  ].join("\n\n");
}
