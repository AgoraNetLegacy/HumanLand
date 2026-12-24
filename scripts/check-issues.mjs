// No server, database, npm packages or network needed in a trusted checkout.
import {openSync,readSync,closeSync,fstatSync} from "node:fs";
import {checkDownload,checkMessage,limits,maxBytes,parseDownload} from "../lib/issues/directory.ts";
import pins from "../lib/issues/releases.json" with {type:"json"};

function read(path){
  const fd=openSync(path,"r");
  try{
    const info=fstatSync(fd);
    if(!info.isFile()||info.size>maxBytes)throw Error();
    const bytes=Buffer.alloc(info.size+1);
    let size=0;
    while(size<bytes.length){
      const n=readSync(fd,bytes,size,bytes.length-size,null);
      if(!n)break;
      size+=n;
    }
    if(size!==info.size)throw Error();
    return parseDownload(bytes.subarray(0,size));
  }finally{closeSync(fd)}
}
const args=process.argv.slice(2);
if(args.length<1||args.length>2){
  console.error("Usage: npm run issues:check -- candidate.json [saved-library.json] (4 MiB per file)");
  process.exitCode=2;
}else try{
  const result=await checkDownload(read(args[0]),args.length===2?read(args[1]):undefined,pins);
  console.log(result.title,result.detail);
  for(const change of result.changes)console.log(change);
  console.log("SHA-256",result.digest);
  if(result.reference)console.log("Reference",result.reference);
  console.log(limits);
}catch(error){
  console.error(checkMessage(error));
  process.exitCode=1;
}
