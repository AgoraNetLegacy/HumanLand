// Read-only developer preview. Never writes the release file or participant data.
import {isDeepStrictEqual} from "node:util";
import {readFileSync} from "node:fs";
import {catalogue} from "../lib/issues/catalogue.ts";
import {preview,checkRelease} from "../lib/issues/edition.ts";

const [id,version,...rest]=process.argv.slice(2);
const issue=catalogue.find(c=>c.id===id);
const record=issue&&preview(issue).find(r=>String(r.record.version)===version);
if(!record||rest.length>1||rest.length===1&&rest[0]!=="--check"){
  console.error("Usage: npm run issues:preview -- HL-WATER-0001 6 [--check < edition.json]");
  process.exitCode=1;
}else if(rest.length){
  checkRelease(catalogue,JSON.parse(readFileSync(new URL("../lib/issues/releases.json",import.meta.url),"utf8")));
  try{
    const chunks=[];
    let size=0;
    for await(const chunk of process.stdin){
      size+=chunk.length;
      if(size>256*1024)throw Error();
      chunks.push(chunk);
    }
    const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
    if(!isDeepStrictEqual(input,record))throw Error();
    console.log("Matches this checkout of "+id+" edition "+version+". No independent confirmation.");
  }catch{
    console.error("Cannot confirm this edition. Check the ID, version and JSON file (maximum 256 KiB).");
    process.exitCode=1;
  }
}else console.log(JSON.stringify(record,null,2));
