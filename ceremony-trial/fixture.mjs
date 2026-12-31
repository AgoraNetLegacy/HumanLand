// Disposable fictional rehearsal. No imports from the app, real keys or storage.
import { journal, savedReport } from "./receipts.mjs";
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

export function rehearsal(policy = "baseline") {
  if (!["baseline", "round", "group", "relaxed", "reserve", "unanimous", "receipts"].includes(policy)) throw Error("unknown policy");
  const receipted = policy === "receipts";
  const withReserve = receipted || policy === "reserve" || policy === "unanimous";
  const audited = policy !== "baseline";
  const round = randomUUID();
  const issuer = pair();
  const holders = Array.from({ length: 6 }, pair);
  const observers = Array.from({ length: withReserve ? 8 : audited ? 6 : 4 }, pair);
  const seats = shuffled(holders.map((_, i) => i));
  const witnesses = shuffled([0, 1, 2, 3]);
  const auditors = shuffled([4, 5]);
  const reserves = shuffled([6, 7]);
  const groups = [0, 1].map(i => ({
    seats: seats.slice(i * 3, i * 3 + 3),
    witnesses: witnesses.slice(i * 2, i * 2 + 2),
    ...(audited ? { auditor: auditors[i] } : {}),
    ...(withReserve ? { reserve: reserves[i] } : {})
  }));
  const log = receipted ? journal(round, issuer, groups) : null;
  const working = new Map();
  const reports = new Map();
  const changed = new Set();
  const held = new Map();
  let finalized = false;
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
    if (!Number.isInteger(group) || !groups[group] || !Number.isInteger(witness) ||
        !(groups[group].witnesses.includes(witness) || groups[group].auditor === witness ||
          groups[group].reserve === witness))
      throw Error("wrong assignment");
    if (!Array.isArray(present) || Array.from(present).some((s, i) =>
      !groups[group].seats.includes(s) || (i > 0 && s <= present[i - 1])) ||
      Object.keys(present).length !== present.length) throw Error("invalid seats");
    if (!valid(observers[witness], roster(group, witness, present), signature))
      throw Error("invalid witness signature");
    const previous = reports.get(witness);
    if (previous) {
      if (previous.join() !== present.join()) {
        changed.add(group);
        throw Error("changed report");
      }
    } else {
      reports.set(witness, [...present]);
    }
    if (log) {
      const copy = savedReport({ group, witness, present, signature });
      working.set(witness, copy);
      return log.acknowledge(copy);
    }
  }

  // Synthetic fault injection is confined to publication in the receipt lab.
  const reviewEnd = 15;
  function publish(group, fault = null) {
    if (tick !== close || !Number.isInteger(group) || !groups[group])
      throw Error("publish at close");
    const snapshot = new Map(working);
    if (fault) {
      const { witness, kind } = fault;
      const copy = snapshot.get(witness);
      if (!copy || copy.group !== group) throw Error("invalid fault");
      if (kind === "omit") snapshot.delete(witness);
      else if (kind === "alter")
        snapshot.set(witness, { ...copy, present: copy.present.length ? [] : groups[group].seats });
      else throw Error("invalid fault");
    }
    const list = log.publish(group, snapshot);
    // The candidate and the decision must refer to exactly the same snapshot.
    for (const w of log.pins[group].assigned) {
      if (snapshot.has(w)) reports.set(w, [...snapshot.get(w).present]);
      else reports.delete(w);
    }
    return list;
  }

  function challenge(group, receipt) {
    if (!Number.isInteger(group) || !groups[group]) throw Error("unknown group");
    if (tick < close || tick >= reviewEnd) throw Error("outside challenge window");
    return log.challenge(group, receipt);
  }

  function issue(seat) {
    const serial = randomUUID();
    active.set(seat, serial);
    const fields = ["fictional-credential-v1", round, seat, serial, id(holders[seat]), expiry];
    return { fields, signature: seal(issuer, fields) };
  }

  function reason({ seats, witnesses: [a, b], auditor, reserve }, index) {
    const discrepancy = log?.reconcile(index);
    if (discrepancy) return discrepancy;
    if (changed.has(index)) return "changed report";
    if (!reports.has(a) || !reports.has(b)) return "missing report";
    if (reports.get(a).join() !== reports.get(b).join()) return "disagreement";
    if (audited && !reports.has(auditor)) return "missing auditor";
    if (audited && reports.get(auditor).join() !== reports.get(a).join()) return "audit conflict";
    if (withReserve && !reports.has(reserve)) return "missing reserve";
    if (withReserve && reports.get(reserve).join() !== reports.get(a).join()) return "reserve conflict";
    if (reports.get(a).length !== seats.length) return "incomplete";
  }

  function finalize() {
    if (tick < (log ? reviewEnd : close) || tick >= expiry) throw Error("outside issuance period");
    if (finalized) return { status: outcome, credentials: [] };
    finalized = true;
    const reasons = groups.map(reason);
    const first = reasons.find(Boolean);
    const credentials = [];
    groups.forEach((group, index) => {
      const problem = policy === "baseline" || policy === "round" ? first : reasons[index];
      for (const seat of group.seats) {
        if (problem) held.set(seat, reasons[index] ?? "round hold");
        else credentials.push(issue(seat));
      }
    });
    outcome = !first ? "sealed" : credentials.length ? "partial" : "hold: " + first;
    return { status: outcome, credentials };
  }

  // Review can release only the original seat using its frozen attendance record.
  const panel = [pair(), pair()];
  const cases = new Map();
  const helper = pair();
  const request = (seat, route) =>
    ["fictional-request-v1", round, seat, route, route === "assisted" ? id(helper) : null];
  function authorize(seat, route) {
    const fields = request(seat, route);
    return { seat, route, consent: seal(holders[seat], fields),
      delivery: route === "assisted" ? seal(helper, fields) : undefined };
  }
  function supportsSeat({ witnesses, auditor, reserve }, seat) {
    // Count only preassigned reports. Silence may be covered, dissent never is.
    const assigned = [...witnesses, auditor];
    if (withReserve) assigned.push(reserve);
    const received = assigned.filter(w => reports.has(w));
    if (!received.every(w => reports.get(w).includes(seat))) return false;
    if (withReserve) return received.length >= (policy === "unanimous" ? 4 : 3);
    return reports.has(auditor) && received.length >= (policy === "relaxed" ? 2 : 3);
  }

  function appeal({ seat, route, consent, delivery }) {
    if (!audited || !held.has(seat) || tick >= expiry) throw Error("no eligible hold");
    if (!["direct", "assisted"].includes(route)) throw Error("unknown route");
    const fields = request(seat, route);
    if (!valid(holders[seat], fields, consent) ||
        (route === "assisted" && !valid(helper, fields, delivery))) throw Error("consent required");
    if (!cases.has(seat)) {
      const index = groups.findIndex(group => group.seats.includes(seat));
      const supported = !log?.reconcile(index) && !changed.has(index) && supportsSeat(groups[index], seat);
      cases.set(seat, { ticket: randomUUID(), reason: held.get(seat), supported, status: "pending", votes: new Map() });
    }
    return inspect(seat);
  }

  function inspect(seat) {
    const record = cases.get(seat);
    if (!record) throw Error("unknown appeal");
    const { reason, supported, status } = record;
    return { reason, supported, status: tick >= expiry && status === "pending" ? "expired" : status };
  }

  const ballot = (seat, choice) =>
    ["fictional-appeal-v1", round, seat, cases.get(seat).ticket, choice, expiry];
  function vote(member, seat, choice) {
    return { member, seat, choice, signature: seal(panel[member], ballot(seat, choice)) };
  }
  function decide({ member, seat, choice, signature }) {
    const record = cases.get(seat);
    if (!record || inspect(seat).status !== "pending") throw Error("appeal closed");
    if (![0, 1].includes(member) || !["release", "deny", "recuse"].includes(choice) ||
        !valid(panel[member], ballot(seat, choice), signature)) throw Error("invalid ballot");
    if (record.votes.has(member)) throw Error("already reviewed");
    record.votes.set(member, choice);
    if (choice === "recuse") record.status = "recused";
    else if (record.votes.size === 2) {
      if (record.votes.get(0) !== record.votes.get(1)) record.status = "split";
      else if (choice === "deny") record.status = "denied";
      else if (!record.supported) record.status = "insufficient evidence";
      else {
        record.status = "released";
        held.delete(seat);
        return issue(seat);
      }
    }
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
    ...(log ? { pins: structuredClone(log.pins), publish, challenge } : {}),
    groups: structuredClone(groups), authorize, appeal, inspect, vote, decide, observe, submit, finalize, approve, review, present, redeem,
    advance(to) {
      if (!Number.isSafeInteger(to) || to < tick) throw Error("invalid clock");
      tick = to;
    }
  };
}
