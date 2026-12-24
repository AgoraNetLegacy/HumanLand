import {watchFile, unwatchFile} from "node:fs";
import {join} from "node:path";

export const demoPages = [
  ["/", "HumanLand", "Explore"],
  ["/circles?c=water", 'data-circle-id="water"', "Circles"],
  ["/passkeys", 'data-membership="ready"', "Membership"],
  ["/inbox", 'data-inbox="ready"', "Inbox"],
  ["/contribute", 'data-contribute="ready"', "Contribution discovery"],
  ["/projects", 'data-projects="ready"', "Projects"],
  ["/challenges", 'data-archive="ready"', "World challenges directory"],
  ["/challenges/HL-WATER-0001", 'data-issue="HL-WATER-0001"', "World challenges"],
];

export function pageReady(html, marker, section) {
  if (!html) return false;
  // An error page can still contain the site name and navigation.
  if (/ data-(community|membership|inbox|contribute|projects)="restart"/.test(html)) {
    throw new Error("The running app could not load "+section+". Run npm ci && npm run demo. Keep .data intact.");
  }
  if (html.includes('data-archive="unavailable"')) {
    throw new Error("World challenges could not verify the local edition history. Keep .data intact and check the archive.");
  }
  return html.includes(marker);
}

// Next reloads pages after a pull, but the running demo still uses the
// client and migrations from startup. Never restart or migrate mid-session.
export function watchDemoInputs(root, notify, interval=2000) {
  const paths = ["prisma/schema.prisma", "prisma/migrations", "package-lock.json"].map(path=>join(root,path));
  let stopped=false;
  function stop() {
    stopped=true;
    for (const path of paths) unwatchFile(path, changed);
  }
  function changed() {
    if (stopped) return;
    stop();
    notify("HumanLand setup files changed. Save unsent text, stop the demo with Control + C and run npm ci && npm run demo. Keep .data intact.");
  }
  for (const path of paths) watchFile(path, {persistent:false, interval}, changed);
  return stop;
}
