import { createInterface } from "node:readline";
import { rehearsal } from "./fixture.mjs";

if (process.argv.length !== 2) throw Error("No arguments accepted.");
const input = createInterface({ input: process.stdin, terminal: false });
const lines = input[Symbol.asyncIterator]();
async function choose(prompt, allowed) {
  console.log(prompt);
  while (true) {
    const { value, done } = await lines.next();
    if (done || value.trim() === "0") return;
    if (allowed.includes(value.trim())) return allowed.indexOf(value.trim()) + 1;
    console.log("Choose a listed number or 0 to exit.");
  }
}
async function run() {
  console.log("Fictional appeal. You play all roles. Enter numbers only. Enter 0 to exit.");
  const lab = rehearsal("group");
  const [absent, supported] = lab.groups[1].seats;
  for (const [i, { seats, witnesses, auditor }] of lab.groups.entries()) {
    for (const w of witnesses) lab.submit(lab.observe(i, w, seats));
    lab.submit(lab.observe(i, auditor, seats.filter(s => s !== absent)));
  }
  lab.advance(10);
  lab.finalize();
  console.log("Your group is on hold because the witnesses and auditor reported different attendance.");
  const sample = await choose("1 All three saw you. 2 Only the two witnesses saw you.", ["1", "2"]);
  if (!sample) return;
  const seat = sample === 1 ? supported : absent;
  const route = await choose("1 File directly. 2 Authorize a helper to deliver this request.", ["1", "2"]);
  if (!route) return;
  const record = lab.appeal(lab.authorize(seat, route === 1 ? "direct" : "assisted"));
  console.log(record.supported ? "All three records support this seat." :
    "The auditor did not confirm this seat. Reviewers cannot override missing evidence.");
  for (const member of [0, 1]) {
    const choice = await choose("Reviewer " + (member + 1) +
      ". 1 Release. 2 Deny. 3 Recuse for a conflict.", ["1", "2", "3"]);
    if (!choice) return;
    lab.decide(lab.vote(member, seat, ["release", "deny", "recuse"][choice - 1]));
    if (lab.inspect(seat).status !== "pending") break;
  }
  const { status } = lab.inspect(seat);
  console.log("Decision is " + status + ".");
  console.log(status === "released" ? "One fictional credential issued for the original seat." :
    "No credential issued. This exercise has no further appeal stage.");
}
try { await run(); } finally { input.close(); }
