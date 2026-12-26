// Public verification needs only an already trusted round pin and JSON copies.
import { createHash, sign, verify } from "node:crypto";

const bytes = value => Buffer.from(JSON.stringify(value));
const hex = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const receiptTag = "fictional-report-receipt-v1";
const listTag = "fictional-report-list-v1";

function digest({ group, witness, present, signature }) {
  return createHash("sha256").update(bytes([
    "fictional-observation-v1", group, witness, present, signature
  ])).digest("hex");
}

export function savedReport({ group, witness, present, signature }) {
  return { group, witness, present: [...present], signature: signature.toString("hex") };
}

function authentic(pin, item, tag) {
  try {
    return Array.isArray(item.fields) && item.fields[0] === tag &&
      item.fields[1] === pin.round && item.fields[2] === pin.group &&
      typeof item.signature === "string" && /^[0-9a-f]{128}$/.test(item.signature) &&
      verify(null, bytes(item.fields), pin.publicKey, Buffer.from(item.signature, "hex"));
  } catch {
    return false;
  }
}

function validList(pin, list) {
  if (!authentic(pin, list, listTag) || list.fields.length !== 4) return false;
  const rows = list.fields[3];
  return Array.isArray(rows) && rows.length <= pin.assigned.length &&
    rows.every((row, i) => Array.isArray(row) && row.length === 2 &&
      pin.assigned.includes(row[0]) && (!i || row[0] > rows[i - 1][0]) && hex(row[1]));
}

export function checkInclusion(pin, receipt, list) {
  if (!authentic(pin, receipt, receiptTag) || receipt.fields.length !== 5 ||
      !pin.assigned.includes(receipt.fields[3]) || !hex(receipt.fields[4])) return "invalid receipt";
  if (!validList(pin, list)) return "unverified list";
  const entry = list.fields[3].find(([w]) => w === receipt.fields[3]);
  if (!entry) return "omitted";
  return entry[1] === receipt.fields[4] ? "included" : "conflict";
}

export function checkReport(pin, report, receipt, list) {
  const status = checkInclusion(pin, receipt, list);
  if (status === "invalid receipt") return status;
  if (!report || report.group !== pin.group || report.witness !== receipt.fields[3] ||
      digest(report) !== receipt.fields[4]) return "different report";
  return status;
}

// The journal models a retained copy separate from the working attendance map.
// There is no separate operator or durable store in this fictional exercise.
export function journal(round, issuer, groups) {
  const publicKey = issuer.publicKey.export({ type: "spki", format: "pem" });
  const pins = groups.map(({ witnesses, auditor, reserve }, group) =>
    ({ publicKey, round, group, assigned: [...witnesses, auditor, reserve] }));
  const copies = new Map();
  const lists = new Map();
  const blocked = new Set();
  function signed(fields) {
    return { fields, signature: sign(null, bytes(fields), issuer.privateKey).toString("hex") };
  }
  function acknowledge(report) {
    const { group, witness } = report;
    if (!copies.has(witness))
      copies.set(witness, signed([receiptTag, round, group, witness, digest(report)]));
    return structuredClone(copies.get(witness));
  }
  function publish(group, working) {
    if (lists.has(group)) throw Error("list already frozen");
    const entries = pins[group].assigned.filter(w => working.has(w))
      .sort((a, b) => a - b).map(w => [w, digest(working.get(w))]);
    const list = signed([listTag, round, group, entries]);
    lists.set(group, list);
    return structuredClone(list);
  }
  function challenge(group, receipt) {
    const result = checkInclusion(pins[group], receipt, lists.get(group));
    if (result === "omitted" || result === "conflict") blocked.add(group);
    return result;
  }
  function reconcile(group) {
    const pin = pins[group];
    const list = lists.get(group);
    if (!validList(pin, list)) return "unverified list";
    const expected = pin.assigned.filter(w => copies.has(w));
    if (blocked.has(group) || list.fields[3].length !== expected.length ||
        expected.some(w => checkInclusion(pin, copies.get(w), list) !== "included"))
      return "receipt discrepancy";
  }
  return { pins: structuredClone(pins), acknowledge, publish, challenge, reconcile };
}
