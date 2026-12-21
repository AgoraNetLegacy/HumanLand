import { describe,it,expect } from "vitest";
import { createPublicRecord, verifyPublicRecord, canonicalJson } from "../lib/public-record.mjs";
const fixture = () => ({
 title:"A council question",
 question:"How can residents follow a commitment?",
 findings:[{version:1,summary:"A public conclusion",dissent:"Some details remain uncertain",nextStep:"Review next month",publishedAt:"2026-12-20T00:00:00.000Z",invalidatedAt:null}]
});
describe("public record verification",()=>{
 it("verifies a public record and an independently supplied digest",()=>{
  const document=createPublicRecord(fixture());
  expect(verifyPublicRecord(document,document.manifest.digest).matchedIndependentDigest).toBe(true);
  expect(verifyPublicRecord(document).matchedIndependentDigest).toBe(false);
 });
 it("detects a changed finding and separately detects a replaced file against a trusted digest",()=>{
  const original=createPublicRecord(fixture());
  const modified=structuredClone(original);modified.record.findings[0].summary="Different result";
  expect(()=>verifyPublicRecord(modified)).toThrow("included digest");
  const replacement=createPublicRecord(modified.record);
  expect(verifyPublicRecord(replacement).matchedIndependentDigest).toBe(false);
  expect(()=>verifyPublicRecord(replacement,original.manifest.digest)).toThrow("independently supplied digest");
 });
 it("canonicalizes object keys and rejects unsupported values or unexpected private fields",()=>{
  expect(canonicalJson({b:2,a:1})).toBe(canonicalJson({a:1,b:2}));
  expect(()=>canonicalJson({field:undefined})).toThrow("unsupported");
  expect(()=>createPublicRecord({...fixture(),privateNotes:"secret"} as ReturnType<typeof fixture>)).toThrow("Invalid public record");
 });
 it("preserves reopening status and rejects duplicate versions or invalid dates",()=>{
  const record=fixture();record.findings[0].invalidatedAt="2026-12-21T00:00:00.000Z" as never;
  expect(verifyPublicRecord(createPublicRecord(record)).digest).toHaveLength(64);
  expect(()=>createPublicRecord({...record,findings:[...record.findings,...record.findings]})).toThrow("Invalid public finding");
  expect(()=>createPublicRecord({...record,findings:[{...record.findings[0],publishedAt:"yesterday"}]})).toThrow("Invalid public finding");
 });
});
