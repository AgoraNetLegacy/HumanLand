import { rehearsal } from "./fixture.mjs";

const scenarios = ["honest", "pair-collusion", "all-collude", "missing-witness",
  "missing-auditor", "access-barrier", "split-panel", "partial-collusion"];

export function simulate(mode, policy) {
  if (!scenarios.includes(mode)) throw Error("unknown scenario");
  const lab = rehearsal(policy);
  const target = lab.groups[1].seats[0];
  const duplicate = ["pair-collusion", "all-collude", "partial-collusion"].includes(mode);
  for (const [index, group] of lab.groups.entries()) {
    for (const [i, witness] of group.witnesses.entries()) {
      if (index && i === 1 && ["missing-witness", "partial-collusion"].includes(mode)) continue;
      const roster = group.seats.filter(s => s !== target || !["access-barrier", "split-panel"].includes(mode));
      lab.submit(lab.observe(index, witness, roster));
    }
    if (group.auditor !== undefined && !(index && mode === "missing-auditor")) {
      const roster = group.seats.filter(s =>
        s !== target || !["pair-collusion", "access-barrier", "split-panel"].includes(mode));
      lab.submit(lab.observe(index, group.auditor, roster));
    }
  }
  lab.advance(10);
  const { credentials } = lab.finalize();
  const initial = credentials.length;
  const admitted = new Set(credentials.map(c => c.fields[2]));
  const validSeats = lab.groups.flatMap(group => group.seats).filter(s => !duplicate || s !== target);
  const delayed = validSeats.filter(s => !admitted.has(s)).length;
  const appeals = {};
  if (policy !== "baseline") {
    for (const group of lab.groups) {
      for (const seat of group.seats) {
        if (admitted.has(seat)) continue;
        lab.appeal(lab.authorize(seat, "assisted"));
        // Deliberately try to approve even unsupported requests.
        lab.decide(lab.vote(0, seat, "release"));
        const dissent = mode === "split-panel" && group.seats[1] === seat && group.seats.includes(target);
        const credential = lab.decide(lab.vote(1, seat, dissent ? "deny" : "release"));
        if (credential) credentials.push(credential);
        const { status } = lab.inspect(seat);
        appeals[status] = (appeals[status] ?? 0) + 1;
      }
    }
  }
  const operators = new Set();
  for (const credential of credentials) {
    lab.redeem(credential, "poll-1", lab.present(credential, "poll-1"));
    const seat = credential.fields[2];
    operators.add(duplicate && seat === target ? lab.groups[0].seats[0] : seat);
  }
  return { mode, policy, initial, delayed, appeals, uses: credentials.length,
    excess: credentials.length - operators.size, excluded: validSeats.length - operators.size };
}

export const comparison = () => scenarios.flatMap(mode =>
  ["baseline", "round", "group", "relaxed"].map(policy => simulate(mode, policy)));
