import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";
import { rehearsal } from "./fixture.mjs";
import { comparison } from "./oversight.mjs";

test("four policies across eight scenarios including the relaxed appeal failure", () => {
  // Each tuple counts delay, final exclusions and excess uses, in that order.
  const expected = {
    honest:             ["000","000","000","000"],
    "pair-collusion":   ["001","500","200","200"],
    "all-collude":      ["001","001","001","001"],
    "missing-witness":  ["660","630","330","300"],
    "missing-auditor":  ["000","630","330","330"],
    "access-barrier":   ["660","610","310","310"],
    "split-panel":      ["660","620","320","320"],
    "partial-collusion":["550","520","220","201"]
  };
  const rows = comparison();
  assert.equal(rows.length, 32);
  for (const [mode, tuples] of Object.entries(expected)) {
    const cases = rows.filter(r => r.mode === mode);
    assert.deepEqual(cases.map(r => r.policy), ["baseline", "round", "group", "relaxed"]);
    assert.deepEqual(cases.map(r => [r.delayed, r.excluded, r.excess].join("")), tuples, mode);
    for (const r of cases) assert.equal(r.initial + (r.appeals.released ?? 0), r.uses);
  }
});

function held() {
  const a = rehearsal("group");
  const [clear, disputed] = a.groups;
  const [absent, seat, other] = disputed.seats;
  a.groups.forEach(({ seats, witnesses, auditor }, i) => {
    for (const w of witnesses) a.submit(a.observe(i, w, seats));
    a.submit(a.observe(i, auditor, seats.filter(s => s !== absent)));
  });
  a.advance(10);
  const { credentials } = a.finalize();
  assert.equal(credentials.length, 3);
  assert.throws(() => a.appeal(a.authorize(clear.seats[0], "direct")), /eligible/);
  return { a, seat, other, absent };
}

test("assistance requires holder consent and the authorized helper, with one case across routes", () => {
  const { a, seat, other } = held();
  const request = a.authorize(seat, "assisted");
  for (const edit of [{ seat: other }, { route: "direct" }, { delivery: null }, { consent: null }])
    assert.throws(() => a.appeal({ ...request, ...edit }), /consent/);
  assert.equal(a.appeal(request).reason, "audit conflict");
  a.decide(a.vote(0, seat, "release"));
  a.appeal(a.authorize(seat, "direct"));
  assert.throws(() => a.decide(a.vote(0, seat, "release")), /already/);
  const credential = a.decide(a.vote(1, seat, "release"));
  assert.equal(credential.fields[2], seat);
  assert.throws(() => a.appeal(request), /eligible/);
  a.redeem(credential, "poll-1", a.present(credential, "poll-1"));
  const serial = credential.fields[3];
  const replacement = a.review(serial, "replace", [0, 1].map(i => a.approve(i, serial, "replace")));
  assert.throws(() => a.redeem(replacement, "poll-1", a.present(replacement, "poll-1")), /spent/);
  assert.equal(a.finalize().credentials.length, 0);
});

test("appeals cannot override absent evidence or change the seat, reviewer or decision", () => {
  const { a, seat, absent } = held();
  for (const s of [seat, absent]) a.appeal(a.authorize(s, "direct"));
  const ballot = a.vote(0, absent, "release");
  for (const edit of [{ seat }, { member: 1 }, { choice: "deny" }])
    assert.throws(() => a.decide({ ...ballot, ...edit }), /invalid/);
  a.decide(ballot);
  assert.equal(a.decide(a.vote(1, absent, "release")), undefined);
  assert.equal(a.inspect(absent).status, "insufficient evidence");
  assert.throws(() => a.decide(ballot), /closed/);
});

test("denial, disagreement, conflict recusal and expiry never issue", () => {
  for (const [first, second, status] of [
    ["deny", "deny", "denied"], ["release", "deny", "split"],
    ["recuse", null, "recused"], ["release", null, "expired"]
  ]) {
    const { a, seat } = held();
    a.appeal(a.authorize(seat, "direct"));
    assert.equal(a.decide(a.vote(0, seat, first)), undefined);
    if (second) assert.equal(a.decide(a.vote(1, seat, second)), undefined);
    if (status === "expired") a.advance(40);
    assert.equal(a.inspect(seat).status, status);
    assert.throws(() => a.decide(a.vote(1, seat, "release")), /closed/);
  }
});

test("an auditor cannot switch groups or stand in for a local witness", () => {
  const a = rehearsal("group");
  const [g, other] = a.groups;
  assert.throws(() => a.submit(a.observe(0, other.auditor, g.seats)), /assignment/);
  const report = a.observe(0, g.auditor, g.seats);
  assert.throws(() => a.submit({ ...report, witness: g.witnesses[0] }), /signature/);
  a.submit(report);
  assert.throws(() => a.submit(a.observe(0, g.auditor, [])), /changed/);
  a.advance(10);
  a.finalize();
  assert.equal(a.appeal(a.authorize(g.seats[0], "direct")).supported, false);
});

test("keyboard walkthrough covers both routes, invalid input, decisions and early exit", () => {
  const script = fileURLToPath(new URL("./walkthrough.mjs", import.meta.url));
  for (const [keys, status] of [["1211", "released"], ["2111", "insufficient evidence"],
    ["13112", "split"], ["1122", "denied"], ["113", "recused"], ["0", null]]) {
    const run = spawnSync(process.execPath, [script], {
      input: [...keys].join("\n") + "\n", encoding: "utf8", timeout: 5000
    });
    assert.equal(run.status, 0, run.stderr);
    if (status) assert.ok(run.stdout.includes("Decision is " + status + "."));
    else assert.doesNotMatch(run.stdout, /Decision is/);
  }
});
