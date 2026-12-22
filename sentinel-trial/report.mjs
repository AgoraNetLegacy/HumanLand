import {reviewInstructions} from "../lib/sentinel-patterns.mjs";
const escape = value => String(value ?? "–").replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const pct = n => n == null ? "–" : (n*100).toFixed(1)+"%";
function table(headers, rows) {
  return '<div class="scroll"><table><thead><tr>' +
    headers.map(h=>"<th scope=col>"+escape(h)+"</th>").join("") +
    "</tr></thead><tbody>" + rows.map(([name,...values])=>"<tr><th scope=row>"+escape(name)+"</th>"+
      values.map(v=>"<td>"+escape(v)+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
}
const names = {logistic:"Trained forecast", persistence:"Repeat current condition",
  triage:"Use current triage", noWarnings:"Never warn", expiryFallback:"Expiry fallback"};
const stats = m => [m.hits,m.misses,m.falseAlarms,pct(m.precision),pct(m.recall)];
const columns = ["Caught","Missed","False alarms","Precision","Recall"];

function qwenSection(qwen) {
  if (!qwen) return "<p>Qwen was skipped. The forecast runs independently. For a paired local comparison use <code>npm run sentinel:study -- --qwen</code> with llama.cpp.</p>";
  if (!qwen.suites) return "<p>The local model was unavailable. No model score was recorded.</p>";
  const {totals,outages,reviews} = reviewInstructions(qwen);
  const overview = table(["All cases","Matched","Missed outages","Extra outages","Missed reviews","Extra reviews","Missing"],
    totals.map(r=>[r.arm,r.matched+"/"+r.cases,r.missedOutage+"/"+outages,r.extraOutages,
      r.missedReview+"/"+reviews,r.falseEscalations,r.unavailableOrInvalid]));
  const blocks = qwen.suites.map(s => {
    const rows = ["original","explicit","examples"].map(key=>{
      const r = s[key];
      return [key, r.matched+"/"+r.cases, r.unavailableOrInvalid, r.skipped, r.missedOutage+"/"+r.extraOutages,
        r.missedReview+"/"+r.falseEscalations, (r.p50Ms??"–")+"/"+(r.p95Ms??"–")];
    });
    const diffs = s.original.results.flatMap(({name,expected},i)=>{
      const answers = [s.original,s.explicit,s.examples].map(a=>a.results[i]);
      if (answers.every(a=>a.actual===expected)) return [];
      return [[name, expected, ...answers.map(a=>a.actual??(a.skipped?"skipped":"invalid"))]];
    });
    return "<h3>"+escape(s.suite)+" cases</h3>"+table(["Instructions","Matched","Missing","Skipped","Outages −/+","Reviews −/+","p50/p95 ms"],rows) +
      (diffs.length ? "<details><summary>Inspect "+diffs.length+" cases with errors</summary>"+
       table(["Case","Expected","Original","Explicit","Examples"],diffs)+"</details>" : "");
  });
  return "<p>"+escape(qwen.model)+" · "+escape(qwen.version)+". Counts measure agreement with written service rules. Each −/+ pair shows missed and extra flags. Missing includes skipped calls. Timing uses attempted calls.</p>"+overview+blocks.join("");
}

const reportHeader = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>HumanLand · Sentinel study</title><style>
*{box-sizing:border-box}body{margin:0;background:#f3f8f6;color:#193b35;font:16px/1.55 system-ui,sans-serif}
main{max-width:1040px;margin:auto;padding:32px 20px}header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
b{color:#12604c}header span{background:#d8f4e6;padding:6px 12px;border-radius:20px;font-size:13px}
h1{font-size:clamp(28px,5vw,46px);line-height:1.1;max-width:800px;letter-spacing:-.035em}
h2{margin:0 0 14px;font-size:23px}h3{text-transform:capitalize}p{max-width:78ch}
section,article{background:white;border:1px solid #d5e4dd;border-radius:16px;padding:clamp(14px,3vw,26px);margin-top:18px}
aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:12px}
article{color:#506760;font-size:14px}strong{display:block;color:#104d3a;font-size:30px;font-variant-numeric:tabular-nums}
.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
td,th{padding:11px 9px;text-align:right;border-bottom:1px solid #e3ede9}th:first-child{text-align:left}
thead{background:#ebf5f1}summary{cursor:pointer;font-weight:600;padding:12px 0;color:#11634b}
.note{padding:15px;border-left:4px solid #b77914;background:#fff8e7;color:#593e0e}
footer{padding-top:26px;color:#48655b;font-size:13px;overflow-wrap:anywhere}code{overflow-wrap:anywhere}
@media print{section{break-inside:avoid}.scroll{overflow:visible}table{font-size:10px}th,td{padding:4px}}
</style></head><body><main><header><b>HumanLand / Sentinel</b><span>Offline study · Fictional activity</span></header>
`;

export function studyHtml({forecast:r, qwen}) {
  const a = r.test, m = a.methods.logistic, s = r.sizes.test;
  const cards = [["Scored minutes",a.scored],["Disruption windows",a.positives],["Caught",m.hits],["Missed",m.misses]];
  return `${reportHeader}<h1>Will people keep having trouble completing actions?</h1>
<p>The forecast looks at five minutes of counts. It predicts disruption in both coming minutes. Each must have at least eight failed attempts and at least as many failures as completions.</p>
<aside>${cards.map(([label,value])=>"<article>"+escape(label)+"<strong>"+escape(value)+"</strong></article>").join("")}</aside>
<section><h2>What the forecast caught</h2>
${table(["Method",...columns],Object.entries(a.methods).map(([k,v])=>[names[k],...stats(v)]))}
<p>Precision is the share of warnings that proved correct. Recall is the share of disruptions caught. Current triage addresses present conditions. Its row shows what happens if reused for prediction.</p>
<p class="note">When the latest minute fell below the disruption threshold, the trained forecast caught ${a.onset.predicted} of ${a.onset.positives} upcoming disruptions. Keep it offline. No score changes participation or identifies bots.</p></section>
<section><h2>Who might be overlooked?</h2>
${table(["Scenario","Scored",...columns],Object.entries(r.byFamily).map(([k,v])=>[k.replaceAll("-"," "),v.scored,...stats(v.methods.logistic)]))}
<p>Identical automated and ordinary successes are indistinguishable. So are broken invitations and uninvited demand. Each pair contributes one series to the comparison. A dash indicates an undefined rate.</p>
<details><summary>Population split and exclusions</summary>
${table(["Split","Generated","Paired copies","Gaps","Overlap","Usable"],Object.entries(r.sizes).map(([k,v])=>[k,v.generated,v.paired,v.incomplete,v.overlap,v.usable]))}
<p>The model abstained on ${s.incomplete} incomplete test windows, including ${s.unobservedPositives} disruptions. Exact overlaps with earlier splits were excluded. Adjacent minutes are correlated. These are simulated observations, not independent participants.</p>
${table(["Test population","Scored",...columns],Object.entries(r.byCohort).map(([k,v])=>[k,v.scored,...stats(v.methods.logistic)]))}
</details></section>
<section><h2>What if expirations trigger a warning?</h2>
<p>In this follow-up, the fallback also warns when a disrupted minute has eight or more expirations. The table compares missed disruptions and false alarms in four additional 2,000-minute exercises.</p>
${table(["Conditions","Model misses","Fallback misses","Model false alarms","Fallback false alarms"],Object.entries(r.stressTest).map(([k,{methods:v}])=>[k.replaceAll("-"," "),v.logistic.misses,v.expiryFallback.misses,v.logistic.falseAlarms,v.expiryFallback.falseAlarms]))}
<p>Check accessibility and slow connections directly. A short burst may be over by the time a warning arrives.</p></section>
<section><h2>Qwen instruction comparison</h2>${qwenSection(qwen)}</section>
<footer>${escape(r.version)} · Seed ${r.seed} · Validation threshold ${r.validation.threshold} · Data SHA-256 ${escape(r.dataSha256)}</footer></main></body></html>`;
}

export function blindHtml({version,sha256,all,distinct,pairs,capacity:c,rows,inference}) {
  const scores=[];
  for(const [name,s] of [["All",all],["Distinct",distinct]]) {
    for(const [engine,m] of [["Rules",s.rules],["Qwen",s.model]]){
      if(m)scores.push([name+" · "+engine,m.matched+"/"+m.cases,pct(m.matched/m.cases),m.missing,
        m.missedOutages+"/"+m.extraOutages,m.missedReviews+"/"+m.extraReviews]);
    }
  }
  const details=rows.filter(r=>r.expected!==r.rules||(inference&&r.expected!==r.model));
  const groupRows=Object.entries(all.rules.byFamily).sort(([a],[b])=>a.localeCompare(b)).map(([family,r])=>{
    const m=all.model?.byFamily[family];
    return [family.replaceAll("-"," "),r.cases,r.matched,m?.matched,m?.missing];
  });
  const h=all.comparison;
  const modelNotes=inference?
    "<p>Out of "+h.compared+" valid comparisons Qwen corrected "+h.corrected+" rule errors and disagreed with "+h.regressed+" correct rule decisions. "+
    "Median and p95 times for attempted calls were "+inference.medianMs+" and "+inference.p95Ms+" ms. Skipped calls count as missing.</p>":
    "<p>Rules only. No model calls were made.</p>";
  const wrong=details.map(r=>[r.family+" "+(r.index+1),r.expected,r.rules,r.model??(r.skipped?"skipped":"missing")]);
  return reportHeader+"<h1>Can Sentinel distinguish a crowd from automation?</h1>"+
    "<p class='note'>Identical activity can have different causes. The scores measure agreement with service policy. They cannot establish who is human.</p>"+
    "<section><h2>Blinded service decisions</h2>"+
    table(["Sample","Matched","Agreement","Missing","Outages −/+","Reviews −/+"],scores)+modelNotes+
    "<p>Each −/+ pair counts missed and extra flags. The distinct sample counts only the first occurrence of each model input.</p></section>"+
    "<section><h2>When two causes look the same</h2><p>"+pairs.total+
    " pairs have identical counts, including ordinary meetings and scripted completions. "+
    (inference?"Qwen returned the same answer on "+pairs.same+" pairs, different answers on "+pairs.different+" and incomplete results on "+pairs.unavailable+". ":"")+
    "Differences on a pair indicate inconsistent answers.</p></section>"+
    "<section><h2>Who was turned away?</h2><p>In "+c.successfulDespiteRefusals+" of "+c.pairs+
    " simulated overloads the accepted activity looked healthy. The request budgets exposed refusals in "+c.alerts+
    " cases, with "+c.falseAlerts+" false warnings in the matching full workshops. Only the simulator knows the exact refusal count.</p></section>"+
    "<section><h2>Results by scenario</h2>"+table(["Scenario","Cases","Rules matched","Qwen matched","Missing"],groupRows)+
    (wrong.length?"<details><summary>Inspect "+wrong.length+" mismatches or missing answers</summary>"+
      table(["Case","Expected","Rules","Qwen"],wrong)+"</details>":"")+
    "</section><footer>"+escape(version)+" · Fixture SHA-256 "+escape(sha256)+"</footer></main></body></html>";
}
