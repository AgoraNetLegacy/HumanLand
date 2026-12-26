import { available, reviewSignals, type IdeaInput } from "./idea-map";

type Review = {
  phase: string;
  cycleKey: string | null;
  status: string;
  evidenceIds: string[];
  challenges: { status: string; body: string }[];
};

export function summarizeFindings<T extends Review>(reviews: T[], items: IdeaInput[]) {
  // The workshop projection supplies reviews in creation order. A reopened
  // phase invalidates later reviews too, even if the phase names still match.
  const current = reviews.filter(r => r.status === "APPROVED" || r.status === "PENDING").reverse();
  const rows = current.map(review => {
    const visible = items.filter(c => available(c) && c.phase === review.phase && c.cycleKey === review.cycleKey);
    const ids = new Set(review.evidenceIds);
    const linked = visible.filter(c => ids.has(c.id));
    const { repeatedSource, unlinkedChallenges } = reviewSignals(visible, review.evidenceIds);
    const checks: string[] = [];
    if (!ids.size) checks.push("Identify supporting evidence. No contributions are linked.");
    if (linked.length < ids.size) checks.push("Recheck the evidence. A linked contribution is unavailable.");
    if (linked.some(c => c.revisions.some(r => r.kind === "CORRECTION")))
      checks.push("Check whether a correction changes the finding.");
    if (unlinkedChallenges.length) checks.push("Compare the finding with challenges outside its references.");
    if (repeatedSource) checks.push("Check for independent evidence. Several references cite the same URL.");
    return { review, checks };
  });
  const objections = current.flatMap(r => r.challenges);
  return {
    rows,
    approved: current.filter(r => r.status === "APPROVED"),
    pending: current.find(r => r.status === "PENDING"),
    open: objections.filter(c => c.status === "OPEN"),
    preserved: objections.filter(c => c.status === "PRESERVED")
  };
}
