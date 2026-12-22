import {open,lstat} from "node:fs/promises";
import {constants} from "node:fs";
import {formatReview,reviewInstructions} from "../lib/sentinel-patterns.mjs";

async function review(){
 const [id,...extra]=process.argv.slice(2);
 if(!id||extra.length||!/^[a-zA-Z0-9]{6}$/.test(id)){
  console.error("Usage: npm run sentinel:review -- <six-character study ID>");
  return 1;
 }
 const root=new URL("../.data/",import.meta.url);
 const dir=new URL("sentinel-study-"+id+"/",root);
 // Check directory entries without a trailing slash so lstat sees symlinks.
 for(const url of [root,dir]){
  if(!(await lstat(new URL(url.href.slice(0,-1)))).isDirectory())throw Error();
 }
 const file=await open(new URL("results.json",dir),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const stat=await file.stat();
  const limit=512*1024;
  if(!stat.isFile()||stat.size>limit)throw Error();
  const buffer=Buffer.alloc(limit+1);
  let offset=0;
  while(offset<buffer.length){
   const {bytesRead}=await file.read(buffer,offset,buffer.length-offset,null);
   if(!bytesRead)break;
   offset+=bytesRead;
  }
  if(offset!==stat.size)throw Error();
  const result=reviewInstructions(JSON.parse(buffer.toString("utf8",0,offset)).qwen);
  console.log(formatReview(result));
  return result.totals.some(m=>m.unavailableOrInvalid)?1:0;
 }finally{await file.close()}
}
try{process.exitCode=await review()}
catch{
 console.error("Could not read a compatible Qwen study. Check the study ID and the local results.json file.");
 process.exitCode=1;
}
