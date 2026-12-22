// Versioned synthetic fixtures. Expected service labels are assigned by
// construction and never read from the classifier. No traffic is generated.
import { createHash } from "node:crypto";
import { cleanWindows } from "../lib/sentinel-outcomes.mjs";

export const version = "blind-service-v1";
export const labels = ["SUCCESSFUL_SURGE","INSUFFICIENT","AMBIGUOUS","REVIEW_FAILURES","PROVIDER_INCIDENT"];
const [surge, thin, unclear, review, outage] = labels;

export function blindCases() {
  const cases = [];
  for (let i = 0; i < 20; i++) {
    const add = (family, expected, input, twin = "") => {
      const windows = cleanWindows([...input, ...Array(5-input.length).fill({})]);
      cases.push({family, index:i, expected, windows, twin});
    };
    // Counterfactual pairs have different fictional causes. Neither the
    // seven-field summary nor the full five windows can distinguish them.
    const pair = (ordinary, scripted, expected, windows) => {
      add(ordinary,expected,windows,scripted);
      add(scripted,expected,windows,ordinary);
    };
    const retries = i % 8;
    const peak = 10 + i;
    pair("viral-meeting","coordinated-completions",surge,
      [{actionAccepted:120-retries,retry:retries},{actionAccepted:17+i}]);
    add("provider-recovered",surge,
      [{actionAccepted:21+i,expired:i%7},{registered:14,registrationRejected:1},{providerUnavailable:3+i}]);
    const failures = 3 + i%6;
    add("surge-at-ratio",surge,
      [{registered:10*failures-10,registrationRejected:failures,retry:1+Math.floor(i/6)},{proofAccepted:10}]);

    pair("small-meeting","quiet-automation",thin,[{actionAccepted:1+i,expired:i%5},{retry:2}]);
    add("lost-samples",thin,
      [{registered:50+i,registrationRejected:14},{},{registrationRejected:21},{sampleLoss:1}]);
    add("below-failure-threshold",thin,
      [{wrongScope:7,actionAccepted:i+1,expired:1},{},{wrongScope:13+i}]);

    pair("broken-invites","coordinated-refusals",review,
      [{registrationRejected:2*peak,registrationStarted:peak},{registered:5+i},{registrationRejected:11+i}]);
    add("delayed-freshness",review,
      [{expired:8+i},{freshnessRequired:2*peak,actionAccepted:peak},{},{},{freshnessRequired:9+i}]);
    add("repeated-scope-errors",review,
      [{wrongScope:peak,proofAccepted:4},{retry:10+i},{},{wrongScope:12+i,proofAccepted:2}]);

    pair("reconnect-burst","scripted-burst",unclear,
      [{registrationRejected:peak},{registrationRejected:peak+1,retry:2},{},{providerUnavailable:5}]);
    const key = i%2 ? "retry" : "expired";
    add("split-retries-or-expiries",unclear,
      [{actionAccepted:32+i,[key]:i%9},{registered:8,[key]:8-i%9}]);
    add("unrelated-channels",unclear,
      [{proofRejected:peak,actionAccepted:i+1},{wrongScope:11},{},{freshnessRequired:10}]);

    add("outage-under-load",outage,[{actionAccepted:55+i},{providerUnavailable:1,retry:3}]);
    add("outage-and-counter-loss",outage,[{providerUnavailable:2+i},{},{sampleLoss:1}]);
    add("outage-and-admission",outage,
      [{registrationRejected:peak},{providerUnavailable:2},{registrationRejected:19}]);
    add("outage-and-timeouts",outage,[{expired:8+i,providerUnavailable:1},{proofAccepted:5}]);
  }
  // Version-specific, reproducible permutation, never group by expected label.
  let state = 20261222;
  for (let i=cases.length-1;i>0;i--) {
    state = (Math.imul(1664525,state)+1013904223) >>> 0;
    const j = Math.floor((state/4294967296)*(i+1));
    [cases[i],cases[j]] = [cases[j],cases[i]];
  }
  return cases;
}

export function fingerprint(cases) {
  return createHash("sha256").update(JSON.stringify(cases)).digest("hex");
}
