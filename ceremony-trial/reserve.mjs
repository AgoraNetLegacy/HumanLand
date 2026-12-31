import { rehearsal } from "./fixture.mjs";

// Each code describes one seat. The two other seats are always reported present.
// Y includes the seat, N omits it in a signed report, - means no submission.
export function exercise(policy, pattern) {
  if (!["group", "reserve", "unanimous"].includes(policy) ||
      typeof pattern !== "string" || pattern.length !== (policy === "group" ? 3 : 4) ||
      /[^YN-]/.test(pattern)) throw Error("invalid scenario");
  const lab = rehearsal(policy);
  const target = lab.groups[1].seats[0];
  let disclosures = 0;
  for (const [i, { seats, witnesses, auditor, reserve }] of lab.groups.entries()) {
    const assigned = [...witnesses, auditor];
    if (reserve !== undefined) assigned.push(reserve);
    assigned.forEach((observer, position) => {
      const code = i === 0 ? "Y" : pattern[position];
      if (code === "-") return;
      const present = seats.filter(s => s !== target || code === "Y");
      lab.submit(lab.observe(i, observer, present));
      disclosures += present.length;
    });
  }
  lab.advance(10);
  const { credentials } = lab.finalize();
  const initial = credentials.length;
  for (const seat of lab.groups[1].seats) {
    if (credentials.some(c => c.fields[2] === seat)) continue;
    lab.appeal(lab.authorize(seat, "direct"));
    lab.decide(lab.vote(0, seat, "release"));
    const released = lab.decide(lab.vote(1, seat, "release"));
    if (released) credentials.push(released);
  }
  const spent = new Set();
  for (const c of credentials) {
    lab.redeem(c, "poll-1", lab.present(c, "poll-1"));
    spent.add(c.fields[2]);
  }
  if (spent.size !== credentials.length || lab.groups[0].seats.some(s => !spent.has(s)))
    throw Error("seat accounting failed");
  // Two interpretations of the same observations. Only the evaluator knows
  // whether the target is a distinct attendee or controlled by an existing one.
  const accepted = spent.has(target);
  return { initial, uses: spent.size, disclosures, validExcluded: 6 - spent.size,
    duplicateUses: Number(accepted), otherValidExcluded: 5 - (spent.size - Number(accepted)) };
}

export function patterns(count) {
  if (!count) return [""];
  return patterns(count - 1).flatMap(prefix => ["Y", "N", "-"].map(c => prefix + c));
}

export function reserveSummary() {
  return ["group", "reserve", "unanimous"].map(policy => {
    const width = policy === "group" ? 3 : 4;
    const cases = patterns(width).map(pattern => ({ pattern, ...exercise(policy, pattern) }));
    const full = cases[0];
    return { policy, combinations: cases.length, fullRosterEntries: full.disclosures,
      admittedPatterns: cases.filter(r => r.duplicateUses).map(r => r.pattern),
      singleAbsencesRecovered: cases.filter(r => r.pattern.split("-").length === 2 &&
        !r.pattern.includes("N") && r.validExcluded === 0).length };
  });
}
