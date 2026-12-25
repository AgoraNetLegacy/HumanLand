import { rehearsal } from "./fixture.mjs";
import { checkReport, savedReport } from "./receipts.mjs";

export function prepare(mode) {
  const lab = rehearsal("receipts");
  const target = lab.groups[1].seats[0];
  let report, receipt;
  for (const [group, { seats, witnesses, auditor, reserve }] of lab.groups.entries()) {
    for (const w of [...witnesses, auditor, reserve]) {
      const watch = group === 1 && w === reserve;
      const present = watch && mode !== "agree" ? seats.slice(1) : seats;
      const observation = lab.observe(group, w, present);
      if (watch) report = savedReport(observation);
      if (watch && mode === "undelivered") continue;
      const ack = lab.submit(observation);
      if (watch) receipt = ack;
    }
  }
  lab.advance(10);
  lab.publish(0);
  const fault = ["omit", "alter"].includes(mode) ?
    { kind: mode, witness: report.witness } : null;
  const list = mode === "unavailable" ? undefined : lab.publish(1, fault);
  return { lab, target, report, receipt, list, pin: lab.pins[1] };
}

export function receiptCase(mode, notify = true) {
  const { lab, target, report, receipt, list, pin } = prepare(mode);
  const observer = receipt ? checkReport(pin, report, receipt, list) : "no receipt";
  if (notify && receipt) lab.challenge(1, receipt);
  lab.advance(15);
  const { credentials } = lab.finalize();
  const initial = credentials.length;
  for (const seat of lab.groups[1].seats) {
    if (credentials.some(c => c.fields[2] === seat)) continue;
    lab.appeal(lab.authorize(seat, "direct"));
    lab.decide(lab.vote(0, seat, "release"));
    const released = lab.decide(lab.vote(1, seat, "release"));
    if (released) credentials.push(released);
  }
  for (const c of credentials) lab.redeem(c, "poll-1", lab.present(c, "poll-1"));
  return { mode, observer, initial, pollUses: credentials.length,
    targetUsed: credentials.some(c => c.fields[2] === target) };
}

export const receiptSummary = () =>
  ["agree", "dissent", "omit", "alter", "unavailable", "undelivered"].map(mode => receiptCase(mode));
