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

// Human review criteria, from the first-principles workshop plan.
// The text guides judgment; it is not an automatic gate or fact-check.
export const PHASE_CRITERIA: Record<typeof PHASES[number], readonly string[]> = {
  "Define the problem": ["A bounded question and the people affected", "A measurable definition of success"],
  "Establish evidence": ["Sources or firsthand observations with clear context", "Disputed claims and gaps in knowledge"],
  "Trace causes": ["A plausible underlying explanation", "An alternative explanation or an explicit gap", "Evidence that could distinguish the explanations"],
  "Challenge assumptions": ["A strong objection and perspectives that may be missing", "Remaining uncertainty and which assumptions were accepted"],
  "Propose changes": ["Options tied to causes, not just symptoms", "Responsible actors, dependencies, costs and side effects"],
  "Evaluate": ["Comparison using consistent criteria", "A small test and conditions for revising or stopping it"],
  "Publish & revisit": ["Reviewed finding and unresolved dissent", "A next step, responsible party and review date"]
};
