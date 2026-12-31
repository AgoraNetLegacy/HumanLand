// Offline scenarios only. No requests, accounts, wall clock or application writes.
import { windowCounts } from "../lib/sentinel-outcomes.mjs";

export const families = Object.freeze([
  "community-meeting", "scripted-success", "broken-invitations", "uninvited-demand",
  "provider-interruption", "slow-connections", "stale-client", "checkpoint-trouble",
  "mixed-demand", "measurement-gaps"
]);

// Baseline attempts, demand multiplier, average episode length, slow-client share.
// The final cohorts include both short-lived, busy events and prolonged quiet ones.
const profiles = [
  [8, 4, 12, .05], [16, 3, 7, .15], [5, 7, 20, .08], [28, 2, 6, .04],
  [12, 5, 16, .22], [20, 4, 9, .10], [7, 6, 18, .18], [26, 3, 5, .08],
  [32, 3, 4, .12], [4, 6, 26, .26]
];
export const splitFor = i => i < 6 ? "train" : i < 8 ? "validation" : "test";
export const populationSize = 1000;
export const minutesPerScenario = 1000;

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// One primary outcome per fictional attempt. Registration starts and retry
// counters provide context and are not counted twice as completed attempts.
export function counts(w) {
  const completed = w.actionAccepted + w.registered + w.proofAccepted;
  const blocked = w.registrationRejected + w.proofRejected + w.wrongScope +
    w.freshnessRequired + w.providerUnavailable + w.expired + w.cooldown;
  return { completed, blocked };
}
export function disrupted(w) {
  const {completed, blocked} = counts(w);
  return blocked >= 8 && blocked >= completed;
}

function generateMinute(random, actors, profile, family, minute, active) {
  const [base, multiplier] = profile;
  const wave = 1 - Math.abs((minute % 120) - 60) / 100;
  const volume = Math.round(base * wave * (.7 + .6 * random()) * (active ? multiplier : 1));
  const w = windowCounts();
  for (let attempt = 0; attempt < volume; attempt++) {
    const actor = actors[Math.floor(random() * actors.length)];
    const outcome = random();
    if (active && family === 2 && outcome < .86) w.registrationRejected++;
    else if (active && family === 4 && outcome < .75) w.providerUnavailable++;
    else if (active && family === 5 && outcome < (actor.slow ? .9 : .45)) w.expired++;
    else if (active && family === 6 && outcome < .8) w[actor.old ? "wrongScope" : "freshnessRequired"]++;
    else if (active && family === 7 && outcome < .72) w[outcome < .12 ? "cooldown" : "proofRejected"]++;
    else if (active && family === 8 && outcome < .4) w[outcome < .22 ? "registrationRejected" : "proofRejected"]++;
    else if (random() < (actor.slow ? .12 : .015)) w.expired++;
    else if (actor.channel === "registered") { w.registrationStarted++; w.registered++; }
    else w[actor.channel]++;
    if (random() < (actor.slow ? .24 : .01)) w.retry++;
  }
  return w;
}

export function* observations(seed = 20261222) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error("Invalid simulation seed");
  for (const [cohort, profile] of profiles.entries()) {
    const baseSeed = (seed + Math.imul(cohort + 1, 2654435761)) >>> 0;
    const draw = randomStream(baseSeed);
    const actors = Array.from({length:populationSize}, () => ({
      slow:draw() < profile[3], old:draw() < .45,
      channel:draw() < .18 ? "registered" : draw() < .33 ? "proofAccepted" : "actionAccepted"
    }));
    for (const [index, family] of families.entries()) {
      // Two pairs deliberately share the same random stream and observable process.
      const source = index === 1 || index === 3 ? index - 1 : index;
      const random = randomStream(baseSeed + Math.imul(1 + source, 2246822519));
      const history = [];
      let active = false;
      for (let minute = 0; minute < minutesPerScenario + 6; minute++) {
        if (random() < 1 / (active ? profile[2] : 19)) active = !active;
        const truth = generateMinute(random, actors, profile, source, minute, active);
        const lost = (source === 9 && active && random() < .35) || random() < .001;
        const observed = Object.freeze(lost ? windowCounts({sampleLoss:1}) : truth);
        history.push({observed, disrupted:disrupted(truth)});
        if (history.length < 7) continue;
        yield {
          cohort, split:splitFor(cohort), family, paired:index !== source, minute:minute - 6,
          windows:history.slice(0, 5).reverse().map(t => t.observed),
          futureDisruption:history[5].disrupted && history[6].disrupted
        };
        history.shift();
      }
    }
  }
}

// Second experiment, designed after examining missed expirations. Unlike the
// cohort simulator this generates counts directly with periodic ramp/recovery,
// intermittent trouble and overlapping causes. No actor histories are reused.
export function* stressWindows(seed) {
  const contexts = ["deadline-ramp", "brief-expirations", "intermittent-provider", "mixed-recovery"];
  for (const [i, family] of contexts.entries()) {
    const random = randomStream(seed ^ Math.imul(i+1, 3266489917));
    const series = [];
    for (let t = 0; t < 2006; t++) {
      const phase = t % 47;
      const intensity = Math.max(0, 1 - Math.abs(phase - 22) / 16);
      const attempts = 12 + Math.floor(random() * 30);
      const w = windowCounts();
      for (let k = 0; k < attempts; k++) {
        const u = random();
        if (i === 0 && u < .86 * intensity) w.expired++;
        else if (i === 1 && phase % 6 < 2 && u < .72) w.expired++;
        else if (i === 2 && phase < 30 && phase % 5 && u < .9) w.providerUnavailable++;
        else if (i === 3 && u < intensity) w[u < .42 ? "expired" : "proofRejected"]++;
        else w.proofAccepted++;
      }
      series.push(w);
      if (series.length < 7) continue;
      yield {family, windows:series.slice(0,5).reverse(),
        futureDisruption:disrupted(series[5]) && disrupted(series[6])};
      series.shift();
    }
  }
}
