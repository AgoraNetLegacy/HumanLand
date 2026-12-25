import {openSync,readSync,closeSync,fstatSync,lstatSync,constants} from "node:fs";
import {maxBytes,parseDownload} from "../lib/issues/directory.ts";

// Only ordinary local files. Do not wait on a pipe, follow an edition
// symlink or trust the initial size if the file changes during a read.
export function read(path){
  if(!lstatSync(path).isFile())throw Error();
  const fd=openSync(path,constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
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
