import { ideaThreads, type IdeaInput } from "./idea-map";
import { branches } from "./reasoning";

export function discussionOverview(items: readonly IdeaInput[], phase: string, cycleKey: string) {
  const threads = ideaThreads(items.filter(c => c.phase === phase && c.cycleKey === cycleKey));
  const groups = threads.flatMap(t => [t.idea, ...t.responses]);
  const lanes: Record<"unanswered" | "sources" | "challenges" | "assumptions", IdeaInput[]> = {
    unanswered: [], sources: [], challenges: [], assumptions: []
  };
  for (const {idea, responses} of threads) {
    if (idea.first.kind === "PRIMARY" && !responses.length) lanes.unanswered.push(idea.first);
  }
  for (const group of groups) {
    const roles = branches(group);
    // Link to the original carrying the relevant citation, even inside a group.
    const cited = group.originals.find(c => c.sourceUrl);
    if (cited) lanes.sources.push(cited);
    if (roles.includes("Challenges")) {
      lanes.challenges.push(group.originals.find(c => c.sourceRole === "DISPUTES") ?? group.first);
    }
    if (roles.includes("Assumptions") || roles.includes("Hypotheses")) lanes.assumptions.push(group.first);
  }
  return {total: groups.length, lanes};
}
