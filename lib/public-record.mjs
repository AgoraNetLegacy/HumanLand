import { createHash } from "node:crypto";

export const FORMAT = "humanland-public-record-v2";
const ALGORITHM = "SHA-256";
const CANONICALIZATION = "humanland-json-v1";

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
export function validateRecord(record) {
  if (!exactKeys(record, ["title", "question", "findings"]) || !string(record.title) || !string(record.question) || !Array.isArray(record.findings) || !record.findings.length || record.findings.length > 10000) throw new Error("Invalid public record.");
  const versions = new Set();
  for (const finding of record.findings) {
    if (!exactKeys(finding, ["version", "summary", "dissent", "nextStep", "publishedAt", "invalidatedAt"]) ||
      !Number.isSafeInteger(finding.version) || finding.version < 1 || versions.has(finding.version) ||
      !string(finding.summary) || !string(finding.dissent) || !string(finding.nextStep) ||
      !iso(finding.publishedAt) || !(finding.invalidatedAt === null || iso(finding.invalidatedAt))) throw new Error("Invalid public finding.");
    versions.add(finding.version);
  }
  return record;
}
export function recordDigest(record) {
  validateRecord(record);
  return createHash("sha256").update(canonicalJson({ format: FORMAT, record }), "utf8").digest("hex");
}
export function createPublicRecord(record) {
  const digest = recordDigest(record);
  return { format: FORMAT, record, manifest: { algorithm: ALGORITHM, canonicalization: CANONICALIZATION, digest } };
}
export function verifyPublicRecord(document, expectedDigest) {
  if (!exactKeys(document, ["format", "record", "manifest"]) || document.format !== FORMAT ||
    !exactKeys(document.manifest, ["algorithm", "canonicalization", "digest"]) ||
    document.manifest.algorithm !== ALGORITHM || document.manifest.canonicalization !== CANONICALIZATION ||
    typeof document.manifest.digest !== "string" || !/^[a-f0-9]{64}$/.test(document.manifest.digest)) throw new Error("Unsupported or malformed public record.");
  if (expectedDigest !== undefined && (typeof expectedDigest !== "string" || !/^[a-f0-9]{64}$/.test(expectedDigest))) throw new Error("Expected digest must be 64 lowercase hexadecimal characters.");
  const actual = recordDigest(document.record);
  if (actual !== document.manifest.digest) throw new Error("The record does not match its included digest.");
  if (expectedDigest !== undefined && actual !== expectedDigest) throw new Error("The record does not match the independently supplied digest.");
  return { digest: actual, matchedIndependentDigest: expectedDigest !== undefined };
}
