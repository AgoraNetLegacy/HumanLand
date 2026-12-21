#!/usr/bin/env node
import { readFile, stat } from "node:fs/promises";
import { verifyPublicRecord } from "../lib/public-record.mjs";

const args = process.argv.slice(2);
if (args.length !== 1 && !(args.length === 3 && args[1] === "--expected")) {
  console.error("Usage: node scripts/verify-record.mjs <record.json> [--expected <digest>]");
  process.exit(2);
}
try {
  const size = (await stat(args[0])).size;
  if (size > 5 * 1024 * 1024) throw new Error("The file exceeds the 5 MB verification limit.");
  const document = JSON.parse(await readFile(args[0], "utf8"));
  const result = verifyPublicRecord(document, args[2]);
  console.log("The record matches its included digest.");
  console.log("SHA-256: " + result.digest);
  if (result.matchedIndependentDigest) console.log("The record also matches the independently supplied digest.");
  else console.log("No independent digest was supplied. Anyone who can replace the file can also replace its included digest.");
  console.log("This check does not establish who created the record or whether its claims are true.");
} catch (error) {
  console.error("Verification failed: " + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
}
