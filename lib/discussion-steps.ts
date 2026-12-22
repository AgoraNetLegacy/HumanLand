// The order is shared by the discussion engine and its interfaces.
export const PHASES = ["Define the problem","Establish evidence","Trace causes","Challenge assumptions","Propose changes","Evaluate","Publish & revisit"] as const;
export const PHASE_OBJECTIVES: Record<typeof PHASES[number], string> = {
  "Define the problem": "Agree on the problem and what success would mean.",
  "Establish evidence": "Separate documented observations from claims and identify missing evidence.",
  "Trace causes": "Identify underlying causes rather than only treating symptoms.",
  "Challenge assumptions": "Test explanations, seek counterexamples and preserve unresolved disagreements.",
  "Propose changes": "Develop changes that address the identified causes.",
  "Evaluate": "Consider tradeoffs, feasibility, consequences and ways to test proposals.",
  "Publish & revisit": "Review the findings, preserve dissent and agree on a next step."
};
