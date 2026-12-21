import { WorkshopError } from "./workshop";

// A per-request guard, not a traffic-rate or identity guarantee.
export const MAX_JSON_BYTES = 131072;
export async function readJsonLimited(request: Request): Promise<any> {
  const rawLength = request.headers.get("content-length");
  if (rawLength !== null && (!/^\d+$/.test(rawLength) || Number(rawLength) > MAX_JSON_BYTES)) {
    throw new WorkshopError("Request is too large.", 413);
  }
  if (!request.body) throw new WorkshopError("A JSON request is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_JSON_BYTES) {
        void reader.cancel();
        throw new WorkshopError("Request is too large.", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const value:unknown = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value;
  } catch { throw new WorkshopError("A valid JSON object is required."); }
}
