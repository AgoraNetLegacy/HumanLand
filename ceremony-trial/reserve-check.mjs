import assert from "node:assert/strict";
import test from "node:test";
import { rehearsal } from "./fixture.mjs";
import { exercise, patterns } from "./reserve.mjs";

test("all 189 report combinations preserve dissent and respect the release threshold", () => {
  const allowed = {
    group: ["YYY"],
    reserve: ["YYYY", "YYY-", "YY-Y", "Y-YY", "-YYY"],
    unanimous: ["YYYY"]
  };
  for (const [policy, accepted] of Object.entries(allowed)) {
    const width = accepted[0].length;
    const all = patterns(width);
    assert.equal(new Set(all).size, 3 ** width);
    for (const pattern of all) {
      const row = exercise(policy, pattern);
      const positive = accepted.includes(pattern);
      const enough = pattern.replaceAll("-", "").length >= (policy === "unanimous" ? 4 : 3);
      const label = policy + " " + pattern;
      assert.equal(row.initial, pattern === accepted[0] ? 6 : 3, label);
      assert.equal(row.duplicateUses, Number(positive), label);
      assert.equal(row.otherValidExcluded, enough ? 0 : 2, label);
      assert.equal(row.validExcluded, row.otherValidExcluded + Number(!positive), label);
      assert.equal(row.disclosures, 3 * width + [...pattern].reduce((n, ch) =>
        n + ({ Y: 3, N: 2, "-": 0 })[ch], 0), label);
    }
  }
});

test("a reserve is assigned before attendance and cannot replace dissent or submit late", () => {
  const lab = rehearsal("reserve");
  const [g, other] = lab.groups;
  const ids = lab.groups.flatMap(x => [...x.witnesses, x.auditor, x.reserve]);
  assert.equal(new Set(ids).size, 8);
  assert.throws(() => lab.submit(lab.observe(0, other.reserve, g.seats)), /assignment/);
  const report = lab.observe(0, g.reserve, g.seats);
  assert.throws(() => lab.submit({ ...report, witness: g.auditor }), /signature/);
  for (const w of [...g.witnesses, g.auditor]) lab.submit(lab.observe(0, w, g.seats));
  lab.submit(lab.observe(0, g.reserve, g.seats.slice(1)));
  lab.advance(10);
  assert.throws(() => lab.submit(report), /closed/);
  lab.finalize();
  const held = lab.appeal(lab.authorize(g.seats[0], "assisted"));
  assert.equal(held.reason, "reserve conflict");
  assert.equal(held.supported, false);
});

test("an observer changing their report blocks even a previously supported seat", () => {
  const lab = rehearsal("reserve");
  const [g] = lab.groups;
  for (const w of [...g.witnesses, g.auditor, g.reserve])
    lab.submit(lab.observe(0, w, g.seats));
  assert.throws(() => lab.submit(lab.observe(0, g.reserve, [])), /changed/);
  lab.advance(10);
  assert.equal(lab.finalize().credentials.length, 0);
  const seat = g.seats[0];
  lab.appeal(lab.authorize(seat, "direct"));
  lab.decide(lab.vote(0, seat, "release"));
  assert.equal(lab.decide(lab.vote(1, seat, "release")), undefined);
  assert.equal(lab.inspect(seat).status, "insufficient evidence");
});

test("a missing auditor requires two panel votes, with no extra poll use after replacement", () => {
  const lab = rehearsal("reserve");
  const [g] = lab.groups;
  for (const w of [...g.witnesses, g.reserve]) lab.submit(lab.observe(0, w, g.seats));
  lab.advance(10);
  lab.finalize();
  const seat = g.seats[0];
  const request = lab.authorize(seat, "assisted");
  assert.equal(lab.appeal(request).reason, "missing auditor");
  assert.equal(lab.decide(lab.vote(0, seat, "release")), undefined);
  const c = lab.decide(lab.vote(1, seat, "release"));
  lab.redeem(c, "poll-1", lab.present(c, "poll-1"));
  assert.throws(() => lab.appeal(request), /eligible/);
  const serial = c.fields[3];
  const next = lab.review(serial, "replace", [0, 1].map(i => lab.approve(i, serial, "replace")));
  assert.throws(() => lab.redeem(next, "poll-1", lab.present(next, "poll-1")), /spent/);
});
