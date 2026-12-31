import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rehearsal } from "./fixture.mjs";
import { checkReport, checkInclusion } from "./receipts.mjs";
import { prepare, receiptCase, receiptSummary } from "./receipt-trial.mjs";

test("receipt outcomes after direct release and unanimous appeal attempts", () => {
  assert.deepEqual(receiptSummary().map(row => Object.values(row)), [
    ["agree", "included", 6, 6, true],
    ["dissent", "included", 3, 5, false],
    ["omit", "omitted", 3, 3, false],
    ["alter", "conflict", 3, 3, false],
    ["unavailable", "unverified list", 3, 3, false],
    ["undelivered", "no receipt", 3, 6, true]
  ]);
});

test("an offline child verifies saved JSON with no issuer or observer private key", () => {
  const verifier = new URL("./receipts.mjs", import.meta.url).href;
  for (const [mode, expected] of [["dissent", "included"], ["omit", "omitted"], ["alter", "conflict"]]) {
    const { pin, report, receipt, list } = prepare(mode);
    const input = JSON.stringify([pin, report, receipt, list]);
    assert.doesNotMatch(input, /PRIVATE KEY/);
    const script = `import {readFileSync} from 'node:fs';
      import {checkReport} from ${JSON.stringify(verifier)};
      console.log(checkReport(...JSON.parse(readFileSync(0, 'utf8'))));`;
    const output = execFileSync(process.execPath, ["--input-type=module", "-e", script],
      { input, env: {}, encoding: "utf8", timeout: 5000 });
    assert.equal(output.trim(), expected);
  }
});

test("untrusted copies cannot substitute a report, create a hold or change the frozen decision", () => {
  const { lab, pin, report, receipt, list } = prepare("agree");
  const foreign = prepare("agree");
  assert.equal(checkReport(pin, { ...report, present: [] }, receipt, list), "different report");
  assert.equal(checkInclusion(pin, foreign.receipt, list), "invalid receipt");
  assert.equal(checkInclusion(pin, receipt, foreign.list), "unverified list");
  assert.equal(lab.challenge(0, receipt), "invalid receipt");
  assert.equal(lab.challenge(1, foreign.receipt), "invalid receipt");
  list.fields[3].pop();
  assert.equal(checkInclusion(pin, receipt, list), "unverified list");
  receipt.fields[4] = "0".repeat(64);
  assert.equal(lab.challenge(1, receipt), "invalid receipt");
  lab.advance(15);
  assert.equal(lab.finalize().credentials.length, 6);
});

test("receipt retries are stable and the review window precedes issuance", () => {
  const lab = rehearsal("receipts");
  const g = lab.groups[0];
  const report = lab.observe(0, g.reserve, g.seats);
  const ack = lab.submit(report);
  assert.deepEqual(lab.submit(report), ack);
  assert.throws(() => lab.challenge(0, ack), /window/);
  assert.throws(() => lab.publish(0), /close/);
  lab.advance(10);
  const list = lab.publish(0);
  assert.equal(list.fields[3].length, 1);
  assert.throws(() => lab.publish(0, { kind: "omit", witness: g.reserve }), /frozen/);
  assert.throws(() => lab.submit(report), /closed/);
  lab.advance(14);
  assert.equal(lab.challenge(0, ack), "included");
  assert.throws(() => lab.finalize(), /period/);
  lab.advance(15);
  assert.throws(() => lab.challenge(0, ack), /window/);
  assert.equal(lab.finalize().credentials.length, 0);
});

test("retained receipts block discrepancies even when the observer cannot challenge", () => {
  for (const mode of ["omit", "alter", "unavailable"]) {
    assert.equal(receiptCase(mode, false).pollUses, 3);
  }
});

test("an acknowledged omission can be challenged without submitting the private roster", () => {
  const { lab, receipt, list, pin, target } = prepare("omit");
  assert.equal(checkInclusion(pin, receipt, list), "omitted");
  assert.equal(lab.challenge(1, receipt), "omitted");
  assert.equal(lab.challenge(1, receipt), "omitted");
  assert.throws(() => lab.challenge("1", receipt), /unknown group/);
  lab.advance(15);
  assert.equal(lab.finalize().credentials.length, 3);
  const result = lab.appeal(lab.authorize(target, "assisted"));
  assert.equal(result.reason, "receipt discrepancy");
  assert.equal(result.supported, false);
});
