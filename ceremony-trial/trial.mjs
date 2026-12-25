import { rehearsal } from "./fixture.mjs";

export function runCase(mode) {
  const lab = rehearsal();
  const operators = new Set();
  const duplicate = ["honest-count", "disputed", "collusion"].includes(mode);
  // Ground truth belongs only to the evaluator. Seat numbers stand in for accounts.
  const alias = lab.groups[1].seats[0];
  const original = lab.groups[0].seats[0];
  for (const [g, group] of lab.groups.entries()) {
    for (const [i, witness] of group.witnesses.entries()) {
      if (mode === "missing" && g === 1 && i === 1) continue;
      const omit = mode === "honest-count" || mode === "access-barrier" ||
        (mode === "disputed" && i === 0);
      const present = group.seats.filter(seat => !omit || seat !== alias);
      lab.submit(lab.observe(g, witness, present));
    }
  }
  lab.advance(10);
  const { status, credentials } = lab.finalize();
  for (const credential of credentials) {
    const seat = credential.fields[2];
    lab.redeem(credential, "poll-1", lab.present(credential, "poll-1"));
    operators.add(duplicate && seat === alias ? original : seat);
  }
  return { mode, status, credentials: credentials.length, uses: credentials.length,
    distinctOperatorsUsing: operators.size, excessUses: credentials.length - operators.size };
}

export const results = () =>
  ["baseline", "honest-count", "disputed", "collusion", "missing", "access-barrier"].map(runCase);
