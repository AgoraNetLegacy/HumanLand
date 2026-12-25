// Disposable fictional rehearsal. No imports from the app, real keys or storage.
import { generateKeyPairSync, randomInt, randomUUID, sign, verify } from "node:crypto";

const pair = () => generateKeyPairSync("ed25519");
const id = key => key.publicKey.export({ type: "spki", format: "der" }).toString("hex");
const encode = fields => Buffer.from(JSON.stringify(fields));
const seal = (key, fields) => sign(null, encode(fields), key.privateKey);
const valid = (key, fields, signature) => Buffer.isBuffer(signature) &&
  verify(null, encode(fields), key.publicKey, signature);
const shuffled = values => {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export function rehearsal() {
  const round = randomUUID();
  const issuer = pair();
  const holders = Array.from({ length: 6 }, pair);
  const observers = Array.from({ length: 4 }, pair);
  const seats = shuffled(holders.map((_, i) => i));
  const witnesses = shuffled(observers.map((_, i) => i));
  const groups = [0, 1].map(i => ({
    seats: seats.slice(i * 3, i * 3 + 3),
    witnesses: witnesses.slice(i * 2, i * 2 + 2)
  }));
  const reports = new Map();
  const active = new Map();
  const used = new Set();
  let tick = 0;
  let outcome;
  const close = 10;
  const expiry = 40;
  const roster = (group, witness, present) =>
    ["fictional-attendance-v1", round, group, witness, 0, close,
      present.map(seat => [seat, id(holders[seat])])];

  // Only the synthetic witness driver calls this helper.
  function observe(group, witness, present) {
    const sorted = [...present].sort((a, b) => a - b);
    return { group, witness, present: sorted,
      signature: seal(observers[witness], roster(group, witness, sorted)) };
  }

  function submit({ group, witness, present, signature }) {
    if (tick >= close) throw Error("window closed");
    if (!Number.isInteger(group) || !groups[group]?.witnesses.includes(witness))
      throw Error("wrong assignment");
    if (!Array.isArray(present) || Array.from(present).some((s, i) =>
      !groups[group].seats.includes(s) || (i > 0 && s <= present[i - 1])) ||
      Object.keys(present).length !== present.length) throw Error("invalid seats");
    if (!valid(observers[witness], roster(group, witness, present), signature))
      throw Error("invalid witness signature");
    const previous = reports.get(witness);
    if (previous) {
      if (previous.join() !== present.join()) {
        outcome = "hold: changed report";
        throw Error("changed report");
      }
      return;
    }
    reports.set(witness, [...present]);
  }

  function issue(seat) {
    const serial = randomUUID();
    active.set(seat, serial);
    const fields = ["fictional-credential-v1", round, seat, serial, id(holders[seat]), expiry];
    return { fields, signature: seal(issuer, fields) };
  }

  function finalize() {
    if (tick < close || tick >= expiry) throw Error("outside issuance period");
    if (outcome) return { status: outcome, credentials: [] };
    for (const { seats, witnesses: [a, b] } of groups) {
      if (!reports.has(a) || !reports.has(b)) outcome = "hold: missing report";
      else if (reports.get(a).join() !== reports.get(b).join()) outcome = "hold: disagreement";
      else if (reports.get(a).length !== seats.length) outcome = "hold: incomplete";
      if (outcome) return { status: outcome, credentials: [] };
    }
    outcome = "sealed";
    return { status: outcome, credentials: seats.map(issue) };
  }

  // Model two separate human review decisions. Neither process is automated in the app.
  const reviewers = [pair(), pair()];
  const decision = (serial, action) => ["fictional-review-v1", round, serial, action];
  function approve(reviewer, serial, action) {
    return seal(reviewers[reviewer], decision(serial, action));
  }
  function review(serial, action, approvals) {
    if (typeof serial !== "string" || tick >= expiry || !["replace", "revoke"].includes(action) ||
        !reviewers.every((key, i) => valid(key, decision(serial, action), approvals[i])))
      throw Error("review required");
    const seat = seats.find(s => active.get(s) === serial);
    if (seat === undefined) throw Error("inactive credential");
    active.delete(seat);
    if (action === "replace") {
      holders[seat] = pair();
      return issue(seat);
    }
  }

  // Single-process verifier. Both scopes are fixed by the fictional application.
  const message = (serial, scope) => ["fictional-use-v1", round, serial, scope];
  function present(credential, scope, seat = credential.fields[2]) {
    return seal(holders[seat], message(credential.fields[3], scope));
  }
  function redeem({ fields, signature }, scope, proof) {
    if (!["discussion-1", "poll-1"].includes(scope)) throw Error("unknown scope");
    if (!valid(issuer, fields, signature) || fields[1] !== round) throw Error("invalid credential");
    const [, , seat, serial, holder, until] = fields;
    if (tick >= until || active.get(seat) !== serial || id(holders[seat]) !== holder)
      throw Error("inactive credential");
    if (!valid(holders[seat], message(serial, scope), proof)) throw Error("wrong holder or scope");
    // Replacement must never replenish a spent entitlement.
    const key = JSON.stringify([seat, scope]);
    if (used.has(key)) throw Error("already spent");
    used.add(key);
  }

  return {
    groups: structuredClone(groups), observe, submit, finalize, approve, review, present, redeem,
    advance(to) {
      if (!Number.isSafeInteger(to) || to < tick) throw Error("invalid clock");
      tick = to;
    }
  };
}
