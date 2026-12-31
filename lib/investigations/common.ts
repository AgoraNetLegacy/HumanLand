import type {IdeaInput} from "../idea-map";

// Only compare revealed primary turns. Revisions require a fresh reading.
export function revealedGoals(items: readonly IdeaInput[],cycle:string) {
  return items.filter(c=>c.phase==="Define the problem" && c.cycleKey===cycle &&
    c.kind==="PRIMARY" && c.shared && c.canView===true && !c.restricted &&
    !c.revisions.some(r=>r.kind==="CORRECTION"));
}
