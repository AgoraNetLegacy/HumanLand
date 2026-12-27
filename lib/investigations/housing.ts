// Server-side editorial material. This namespace never enters the pinned issue
// catalogue, Qwen's context, a participant finding or a workshop template.
export const rentId = "metro-vancouver-rent";

export type RentInputs = {
  wage: number;
  hours: number;
  weeks: number;
  rent: number;
  percent: number;
};

export type RentEdition = {
  id: typeof rentId;
  edition: number;
  kind: "fixture" | "investigation";
  state: "draft" | "review" | "sample" | "approved" | "withdrawn";
  place: string;
  currency: "CAD";
  period: string;
  question: string;
  household: string;
  assumptions: RentInputs;
  source: {
    title: string;
    publisher: string;
    date: string;
    method: string;
    rights: string;
    conflicts: string;
    limitation: string;
  };
  alternative: string;
  challenge: string;
  missing: string;
  reviewer: string | null;
  nextReview: string | null;
};

export const rentExample: RentEdition = {
  id: rentId, edition: 1, kind: "fixture", state: "sample",
  place: "Metro Vancouver", currency: "CAD", period: "One fictional year",
  question: "Can two full-time jobs cover the rent?",
  household: "Two people earning the same wage, sharing a two-bedroom home.",
  assumptions: {wage: 20, hours: 40, weeks: 52, rent: 2450, percent: 30},
  source: {
    title: "Two earners and a two-bedroom home",
    publisher: "HumanLand editorial exercise",
    date: "2026-12-27",
    method: "We invented one household and one rent to test the arithmetic. All five inputs come from this single example.",
    rights: "Original HumanLand sample, included with the open-source demo.",
    conflicts: "The team that built the tool chose the figures.",
    limitation: "No listings, wages or households were surveyed. These figures cannot tell us how many homes are available or what people in this region earn.",
  },
  alternative: "A household with high travel costs may have less left over even when the rent is lower.",
  challenge: "Is a share of gross pay the right way to compare homes? Try changing the hours or the benchmark.",
  missing: "What would a new tenant actually pay? Look for a measure of rent when a unit changes tenants, separate from the average across occupied units.",
  reviewer: null, nextReview: null,
};

// The allowlist is intentionally limited to a local fictional exercise.
// Even an entry marked approved cannot open a real-data route in this build.
export function readSample(id: string, edition: string, entries: readonly RentEdition[] = [rentExample]) {
  if (id !== rentId || edition !== "1") return;
  const matches = entries.filter(entry => entry.id === id && String(entry.edition) === edition);
  if (matches.length !== 1) return;
  const entry = matches[0];
  if (entry.kind === "fixture" && entry.state === "sample") return entry;
}

export function sampleCard() {
  const sample = readSample(rentId, "1");
  if (!sample) return;
  const href = "/investigations/"+sample.id+"/"+sample.edition;
  return {
    topic: "Housing",
    question: sample.question,
    prompt: "Try a two-bedroom example in Metro Vancouver. Change the rent or hours worked to see how the gap changes.",
    reason: "You can check every figure yourself, then ask what a real comparison would need.",
    action: "Check the numbers",
    href, source: href+"#sources",
  };
}
