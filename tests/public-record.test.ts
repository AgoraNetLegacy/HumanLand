import { describe,it,expect } from "vitest";
import { createPublicRecord, verifyPublicRecord, canonicalJson } from "../lib/public-record.mjs";
import { verifyPublicRecordInBrowser } from "../lib/public-record-browser.mjs";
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

describe("browser-local verification",()=>{
 it("matches the offline verifier, including unicode and reordered fields",async()=>{
  const record=fixture();record.findings[0].summary="A café — 例";
  const document=createPublicRecord(record);
  expect(await verifyPublicRecordInBrowser(document,document.manifest.digest)).toEqual(verifyPublicRecord(document,document.manifest.digest));
  expect(await verifyPublicRecordInBrowser(document)).toEqual(verifyPublicRecord(document));
 });
 it("rejects altered, rehashed and malformed records",async()=>{
  const original=createPublicRecord(fixture());
  const altered=structuredClone(original);altered.record.findings[0].summary="Different conclusion";
  await expect(verifyPublicRecordInBrowser(altered)).rejects.toThrow("included digest");
  await expect(verifyPublicRecordInBrowser(createPublicRecord(altered.record),original.manifest.digest)).rejects.toThrow("independently supplied digest");
  await expect(verifyPublicRecordInBrowser({...original,privateNotes:"not public"})).rejects.toThrow("malformed");
  await expect(verifyPublicRecordInBrowser(original,"bad")).rejects.toThrow("Expected digest");
 });
});

describe("versioned finding history",()=>{
 const original={...fixture().findings[0],tracking:{kind:"ORIGINAL",note:null,baseVersion:null,reviewAt:"2027-01-19T00:00:00.000Z"}};
 const update={...original,version:2,publishedAt:"2026-12-22T00:00:00.000Z",
  tracking:{kind:"CORRECTION",note:"Corrected the test date",baseVersion:1,reviewAt:original.tracking.reviewAt}};
 it("keeps the legacy format and verifies corrections in both readers",async()=>{
  expect(createPublicRecord(fixture()).format).toBe("humanland-public-record-v2");
  const doc=createPublicRecord({...fixture(),findings:[update,original]});
  expect(doc.format).toBe("humanland-public-record-v3");
  expect(await verifyPublicRecordInBrowser(doc)).toEqual(verifyPublicRecord(doc));
  expect(()=>verifyPublicRecord({...doc,format:"humanland-public-record-v2"})).toThrow("malformed");
  const edited=structuredClone(doc);
  edited.record.findings[0].tracking!.note="Replaced";
  await expect(verifyPublicRecordInBrowser(edited)).rejects.toThrow("included digest");
  expect(()=>verifyPublicRecord(edited)).toThrow("included digest");
 });
 it("accepts a new follow-up on a legacy record without rewriting the old version",async()=>{
  const follow={...update,tracking:{...update.tracking,kind:"FOLLOW_UP",reviewAt:"2027-01-21T00:00:00.000Z"}};
  const doc=createPublicRecord({...fixture(),findings:[follow,...fixture().findings]});
  expect(doc.record.findings[1]).toEqual(fixture().findings[0]);
  expect(await verifyPublicRecordInBrowser(doc)).toEqual(verifyPublicRecord(doc));
 });
 it("rejects missing or reordered versions, private fields and inconsistent review dates",()=>{
  for(const findings of [[update],[original,update],[{...update,tracking:undefined},original]]){
   expect(()=>createPublicRecord({...fixture(),findings})).toThrow();
  }
  for(const patch of [{baseVersion:2},{note:"  "},{note:"x".repeat(1001)},{vote:"Yes"},{kind:"REVISED"},{kind:"OTHER"},{reviewAt:"2027-01-21T00:00:00.000Z"}]){
   expect(()=>createPublicRecord({...fixture(),findings:[{...update,tracking:{...update.tracking,...patch}},original]})).toThrow();
  }
 });
});
