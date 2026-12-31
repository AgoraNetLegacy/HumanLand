import crypto from "node:crypto";
import { requirePQRuntime } from "./receipt.mjs";

/** Standardized ML-KEM exercise, not a transport or custom encryption protocol. */
export function probeKem(){
 requirePQRuntime();
 const {publicKey,privateKey}=crypto.generateKeyPairSync("ml-kem-768");
 const unrelated=crypto.generateKeyPairSync("ml-kem-768");
 const {sharedKey,ciphertext}=crypto.encapsulate(publicKey);
 const received=crypto.decapsulate(privateKey,ciphertext);
 const wrongKey=crypto.decapsulate(unrelated.privateKey,ciphertext);
 const changed=Buffer.from(ciphertext);changed[0]^=1;
 const wrongCiphertext=crypto.decapsulate(privateKey,changed);
 try{
  const match=crypto.timingSafeEqual(sharedKey,received),
   unrelatedKeyMatch=crypto.timingSafeEqual(sharedKey,wrongKey),
   alteredCiphertextMatch=crypto.timingSafeEqual(sharedKey,wrongCiphertext);
  if(!match||unrelatedKeyMatch||alteredCiphertextMatch)throw Error("The ML-KEM exercise did not satisfy its expected properties.");
  return {algorithm:"ML-KEM-768",matchedSecret:match,unrelatedKeyMatch,alteredCiphertextMatch,encapsulationBytes:ciphertext.length,sharedSecretBytes:sharedKey.length};
 }finally{
  // Best-effort cleanup of these buffers, not a guarantee of native-memory erasure.
  for(const secret of [sharedKey,received,wrongKey,wrongCiphertext])secret.fill(0);
 }
}
