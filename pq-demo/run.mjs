import { createFictionalKeys,createFictionalReceipt,fictionalDocument,requirePQRuntime,verifyFictionalReceipt } from "./receipt.mjs";
import { probeKem } from "./kem.mjs";
import { probeSlhDsa,probeAuthenticatedEncryption } from "./additional-primitives.mjs";
import { probeHybridTls } from "./tls.mjs";
try{
 requirePQRuntime();
 const keys=createFictionalKeys(),receipt=createFictionalReceipt(fictionalDocument(),keys.privateKeys);
 const verification=verifyFictionalReceipt(receipt,keys.publicKeys);
 const kem=probeKem(),slhDsa=probeSlhDsa(),authenticatedEncryption=probeAuthenticatedEncryption(),tls=await probeHybridTls();
 console.log(JSON.stringify({mode:"local-fictional-post-quantum-lab",node:process.version,openssl:process.versions.openssl,receipt:verification,kem,slhDsa,authenticatedEncryption,tls,productionProtected:false,actualHumanityVerified:false,temporaryTlsKeyFilesRemoved:true,receiptKeysExported:false},null,2));
}catch(error){console.error("Post-quantum lab failed: "+(error instanceof Error?error.message:"Unknown error"));process.exitCode=1}
