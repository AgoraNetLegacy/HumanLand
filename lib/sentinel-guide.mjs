// Operator guidance. Only deterministic observations select these fixed texts.
// No model output, participant input or action executor belongs here.
const advice = Object.freeze({
  PROVIDER_INCIDENT:"Check provider availability and configuration first. Review affected voting and participation deadlines.",
  INSUFFICIENT:"Check measurement coverage and wait for more completed observations.",
  REVIEW_FAILURES:"Reproduce the failing flow with a fictional participant. Check invitations, accessibility and client versions.",
  SUCCESSFUL_SURGE:"Watch capacity and completion counts. Successful requests cannot establish who made them.",
  AMBIGUOUS:"Compare the next complete minutes. Check latency, retries and expirations before escalating."
});

export function operatorGuide({triage, groups, windows}) {
  const steps = [advice[triage.assessment]];
  if (triage.flags.includes("INCOMPLETE")) steps.push("Verify counter delivery before estimating impact.");
  const limitRefusalObserved = groups.some(g => g.rejectionObservedBuckets > 0);
  if (limitRefusalObserved) {
    const warning = "A request limit refused traffic. Check whether legitimate participants can still finish a turn or appeal.";
    // Successful admitted actions do not mean everyone got through.
    if (triage.assessment === "SUCCESSFUL_SURGE") steps.unshift(warning);
    else steps.push(warning);
  }
  const recent = windows.slice(0, 2);
  const total = key => recent.reduce((n,w) => n + w[key], 0);
  if (triage.flags.includes("RETRIES")) {
    steps.push("Check connection delays and repeated receipts. "+total("retry")+" retries were counted across the latest two minutes.");
  }
  if (triage.flags.includes("EXPIRATIONS")) steps.push("Test the time allowed for a checkpoint over a slow connection. "+total("expired")+" expirations were counted across the latest two minutes.");
  if (total("cooldown") >= 8) steps.push("Check that waiting instructions and the retry timer work with assistive technology.");
  return {authority:"operator-review-only", limitRefusalObserved, steps};
}
