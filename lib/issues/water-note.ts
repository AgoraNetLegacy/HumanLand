import type {Edition} from "./catalogue";

export function waterEvidence(map: Edition, walk: Edition) {
  const before = map.measure, after = walk.measure;
  if (map.version !== 5 || walk.version !== 6 || !before || !after ||
      before.observed === null || after.observed === null ||
      before.target !== after.target || before.total !== after.total ||
      before.unit !== after.unit || after.observed >= before.observed ||
      before.observed >= before.target) return null;
  return {
    mapped: before.observed, audited: after.observed, target: before.target,
    total: before.total, lost: before.observed - after.observed,
    mapSource: map.source.title, auditSource: walk.source.title,
    dissent: walk.dissent, limit: walk.source.limit
  };
}

export type WaterEvidence = NonNullable<ReturnType<typeof waterEvidence>>;

export function gateResult(e: WaterEvidence, restored: number) {
  if (!Number.isInteger(restored) || restored < 0 || restored > e.lost)
    throw new RangeError("Choose a number of routes ruled out by the audit.");
  const reached = e.audited + restored;
  return {reached, short: e.target - reached};
}

export function waterNote(e: WaterEvidence, restored: number, question: string) {
  const {reached, short} = gateResult(e, restored);
  if (!question.trim() || question.length > 400) return "";
  return [
    "Alder Bay · Fictional discussion draft · HL-WATER-0001",
    "",
    "What changed",
    `Edition 5 · ${e.mapSource} · ${e.mapped} of ${e.total} homes qualified on the map.`,
    `Edition 6 · ${e.auditSource} · A locked gate ruled out ${e.lost} routes. ${e.audited} homes qualified.`,
    `The target stayed at ${e.target}. The shortfall grew from ${e.target - e.mapped} to ${e.target - e.audited} homes.`,
    "",
    "What if the gate opened? (Hypothesis only)",
    `If ${restored} of the ${e.lost} routes qualified again, ${reached} homes would qualify, ${short} short of the target.`,
    "",
    "Unresolved objection",
    e.dissent,
    e.limit,
    "",
    "My next question",
    question.trim(),
    "",
    "Compare the evidence in the local demo",
    "/challenges/HL-WATER-0001?edition=6&compare=5#comparison"
  ].join("\n");
}
