import crypto from "node:crypto";
import { requirePQRuntime } from "./receipt.mjs";

// Alternative parameter set from the standardized hash-based signature family.
// Standalone candidate experiment; no production key or receipt uses it.
export function probeSlhDsa(){
 requirePQRuntime();
 const algorithm="slh-dsa-sha2-192s";
 const {publicKey,privateKey}=crypto.generateKeyPairSync(algorithm);
 const other=crypto.generateKeyPairSync(algorithm);
 const message=Buffer.from("humanland:slh-dsa-lab:v1:fictional-evidence","utf8");
 const signature=crypto.sign(null,message,privateKey);
 const changed=Buffer.from(message);changed[changed.length-1]^=1;
 const corrupt=Buffer.from(signature);corrupt[0]^=1;
 const verified=crypto.verify(null,message,publicKey,signature),
  alteredMessageRejected=!crypto.verify(null,changed,publicKey,signature),
  alteredSignatureRejected=!crypto.verify(null,message,publicKey,corrupt),
  wrongKeyRejected=!crypto.verify(null,message,other.publicKey,signature);
 if(!verified||!alteredMessageRejected||!alteredSignatureRejected||!wrongKeyRejected)throw Error("SLH-DSA lab verification properties did not hold.");
 return {algorithm:"SLH-DSA-SHA2-192s",verified,alteredMessageRejected,alteredSignatureRejected,wrongKeyRejected,signatureBytes:signature.length,publicKeySpkiBytes:publicKey.export({type:"spki",format:"der"}).length,productionKey:false};
}

// One synthetic, in-memory AEAD exercise with a new random key and IV. This is
// not a persistent envelope format, database encryption or key-management system.
export function probeAuthenticatedEncryption(){
 const key=crypto.randomBytes(32),wrongKey=crypto.randomBytes(32),iv=crypto.randomBytes(12);
 const aad=Buffer.from("humanland:synthetic-storage-lab:v1","utf8");
 const plaintext=Buffer.from("Fictional private discussion record. No real user data.","utf8");
 let recovered;
 try{
  const cipher=crypto.createCipheriv("aes-256-gcm",key,iv,{authTagLength:16});
  cipher.setAAD(aad);
  const ciphertext=Buffer.concat([cipher.update(plaintext),cipher.final()]),tag=cipher.getAuthTag();
  const decrypt=(k,v,ct,authTag,metadata)=>{
   const decipher=crypto.createDecipheriv("aes-256-gcm",k,v,{authTagLength:16});
   decipher.setAAD(metadata);decipher.setAuthTag(authTag);
   const partial=decipher.update(ct);
   let final;
   try{final=decipher.final();return Buffer.concat([partial,final])}
   finally{partial.fill(0);final?.fill(0)}
  };
  recovered=decrypt(key,iv,ciphertext,tag,aad);
  const roundTrip=crypto.timingSafeEqual(plaintext,recovered);
  const flip=b=>{const v=Buffer.from(b);v[0]^=1;return v};
  const rejected=(k,v,ct,t,m)=>{
   let result;
   try{result=decrypt(k,v,ct,t,m);return false}
   catch{return true}
   finally{result?.fill(0)}
  };
  const wrongKeyRejected=rejected(wrongKey,iv,ciphertext,tag,aad),
   alteredCiphertextRejected=rejected(key,iv,flip(ciphertext),tag,aad),
   alteredTagRejected=rejected(key,iv,ciphertext,flip(tag),aad),
   alteredMetadataRejected=rejected(key,iv,ciphertext,tag,flip(aad)),
   alteredIvRejected=rejected(key,flip(iv),ciphertext,tag,aad);
  if(!roundTrip||!wrongKeyRejected||!alteredCiphertextRejected||!alteredTagRejected||!alteredMetadataRejected||!alteredIvRejected)throw Error("AES-GCM lab authentication properties did not hold.");
  return {algorithm:"AES-256-GCM",roundTrip,wrongKeyRejected,alteredCiphertextRejected,alteredTagRejected,alteredMetadataRejected,alteredIvRejected,keyBytes:key.length,ivBytes:iv.length,tagBytes:tag.length,storageProtected:false};
 }finally{key.fill(0);wrongKey.fill(0);plaintext.fill(0);recovered?.fill(0)}
}
