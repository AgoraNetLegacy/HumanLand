import test from "node:test";
import assert from "node:assert/strict";
import { createPublicRecord } from "../../lib/public-record.mjs";
import { createFictionalKeys,createFictionalReceipt,fictionalDocument,verifyFictionalReceipt,SUITE } from "../receipt.mjs";
import { probeKem } from "../kem.mjs";
import { probeSlhDsa,probeAuthenticatedEncryption } from "../additional-primitives.mjs";
import { probeHybridTls } from "../tls.mjs";
const keys=createFictionalKeys(),receipt=createFictionalReceipt(fictionalDocument(),keys.privateKeys);
test("both independently supplied keys validate the same versioned fictional record",()=>{
 assert.deepEqual(verifyFictionalReceipt(receipt,keys.publicKeys),{verified:true,suite:SUITE,proofOfHumanity:false,productionTrust:false});
 assert.throws(()=>verifyFictionalReceipt(receipt,{}),/missing/);
 const foreign=createFictionalKeys();
 assert.throws(()=>verifyFictionalReceipt(receipt,foreign.publicKeys),/independently supplied keys/);
 assert.throws(()=>verifyFictionalReceipt(receipt,{ed25519:keys.publicKeys.ed25519,mlDsa65:foreign.publicKeys.mlDsa65}),/independently supplied keys/);
});
test("rejects tampering even after recomputing the original public SHA-256 record manifest",()=>{
 const modified=structuredClone(receipt);
 modified.document.record.findings[0].summary="Modified fictional finding";
 assert.throws(()=>verifyFictionalReceipt(modified,keys.publicKeys),/included digest/);
 modified.document=createPublicRecord(modified.document.record);
 assert.throws(()=>verifyFictionalReceipt(modified,keys.publicKeys),/Both detached signatures/);
});
test("fails closed on signature stripping, algorithm downgrade, wrong purpose and unknown data",()=>{
 for(const modified of [
  {...receipt,suite:"Ed25519"},
  {...receipt,format:"humanland-pq-lab-receipt-v0"},
  {...receipt,purpose:"some-other-action"},
  {...receipt,signatures:{ed25519:receipt.signatures.ed25519}},
  {...receipt,signatures:{mlDsa65:receipt.signatures.mlDsa65}},
  {...receipt,publicKeys:keys.publicKeys}
 ])assert.throws(()=>verifyFictionalReceipt(modified,keys.publicKeys),/Unsupported or malformed/);
 for(const key of ["ed25519","mlDsa65"]){
  const modified=structuredClone(receipt);const bytes=Buffer.from(modified.signatures[key],"base64url");bytes[0]^=1;
  modified.signatures[key]=bytes.toString("base64url");
  assert.throws(()=>verifyFictionalReceipt(modified,keys.publicKeys),/Both detached signatures/);
 }
 const malformed=structuredClone(receipt);malformed.signatures.mlDsa65+="=";
 assert.throws(()=>verifyFictionalReceipt(malformed,keys.publicKeys),/Malformed detached signature/);
});
test("ML-KEM establishes the same secret only for the tested key and unmodified encapsulation",()=>{
 const result=probeKem();
 assert.equal(result.matchedSecret,true);assert.equal(result.unrelatedKeyMatch,false);assert.equal(result.alteredCiphertextMatch,false);assert.equal(result.sharedSecretBytes,32);
});
test("actual loopback TLS negotiates hybrid key agreement and rejects a classical-only client",{timeout:15000},async()=>{
 const result=await probeHybridTls();assert.equal(result.protocol,"TLSv1.3");assert.equal(result.negotiatedGroup,"X25519MLKEM768");
 assert.equal(result.classicalOnlyRejected,true);assert.equal(result.authenticatedCertificate,true);assert.equal(result.deploymentProtected,false);
});

test("standardized SLH-DSA alternative verifies and rejects wrong key, altered data and signature",{timeout:15000},()=>{
 const result=probeSlhDsa();assert.equal(result.algorithm,"SLH-DSA-SHA2-192s");
 assert.equal(result.verified,true);assert.equal(result.wrongKeyRejected,true);assert.equal(result.alteredMessageRejected,true);assert.equal(result.alteredSignatureRejected,true);
 assert.equal(result.signatureBytes,16224);assert.equal(result.productionKey,false);
});
test("AES-256-GCM authenticated encryption checks ciphertext, key, tag, IV and associated metadata",()=>{
 const result=probeAuthenticatedEncryption();
 assert.equal(result.roundTrip,true);assert.equal(result.wrongKeyRejected,true);assert.equal(result.alteredCiphertextRejected,true);
 assert.equal(result.alteredTagRejected,true);assert.equal(result.alteredMetadataRejected,true);assert.equal(result.alteredIvRejected,true);
 assert.deepEqual([result.keyBytes,result.ivBytes,result.tagBytes],[32,12,16]);assert.equal(result.storageProtected,false);
});
