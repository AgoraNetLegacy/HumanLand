import assert from "node:assert/strict";
import test from "node:test";
import {catalogue} from "../lib/issues/catalogue.ts";
import {waterEvidence, gateResult, waterNote} from "../lib/issues/water-note.ts";

const issue = catalogue.find(item => item.id === "HL-WATER-0001");
const [map, walk] = issue.editions.slice(4, 6);
const e = waterEvidence(map, walk);

test("only comparable historical measurements produce this exercise", () => {
  assert.equal(e.lost, 9);
  assert.equal(waterEvidence(walk, map), null);
  assert.equal(waterEvidence(map, {...walk, version: 7}), null);
  for (const change of [{observed: null}, {target: 100}, {total: 101}, {unit: "taps"}, {observed: 81}])
    assert.equal(waterEvidence(map, {...walk, measure: {...walk.measure, ...change}}), null);
});

test("every gate scenario misses the original target without modifying the audit", () => {
  for (let i = 0; i <= 9; i++) assert.deepEqual(gateResult(e, i), {reached: 72+i, short: 18-i});
  for (const n of [-1, 10, 1.2, NaN]) assert.throws(() => gateResult(e, n), RangeError);
  assert.equal(walk.measure.observed, 72);
});

test("the text keeps evidence, dissent, limitations and personal question separate", () => {
  const draft = waterNote(e, 9, "  Can we test on Sunday?  ");
  for (const phrase of [walk.dissent, walk.source.limit, map.source.title, walk.source.title,
    "Hypothesis only", "81 homes would qualify, 9 short", "My next question\nCan we test on Sunday?",
    "edition=6&compare=5"]) assert.ok(draft.includes(phrase), phrase);
  assert.equal(waterNote(e, 0, "   "), "");
  assert.equal(waterNote(e, 0, "x".repeat(401)), "");
});
