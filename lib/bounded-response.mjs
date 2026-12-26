export async function boundedResponse(response){
 if(!response.ok||!response.body)throw Error("Local AI unavailable.");
 const reader=response.body.getReader();let bytes=0;const chunks=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536)throw Error("Local AI response too large.");chunks.push(value)}
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
 }finally{await reader.cancel().catch(()=>undefined);reader.releaseLock()}
}
