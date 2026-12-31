import { createHash } from "node:crypto";
import { FORMAT, recordFormat, ALGORITHM, CANONICALIZATION, canonicalJson, validateRecord, validatedPublicDocument, compareRecordDigest } from "./public-record-schema.mjs";
export { FORMAT, canonicalJson, validateRecord };
export function recordDigest(record) {
  validateRecord(record);
  return createHash("sha256").update(canonicalJson({ format: recordFormat(record), record }), "utf8").digest("hex");
}
export function createPublicRecord(record) {
  const digest = recordDigest(record);
  return { format: recordFormat(record), record, manifest: { algorithm: ALGORITHM, canonicalization: CANONICALIZATION, digest } };
}
export function verifyPublicRecord(document, expectedDigest) {
  validatedPublicDocument(document, expectedDigest);
  return compareRecordDigest(recordDigest(document.record), document.manifest.digest, expectedDigest);
}
