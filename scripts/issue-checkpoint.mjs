import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {read} from "./issue-file.mjs";
import {maxBytes,checkMessage} from "../lib/issues/directory.ts";
import {chain,issue,publicKey,hex,compare,checkSnapshot,CheckpointError} from "../lib/issues/checkpoints.ts";

function write(path,value){
  const data=JSON.stringify(value);
  if(Buffer.byteLength(data)>maxBytes)throw Error();
  writeFileSync(path,data,{flag:"wx",mode:0o600});
}
async function run([action,path,...args]){
  if(action==="keys"&&path&&!args.length){
    const pair=await crypto.subtle.generateKey("Ed25519",true,["sign","verify"]);
    mkdirSync(path,{mode:0o700});
    write(join(path,"private.json"),await crypto.subtle.exportKey("jwk",pair.privateKey));
    write(join(path,"public.json"),{ed25519:hex(await crypto.subtle.exportKey("raw",pair.publicKey))});
    console.log("Keep private.json outside the repository and mirrors. Distribute public.json separately.");
    return;
  }
  if(action==="sign"&&args.length>=3){
    const [snapshot,previous,output,...holds]=args;
    const jwk=read(path);
    const key=await crypto.subtle.importKey("jwk",jwk,"Ed25519",false,["sign"]);
    const pub=await publicKey({ed25519:Buffer.from(jwk.x,"base64url").toString("hex")});
    const prior=previous==="new"?undefined:await chain(read(previous),pub);
    const rows=await issue(read(snapshot),prior,holds,key);
    const checked=await chain(rows,pub);
    write(output,rows);
    console.log("Signed release",rows.length,checked.digest);
    return;
  }
  if(action==="check"&&(args.length===2||args.length===3)){
    const [snapshot,release,saved]=args;
    const key=await publicKey(read(path));
    const current=await chain(read(release),key);
    console.log("Signature checked · release",current.history.length,current.digest);
    console.log(saved?compare(current,await chain(read(saved),key)):"No saved checkpoint");
    console.log("Snapshot matches",await checkSnapshot(read(snapshot),current));
    console.log("Freshness unknown beyond the supplied evidence.");
    return;
  }
  throw new CheckpointError("Expected keys NEW_DIR, sign PRIVATE SNAPSHOT PREVIOUS_OR_new OUTPUT [HOLD_ID ...] or check PUBLIC SNAPSHOT RELEASE [SAVED].");
}
try{await run(process.argv.slice(2))}
catch(e){
  console.error(e instanceof CheckpointError?e.message:e.code==="EEXIST"?"Choose a new output path.":
    "Checkpoint operation failed. Check keys, chain and files. "+checkMessage(e));
  process.exitCode=1;
}
