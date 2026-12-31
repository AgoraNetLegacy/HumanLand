// Fictional detached evidence experiment. Not used by the application.
import crypto from "node:crypto";
import { canonicalJson,createPublicRecord,verifyPublicRecord } from "../lib/public-record.mjs";

export const FORMAT="humanland-pq-lab-receipt-v1";
export const SUITE="Ed25519+ML-DSA-65-AND";
const PURPOSE="fictional-public-record-integrity";
const MAX_DOCUMENT_BYTES=1024*1024;
export function requirePQRuntime(){
 const [major,minor]=process.versions.node.split(".").map(Number);
 if(major<24||(major===24&&minor<8)||typeof crypto.encapsulate!=="function"||typeof crypto.decapsulate!=="function")throw Error("The post-quantum lab requires Node 24.8 or later with native ML-KEM, ML-DSA and SLH-DSA support.");
}
function exact(value,keys){
 if(value===null||typeof value!=="object"||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const actual=Object.keys(value).sort(),expected=keys.slice().sort();
 return actual.length===expected.length&&actual.every((key,i)=>key===expected[i]);
}
function keyType(key,type,usage){
 if(!key||key.type!==usage||key.asymmetricKeyType!==type)throw Error("Wrong or missing "+type+" "+usage+" key.");
 return key;
}
function fingerprint(key){return crypto.createHash("sha512").update(key.export({type:"spki",format:"der"})).digest("hex")}
function fingerprints(keys){
 return {
  ed25519:fingerprint(keyType(keys?.ed25519,"ed25519","public")),
  mlDsa65:fingerprint(keyType(keys?.mlDsa65,"ml-dsa-65","public"))
 };
}
function statement(document,ids){
 verifyPublicRecord(document);
 const value={format:FORMAT,purpose:PURPOSE,suite:SUITE,document,keyFingerprints:ids};
 const bytes=Buffer.from(canonicalJson(value),"utf8");
 if(bytes.length>MAX_DOCUMENT_BYTES)throw Error("The fictional receipt is too large.");
 return {value,bytes};
}
function decodeSignature(value,length){
 if(typeof value!=="string"||value.length!==Math.ceil(length*4/3)||! /^[A-Za-z0-9_-]+$/.test(value))throw Error("Malformed detached signature.");
 const b=Buffer.from(value,"base64url");
 if(b.length!==length||b.toString("base64url")!==value)throw Error("Malformed detached signature.");
 return b;
}
export function createFictionalKeys(){
 requirePQRuntime();
 const classical=crypto.generateKeyPairSync("ed25519"),pq=crypto.generateKeyPairSync("ml-dsa-65");
 return {publicKeys:{ed25519:classical.publicKey,mlDsa65:pq.publicKey},privateKeys:{ed25519:classical.privateKey,mlDsa65:pq.privateKey}};
}
export function fictionalDocument(){
 return createPublicRecord({title:"Fictional post-quantum record",question:"Can independent readers detect an altered record?",findings:[{version:1,summary:"A synthetic public finding for the cryptography lab.",dissent:"No real participant or consent is represented.",nextStep:"Verify both signatures with separately supplied ephemeral public keys.",publishedAt:"2026-12-22T00:00:00.000Z",invalidatedAt:null}]});
}
export function createFictionalReceipt(document,privateKeys){
 const keys={ed25519:keyType(privateKeys?.ed25519,"ed25519","private"),mlDsa65:keyType(privateKeys?.mlDsa65,"ml-dsa-65","private")};
 const {value,bytes}=statement(document,fingerprints({ed25519:crypto.createPublicKey(keys.ed25519),mlDsa65:crypto.createPublicKey(keys.mlDsa65)}));
 return {...value,signatures:{ed25519:crypto.sign(null,bytes,keys.ed25519).toString("base64url"),mlDsa65:crypto.sign(null,bytes,keys.mlDsa65).toString("base64url")}};
}
/** Both keys must be independently obtained. Never trust a key embedded in a receipt.
 * This isolated fixture validates signatures, not consent, identity or freshness. */
export function verifyFictionalReceipt(receipt,publicKeys){
 if(!exact(receipt,["format","purpose","suite","document","keyFingerprints","signatures"])||receipt.format!==FORMAT||receipt.purpose!==PURPOSE||receipt.suite!==SUITE||!exact(receipt.keyFingerprints,["ed25519","mlDsa65"])||!exact(receipt.signatures,["ed25519","mlDsa65"]))throw Error("Unsupported or malformed fictional receipt; both signatures are required.");
 const ids=fingerprints(publicKeys);
 if(receipt.keyFingerprints.ed25519!==ids.ed25519||receipt.keyFingerprints.mlDsa65!==ids.mlDsa65)throw Error("The receipt does not match both independently supplied keys.");
 const {bytes}=statement(receipt.document,ids);
 const ed=decodeSignature(receipt.signatures.ed25519,64),pq=decodeSignature(receipt.signatures.mlDsa65,3309);
 const classicalOk=crypto.verify(null,bytes,publicKeys.ed25519,ed);
 const pqOk=crypto.verify(null,bytes,publicKeys.mlDsa65,pq);
 if(!classicalOk||!pqOk)throw Error("Both detached signatures must verify.");
 return {verified:true,suite:SUITE,proofOfHumanity:false,productionTrust:false};
}
