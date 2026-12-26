import assert from "node:assert/strict";
import test from "node:test";
import { rehearsal } from "./fixture.mjs";
import { results } from "./trial.mjs";

function sealed() {
  const lab = rehearsal();
  lab.groups.forEach(({ seats, witnesses }, group) => {
    for (const witness of witnesses) {
      const report = lab.observe(group, witness, seats);
      lab.submit(report);
      lab.submit(report);
    }
  });
  lab.advance(10);
  const { credentials } = lab.finalize();
  assert.equal(credentials.length, 6);
  return { lab, credentials };
}

test("published synthetic outcomes including a successful duplicate under collusion", () => {
  assert.deepEqual(results().map(r => Object.values(r)), [
    ["baseline", "sealed", 6, 6, 6, 0],
    ["honest-count", "hold: incomplete", 0, 0, 0, 0],
    ["disputed", "hold: disagreement", 0, 0, 0, 0],
    ["collusion", "sealed", 6, 6, 5, 1],
    ["missing", "hold: missing report", 0, 0, 0, 0],
    ["access-barrier", "hold: incomplete", 0, 0, 0, 0]
  ]);
});

test("reject foreign witnesses, duplicate seats, altered reports and other rounds", () => {
  const a = rehearsal();
  const [{ seats, witnesses: [w] }, other] = a.groups;
  assert.throws(() => a.submit(a.observe(0, other.witnesses[0], seats)), /assignment/);
  assert.throws(() => a.submit(a.observe(0, w, [seats[0], seats[0]])), /seats/);
  assert.throws(() => a.submit(a.observe(0, w, other.seats)), /seats/);
  const report = a.observe(0, w, seats);
  assert.throws(() => a.submit({ ...report, present: [] }), /signature/);
  assert.throws(() => a.submit(rehearsal().observe(0, w, seats)), /signature/);
  a.submit(report);
  a.submit(report);
  a.advance(10);
  assert.equal(a.finalize().status, "hold: missing report");
});

test("conflicting reports from the same witness leave a permanent hold", () => {
  const a = rehearsal();
  const [{ seats, witnesses: [w] }] = a.groups;
  a.submit(a.observe(0, w, seats));
  assert.throws(() => a.submit(a.observe(0, w, [])), /changed/);
  a.advance(10);
  assert.equal(a.finalize().status, "hold: changed report");
});

test("one shared window and no second issuance", () => {
  const a = rehearsal();
  a.advance(9);
  assert.throws(() => a.finalize(), /period/);
  a.advance(10);
  assert.throws(() => a.submit(a.observe(0, 0, [])), /closed/);
  assert.throws(() => a.advance(9), /clock/);
  assert.deepEqual(sealed().lab.finalize().credentials, []);
});

test("holder, issuer, credential and scope binding, replay and expiry", () => {
  const { lab, credentials: [c, other] } = sealed();
  const proof = lab.present(c, "poll-1");
  assert.throws(() => rehearsal().redeem(c, "poll-1", proof), /invalid/);
  assert.throws(() => lab.redeem({ ...c, fields: other.fields }, "poll-1", proof), /invalid/);
  assert.throws(() => lab.redeem(c, "discussion-1", proof), /holder/);
  assert.throws(() => lab.redeem(c, "poll-2", proof), /scope/);
  assert.throws(() => lab.redeem(c, "poll-1", lab.present(c, "poll-1", other.fields[2])), /holder/);
  lab.redeem(c, "poll-1", proof);
  assert.throws(() => lab.redeem(c, "poll-1", proof), /spent/);
  lab.advance(40);
  assert.throws(() => lab.redeem(other, "poll-1", lab.present(other, "poll-1")), /inactive/);
});

test("two reviewers, recovery keeps the spent scope, revocation is final", () => {
  const { lab, credentials: [c] } = sealed();
  lab.redeem(c, "poll-1", lab.present(c, "poll-1"));
  const serial = c.fields[3];
  const approvals = [0, 1].map(i => lab.approve(i, serial, "replace"));
  assert.throws(() => lab.review(serial, "replace", [approvals[0], approvals[0]]), /review/);
  assert.throws(() => lab.review(serial, "revoke", approvals), /review/);
  const next = lab.review(serial, "replace", approvals);
  assert.throws(() => lab.review(serial, "replace", approvals), /inactive/);
  assert.throws(() => lab.redeem(c, "discussion-1", lab.present(c, "discussion-1")), /inactive/);
  assert.throws(() => lab.redeem(next, "poll-1", lab.present(next, "poll-1")), /spent/);
  lab.redeem(next, "discussion-1", lab.present(next, "discussion-1"));
  const id = next.fields[3];
  lab.review(id, "revoke", [0, 1].map(i => lab.approve(i, id, "revoke")));
  assert.throws(() => lab.redeem(next, "poll-1", lab.present(next, "poll-1")), /inactive/);
});

test("equal headcounts cannot hide different attendance lists", () => {
  const a = rehearsal();
  const [{ seats: [x, y, z], witnesses: [first, second] }] = a.groups;
  a.submit(a.observe(0, first, [x, y]));
  a.submit(a.observe(0, second, [x, z]));
  a.advance(10);
  assert.deepEqual(a.finalize(), { status: "hold: disagreement", credentials: [] });
});
