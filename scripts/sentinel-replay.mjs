import { replay } from "../sentinel-trial/replay.mjs";

const r=replay();
console.log("Recorded v1 Qwen decisions • synthetic service policy • no inference");
for (const [key,s] of Object.entries(r.scores)) {
  console.log(key,"| matched",s.matched+"/"+r.cases,"| missed/extra outages",s.missedOutages+"/"+s.extraOutages,
    "| missed/extra reviews",s.missedReviews+"/"+s.extraReviews,"| abstentions",s.abstentions);
}
console.log("Examples by expected label");
for(const [label,s] of Object.entries(r.scores.examples.byLabel))console.log(label,s.matched+"/"+s.total);
console.log("Wrong despite unanimous agreement",r.unanimousErrors.length+"/"+r.unanimous,r.unanimousErrors.join(", "));
console.log("Missed by every prompt",r.missedByAll.length+"/"+r.cases,r.missedByAll.join(", "));
console.log("Majority abstains on three-way ties. Priority uses rules for provider incidents and sustained reviews, then recorded examples answers. Only the first three rows measure Qwen alone.");
