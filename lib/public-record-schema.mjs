export const FORMAT = "humanland-public-record-v2";
export const ALGORITHM = "SHA-256";
export const CANONICALIZATION = "humanland-json-v1";

/** Deterministic JSON for the deliberately small, public record schema. */
export function canonicalJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isSafeInteger(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype) {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  }
  throw new Error("The record contains an unsupported value.");
}
function exactKeys(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value).sort();
  return actual.length === keys.length && actual.every((key, index) => key === [...keys].sort()[index]);
}
function string(value, max = 4000) {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}
function iso(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
const TRACKED_FORMAT = "humanland-public-record-v3";
export function recordFormat(record) {
  return Array.isArray(record?.findings) && record.findings.some(f => f && Object.hasOwn(f, "tracking")) ? TRACKED_FORMAT : FORMAT;
}

function validateTracking(finding, previous) {
  const t = finding.tracking;
  if (!exactKeys(t, ["kind", "baseVersion", "note", "reviewAt"]) || !iso(t.reviewAt)) throw new Error("Invalid finding metadata.");
  if (finding.version === 1) {
    if (t.kind !== "ORIGINAL" || t.baseVersion !== null || t.note !== null) throw new Error("Invalid original finding.");
  } else {
    if (!["FOLLOW_UP", "CORRECTION", "REVISED"].includes(t.kind) || !previous || t.baseVersion !== previous.version ||
        !string(t.note, 1000) || !t.note.trim()) throw new Error("Invalid finding update.");
    if (t.kind === "REVISED" ? !previous.invalidatedAt : previous.invalidatedAt !== finding.invalidatedAt)
      throw new Error("Invalid revision history.");
    if (t.kind === "CORRECTION" && previous.tracking && previous.tracking.reviewAt !== t.reviewAt) throw new Error("Correction changed the review date.");
  }
  if (t.kind !== "CORRECTION" || !previous?.tracking) {
    if (Date.parse(t.reviewAt) - Date.parse(finding.publishedAt) !== 30 * 86400000) throw new Error("Invalid follow-up date.");
  }
}

export function validateRecord(record) {
  if (!exactKeys(record, ["title", "question", "findings"]) || !string(record.title) || !string(record.question) || !Array.isArray(record.findings) || !record.findings.length || record.findings.length > 10000) throw new Error("Invalid public record.");
  const versions = new Set();
  const tracked = recordFormat(record) === TRACKED_FORMAT;
  let legacy = false;
  for (const [index, finding] of record.findings.entries()) {
    const keys = ["version", "summary", "dissent", "nextStep", "publishedAt", "invalidatedAt"];
    const hasTracking = !!finding && Object.hasOwn(finding, "tracking");
    if (hasTracking) keys.push("tracking");
    if (!exactKeys(finding, keys) ||
      !Number.isSafeInteger(finding.version) || finding.version < 1 || versions.has(finding.version) ||
      !string(finding.summary) || !string(finding.dissent) || !string(finding.nextStep) ||
      !iso(finding.publishedAt) || !(finding.invalidatedAt === null || iso(finding.invalidatedAt))) throw new Error("Invalid public finding.");
    // V3 is a complete newest-first history. Older v2 entries can precede the first tracked change.
    if (tracked) {
      if (finding.version !== record.findings.length - index || (legacy && hasTracking)) throw new Error("Invalid finding history.");
      if (hasTracking) validateTracking(finding, record.findings[index + 1]);
      else legacy = true;
    }
    versions.add(finding.version);
  }
  return record;
}
// Shared validation for the offline CLI and browser; no network or Node APIs.
export function validatedPublicDocument(document, expectedDigest) {
  if (!exactKeys(document, ["format", "record", "manifest"]) || document.format !== recordFormat(document.record) ||
    !exactKeys(document.manifest, ["algorithm", "canonicalization", "digest"]) ||
    document.manifest.algorithm !== ALGORITHM || document.manifest.canonicalization !== CANONICALIZATION ||
    typeof document.manifest.digest !== "string" || !/^[a-f0-9]{64}$/.test(document.manifest.digest)) throw new Error("Unsupported or malformed public record.");
  if (expectedDigest !== undefined && (typeof expectedDigest !== "string" || !/^[a-f0-9]{64}$/.test(expectedDigest))) throw new Error("Expected digest must be 64 lowercase hexadecimal characters.");
  validateRecord(document.record);
  return document;
}
export function compareRecordDigest(actual, includedDigest, expectedDigest) {
  if (actual !== includedDigest) throw new Error("The record does not match its included digest.");
  if (expectedDigest !== undefined && actual !== expectedDigest) throw new Error("The record does not match the independently supplied digest.");
  return { digest: actual, matchedIndependentDigest: expectedDigest !== undefined };
}
