import {pathToFileURL} from "node:url";
// Copy only reviewed runtime sources. No recursive checkout copy, archive,
// database, private key, dependency install or generated executable.
import {createHash} from "node:crypto";
import {lstatSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";

const sources=[
  "LICENSE","docs/OFFLINE-RESTORE.md",
  "lib/public-record-schema.mjs","lib/workshop-error.ts",
  "lib/issues/checkpoints.ts","lib/issues/correction-fields.ts","lib/issues/directory.ts",
  "lib/issues/offline-reader.ts","lib/issues/public-edition.ts","lib/issues/recovery.ts",
  "lib/issues/releases.json","scripts/issue-file.mjs","scripts/issue-mirror.mjs",
  "scripts/issue-recovery.mjs"
];
const digest=data=>createHash("sha256").update(data).digest("hex");

export function buildReader(folder){
  mkdirSync(folder,{mode:0o700});
  for(const sub of ["docs","lib","lib/issues","scripts"])mkdirSync(join(folder,sub),{mode:0o700});
  const sums=[];
  function add(name,data){
    const dest=join(folder,name);
    writeFileSync(dest,data,{flag:"wx",mode:0o600});
    if(digest(readFileSync(dest))!==digest(data))throw Error();
    sums.push(digest(data)+"  "+name+"\n");
  }
  add("package.json",'{"private":true,"type":"module"}\n');
  for(const name of sources){
    const path=new URL("../"+name,import.meta.url);
    if(!lstatSync(path).isFile())throw Error();
    add(name,readFileSync(path));
  }
  const list=sums.join("");
  writeFileSync(join(folder,"SHA256SUMS"),list,{flag:"wx",mode:0o600});
  return digest(list);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    if(process.argv.length!==3)throw Error();
    console.log("Reader SHA256SUMS digest",buildReader(process.argv[2]));
    console.log("Authenticate this digest separately. Read docs/OFFLINE-RESTORE.md before use.");
  }catch{
    console.error("Use an unused output directory and an intact checkout. Discard incomplete output.");
    process.exitCode=1;
  }
}
