import { createHash } from "node:crypto";
import { assessOutcomes, cleanWindows, events } from "../lib/sentinel-outcomes.mjs";
import { counts, disrupted, observations, stressWindows, populationSize, families, minutesPerScenario } from "./populations.mjs";

const featureNames = ["intercept", "blocked", "share", "volume", "provider", "previousBlocked",
  "previousShare", "olderShare", "recentChange", "retries", "expired"];
const scale = n => Math.min(1, Math.log1p(n) / 4);
const share = ({completed, blocked}) => blocked / Math.max(1, completed + blocked);

// Only five observable minutes can reach either predictor. Incomplete windows
// are counted separately, including any actual disruptions during abstentions.
export function predictors(input) {
  const windows = cleanWindows(input);
  if (windows.length !== 5 || windows.some(w => w.sampleLoss || Object.values(w).includes(10000))) return null;
  const [now, last, ...older] = windows.map(counts);
  const latest = windows[0];
  const {assessment} = assessOutcomes(windows);
  return {
    triage:["PROVIDER_INCIDENT", "REVIEW_FAILURES"].includes(assessment),
    persistence:disrupted(latest),
    x:[1, scale(now.blocked), share(now), scale(now.blocked + now.completed),
      scale(latest.providerUnavailable), scale(last.blocked), share(last),
      older.reduce((n,w) => n + share(w), 0) / older.length,
      share(now) - share(last), scale(latest.retry), scale(latest.expired)]
  };
}

function probability(weights, x) {
  let z = 0;
  for (let i = 0; i < weights.length; i++) z += weights[i] * x[i];
  return 1 / (1 + Math.exp(-z));
}

// Deterministic full-batch gradient descent. Only the train split reaches fit.
function fit(rows) {
  const weights = featureNames.map(() => 0);
  for (let epoch = 0; epoch < 120; epoch++) {
    const gradient = weights.map(() => 0);
    for (const {x,y} of rows) {
      const error = probability(weights, x) - y;
      for (let i = 0; i < weights.length; i++) gradient[i] += error * x[i];
    }
    for (let i = 0; i < weights.length; i++) {
      weights[i] -= 2 * (gradient[i] / rows.length + (i ? .001 * weights[i] : 0));
    }
  }
  return weights;
}

const blank = () => ({hits:0, falseAlarms:0, misses:0, correctQuiet:0});
const divide = (a,b) => b ? a / b : null;
function record(m, predicted, actual) {
  if (actual) m[predicted ? "hits" : "misses"]++;
  else m[predicted ? "falseAlarms" : "correctQuiet"]++;
}
export function metrics(m) {
  const {hits, falseAlarms, misses, correctQuiet} = m;
  return {...m, precision:divide(hits,hits+falseAlarms), recall:divide(hits,hits+misses),
    falseAlarmRate:divide(falseAlarms,correctQuiet+falseAlarms), f1:divide(2*hits,2*hits+falseAlarms+misses)};
}
function selectThreshold(rows, weights) {
  const labeled = rows.map(({x,y}) => ({score:probability(weights,x),y}));
  let best = null;
  // Higher threshold wins ties. F1 is an experimental objective, not a safety gate.
  for (let n = 99; n > 0; n--) {
    const m = blank();
    for (const {score,y} of labeled) record(m, score >= n/100, y);
    const result = metrics(m);
    if (result.f1 !== null && (!best || result.f1 > best.f1)) best = {threshold:n/100,...result};
  }
  if (!best) throw Error("Validation set requires positive examples");
  return best;
}
function score(rows, weights, threshold, stress = false) {
  const methods = {noWarnings:blank(), triage:blank(), persistence:blank(), logistic:blank()};
  if (stress) methods.expiryFallback = blank();
  const onset = {positives:0, predicted:0};
  for (const row of rows) {
    const warning = probability(weights, row.x) >= threshold;
    record(methods.noWarnings, false, row.y);
    record(methods.triage, row.triage, row.y);
    record(methods.persistence, row.persistence, row.y);
    record(methods.logistic, warning, row.y);
    if (stress) record(methods.expiryFallback, warning || (row.persistence && row.expired >= 8), row.y);
    if (!row.persistence && row.y) {
      onset.positives++;
      if (warning) onset.predicted++;
    }
  }
  return {scored:rows.length, positives:methods.logistic.hits+methods.logistic.misses, onset,
    methods:Object.fromEntries(Object.entries(methods).map(([name,m]) => [name, metrics(m)]))};
}

export function runForecast(seed = 20261222) {
  const splits = {};
  const seen = new Map();
  const fingerprint = createHash("sha256");
  for (const {cohort,split,family,paired,windows,futureDisruption} of observations(seed)) {
    const group = splits[split] ??= {generated:0,paired:0,incomplete:0,unobservedPositives:0,overlap:0,rows:[]};
    group.generated++;
    const key = windows.map(w => events.map(e => w[e]).join(",")).join("|");
    fingerprint.update(key + " " + Number(futureDisruption) + "\n");
    if (paired) { group.paired++; continue; }
    const features = predictors(windows);
    if (!features) {
      group.incomplete++;
      if (futureDisruption) group.unobservedPositives++;
      continue;
    }
    if (seen.has(key) && seen.get(key) !== split) { group.overlap++; continue; }
    seen.set(key,split);
    group.rows.push({...features, y:Number(futureDisruption), family, cohort});
  }
  const weights = fit(splits.train.rows);
  const validation = selectThreshold(splits.validation.rows, weights);
  const test = splits.test.rows;
  const evaluate = rows => score(rows, weights, validation.threshold);
  const by = key => Object.fromEntries([...new Set(test.map(row => row[key]))]
    .map(name => [name, evaluate(test.filter(row => row[key] === name))]));
  const sizes = Object.fromEntries(Object.entries(splits).map(([name, {rows,...stats}]) =>
    [name, {...stats, usable:rows.length, populations:[...new Set(rows.map(row => row.cohort))]}]));
  const total = Object.values(sizes).reduce((n, s) => n + s.generated, 0);
  const scenarios = total / minutesPerScenario;
  const result = evaluate(test);
  const stress = {};
  for (const {family, windows, futureDisruption} of stressWindows(seed)) {
    const features = predictors(windows);
    if (!features) throw Error("Unexpected missing stress data");
    (stress[family] ??= []).push({...features, expired:windows[0].expired, y:Number(futureDisruption)});
  }
  const stressTest = Object.fromEntries(Object.entries(stress).map(([name,rows]) =>
    [name,score(rows, weights, validation.threshold, true)]));
  if (total !== 100000 || scenarios !== 100 || !result.positives || result.positives === result.scored ||
      !weights.every(Number.isFinite)) throw Error("Incomplete exercise");
  return {
    version:"service-forecast-v1", synthetic:true, seed, dataSha256:fingerprint.digest("hex"),
    participants:populationSize * scenarios / families.length, scenarios, total, sizes,
    weights:Object.fromEntries(featureNames.map((name,i) => [name,weights[i]])), validation,
    test:result, byFamily:by("family"), byCohort:by("cohort"), stressTest
  };
}
