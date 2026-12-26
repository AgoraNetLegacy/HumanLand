import { replay, replayBrief } from "../sentinel-trial/replay.mjs";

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

const b=replayBrief();
console.log("\nSeparate recorded comparison • 15 cases • host-reported median times");
for (const [label,result,ms] of [["Raw with examples",b.raw,804],["Computed evidence",b.computed,392]]){
  console.log(label,"| matched",result.matched+"/"+b.cases,"| missed/extra outages",result.missedOutages+"/"+result.extraOutages,
    "| missed/extra reviews",result.missedReviews+"/"+result.extraReviews,"| median ms",ms);
}
console.log("Corrected",b.corrected.length,"| regressed",b.regressed.length,"| both wrong",b.bothWrong.join(", "));
console.log("Policy checks",b.rules.matched+"/"+b.cases,"• measures agreement on fictional cases only");
