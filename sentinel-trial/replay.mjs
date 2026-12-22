import { patternCases, boundaryCases, transferCases, briefCases } from "../lib/sentinel-patterns.mjs";
import { assessOutcomes } from "../lib/sentinel-outcomes.mjs";
import { hostAnswers } from "./qwen-v1.mjs";

const P="PROVIDER_INCIDENT", R="REVIEW_FAILURES";

function score(rows, key) {
  const tally = {matched:0, missedOutages:0, extraOutages:0, missedReviews:0, extraReviews:0, abstentions:0};
  const byLabel = {};
  for (const row of rows) {
    const answer = row[key], expected = row.expected;
    const cell = byLabel[expected] ??= {matched:0, total:0};
    cell.total++;
    if (answer === expected) {
      tally.matched++;
      cell.matched++;
    } else {
      if (answer === null) tally.abstentions++;
      if (expected === P) tally.missedOutages++;
      if (answer === P) tally.extraOutages++;
      if (expected === R) tally.missedReviews++;
      if (answer === R) tally.extraReviews++;
    }
  }
  return {...tally,byLabel};
}

// Reconstruct only label agreement. Never substitute rule results for a
// model response. Expected answers are for scoring, never for decisions.
export function replay() {
  const cases = [...patternCases(),...boundaryCases(),...transferCases()];
  if (new Set(cases.map(c=>c.name)).size !== cases.length ||
      Object.keys(hostAnswers).length !== cases.length) throw Error("Fixture set changed");
  const rows = cases.map(({name,windows,expected})=>{
    const votes=hostAnswers[name];
    if (votes?.length!==3) throw Error("Missing host answers");
    const [original,explicit,examples]=votes;
    const majority=votes.find((v,i)=>votes.indexOf(v)!==i)??null;
    const rules=assessOutcomes(windows).assessment;
    // Counterfactual only. Let code take priority for an observed outage
    // or sustained failures and leave every other examples prediction alone.
    const priority=rules===P||rules===R?rules:examples;
    return {name,expected,original,explicit,examples,majority,priority,rules};
  });
  const unanimous=rows.filter(r=>r.original===r.explicit&&r.explicit===r.examples);
  const missedByAll=rows.filter(r=>![r.original,r.explicit,r.examples].includes(r.expected));
  const keys=["original","explicit","examples","majority","priority","rules"];
  return {cases:rows.length,unanimous:unanimous.length,
    unanimousErrors:unanimous.filter(r=>r.original!==r.expected).map(r=>r.name),
    missedByAll:missedByAll.map(r=>r.name),
    scores:Object.fromEntries(keys.map(k=>[k,score(rows,k)]))};
}

// The host printed seven disagreements and reported no missing calls.
// Both columns in the eight other rows matched the frozen v1 expectations.
// Keep this study separate from the 42 cases that informed its design.
export function replayBrief() {
  const A="AMBIGUOUS", I="INSUFFICIENT", S="SUCCESSFUL_SURGE";
  const answers={
    "outage-and-scope":[P,P],
    "paired-retries":[S,S],
    "minimum-activity":[S,I],
    "distant-freshness":[R,R],
    "at-failure-ceiling":[S,S],
    "split-plus-old-outage":[R,A],
    "minor-loss-and-outage":[P,P],
    "nearly-sustained":[R,I],
    "spaced-checks":[A,R],
    "recovery-under-retry-limit":[S,S],
    "cross-channel-only":[R,A],
    "loss-with-persistence":[I,I],
    "prior-outage-and-expiry":[P,P],
    "large-healthy-mix":[S,S],
    "admission-amid-demand":[I,R]
  };
  const rows=briefCases().map(({name,expected,windows})=>{
    const [raw,computed]=answers[name];
    return {name,expected,raw,computed,rules:assessOutcomes(windows).assessment};
  });
  if (new Set(rows.map(r=>r.name)).size!==Object.keys(answers).length) throw Error("Brief fixtures changed");
  return {cases:rows.length,raw:score(rows,"raw"),computed:score(rows,"computed"),rules:score(rows,"rules"),
    corrected:rows.filter(r=>r.raw!==r.expected&&r.computed===r.expected).map(r=>r.name),
    regressed:rows.filter(r=>r.raw===r.expected&&r.computed!==r.expected).map(r=>r.name),
    bothWrong:rows.filter(r=>r.raw!==r.expected&&r.computed!==r.expected).map(r=>r.name)};
}
