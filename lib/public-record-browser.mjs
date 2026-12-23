import { canonicalJson, validatedPublicDocument, compareRecordDigest } from "./public-record-schema.mjs";

// Browser-local verification. The document and reference digest are never submitted.
export async function verifyPublicRecordInBrowser(document, expectedDigest) {
  validatedPublicDocument(document, expectedDigest);
  if (!globalThis.crypto?.subtle) throw new Error("Local cryptography requires a secure browser context (localhost or HTTPS).");
  const bytes = new TextEncoder().encode(canonicalJson({ format: document.format, record: document.record }));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  return compareRecordDigest(actual, document.manifest.digest, expectedDigest);
}
