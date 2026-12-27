import type {RentInputs} from "./housing";

export const fields = [
  {key: "rent", label: "Monthly rent", unit: "CAD", max: 100000},
  {key: "wage", label: "Hourly pay per person", unit: "CAD", max: 10000},
  {key: "hours", label: "Hours per person each week", unit: "hours", max: 168},
  {key: "weeks", label: "Paid weeks per year", unit: "weeks", max: 52},
  {key: "percent", label: "Share of pay to compare", unit: "%", max: 100},
] as const;

export type RentDraft = Record<keyof RentInputs, string>;

export function startingValues(inputs: RentInputs): RentDraft {
  return {
    rent: String(inputs.rent), wage: String(inputs.wage), hours: String(inputs.hours),
    weeks: String(inputs.weeks), percent: String(inputs.percent),
  };
}

export function calculate(draft: RentDraft) {
  const errors: Partial<RentDraft> = {};
  const inputs = {} as RentInputs;
  for (const {key, max} of fields) {
    const text = draft[key]?.trim();
    const pattern = key === "weeks" ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
    if (!text || !pattern.test(text) || Number(text) > max) {
      errors[key] = "Use " + (key === "weeks" ? "whole weeks" : "a number with up to two decimal places")
        + " from 0 to " + max + ".";
    } else {
      inputs[key] = Number(text);
    }
  }
  if (Object.keys(errors).length) return {errors, result: null};

  // Preserve hundredths for each input. Subtract in common annual units before
  // division so that no rounded intermediate result affects the gap.
  const scale = (n: number) => BigInt(Math.round(n * 100));
  const annualScale = 100n * 100n; // cents per hour × hundredths of an hour
  const monthlyScale = annualScale * 10000n * 12n; // hundredths of a percent, 12 months
  const annualUnits = 2n * scale(inputs.wage) * scale(inputs.hours) * BigInt(inputs.weeks);
  const benchmarkUnits = annualUnits * scale(inputs.percent);
  const rentUnits = scale(inputs.rent) * (monthlyScale / 100n);
  const annual = Number(annualUnits) / Number(annualScale);
  const monthly = annual / 12;
  return {errors, result: {
    inputs, annual, monthly,
    benchmark: Number(benchmarkUnits) / Number(monthlyScale),
    gap: Number(rentUnits - benchmarkUnits) / Number(monthlyScale),
    share: monthly === 0 ? null : inputs.rent * 100 / monthly,
  }};
}
