import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import { probeLlama } from "../lib/llama-server.mjs";
import { chooseQwen, studyInstructions, reviewInstructions, formatReview } from "../lib/sentinel-patterns.mjs";
import { runForecast } from "../sentinel-trial/forecast.mjs";
import { studyHtml } from "../sentinel-trial/report.mjs";

async function compare() {
  try {
    const probe = await probeLlama();
    console.error(probe.host, probe.message);
    if (!probe.targets.length) return {status:"unavailable"};
    const target = chooseQwen(probe.targets, process.env.HUMANLAND_SENTINEL_MODEL);
    console.error("Testing", target.model, "with up to 126 local calls using only fictional counts.");
    const suites = await studyInstructions(target);
    const incomplete = suites.some(s => [s.original,s.explicit,s.examples].some(r=>r.unavailableOrInvalid));
    return {version:"triage-instructions-v1", status:incomplete?"incomplete":"complete",
      runtime:target.runtime, model:target.model, suites};
  } catch {
    console.error("Check HUMANLAND_LLAMA_PORT and choose one loaded Qwen with HUMANLAND_SENTINEL_MODEL.");
    return {status:"unavailable"};
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (new Set(args).size !== args.length || args.some(a=>!["--qwen","--json"].includes(a))) {
    throw Error("Usage: npm run sentinel:study [-- --qwen] [--json]");
  }
  const forecast = runForecast();
  const qwen = args.includes("--qwen") ? await compare() : null;
  if (qwen && qwen.status !== "complete") process.exitCode = 1;
  const report = {forecast,qwen};
  const json = JSON.stringify(report,null,2);
  if (args.includes("--json")) return console.log(json);
  const root = fileURLToPath(new URL("../.data/",import.meta.url));
  await mkdir(root,{recursive:true,mode:0o700});
  const dir = await mkdtemp(join(root,"sentinel-study-"));
  const html = join(dir,"index.html");
  await writeFile(join(dir,"results.json"), json+"\n", {flag:"wx",mode:0o600});
  await writeFile(html, studyHtml(report), {flag:"wx",mode:0o600});
  console.log("Sentinel • fictional service forecast • no changes to accounts or voting");
  console.log(forecast.total,"observations |",forecast.scenarios,"scenarios |",forecast.test.scored,"scored test windows");
  for (const [key,m] of Object.entries(forecast.test.methods)) {
    console.log(key,"| caught",m.hits,"| missed",m.misses,"| false alarms",m.falseAlarms);
  }
  console.log("Qwen",qwen?.status??"skipped");
  for (const s of qwen?.suites??[]) {
    for (const arm of ["original","explicit","examples"]) {
      const r = s[arm];
      console.log(s.suite,arm,"| matched",r.matched+"/"+r.cases,"| missed outages",r.missedOutage,
        "| missed reviews",r.missedReview,"| extra reviews",r.falseEscalations,"| missing",r.unavailableOrInvalid);
    }
  }
  if (qwen?.suites) console.log(formatReview(reviewInstructions(qwen)));
  console.log("Open the local report",pathToFileURL(html).href);
}
await main();
