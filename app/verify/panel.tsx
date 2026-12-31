"use client";
import { useRef,useState } from "react";
import { verifyPublicRecordInBrowser } from "@/lib/public-record-browser.mjs";

type Result={digest:string;matchedIndependentDigest:boolean};
export default function VerifyRecord(){
 const input=useRef<HTMLInputElement>(null);
 const [expected,setExpected]=useState(""),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 function reset(){setResult(null);setError("")}
 async function verify(e:React.FormEvent){
  e.preventDefault();reset();setBusy(true);
  try{
   const file=input.current?.files?.[0];
   if(!file)throw Error("Select a public record JSON file.");
   if(file.size>10*1024*1024)throw Error("This browser checker accepts files up to 10 MiB. Select a smaller public export.");
   const document:unknown=JSON.parse(await file.text());
   setResult(await verifyPublicRecordInBrowser(document,expected.trim()||undefined));
  }catch(e){setError(e instanceof Error?e.message:"Could not verify the file.")}
  finally{setBusy(false)}
 }
 return <section className="review-box">
  <h2>Check a workshop finding</h2>
  <p>Your browser reads the file and computes the checksum locally. Neither the file nor the reference checksum is uploaded. Use only a public export, not private workshop material.</p>
  <form onSubmit={verify}>
   <label>Public record JSON file<input type="file" accept=".json,application/json" ref={input} onChange={reset} required disabled={busy}/></label>
   <label>Independently saved checksum (optional)<input value={expected} onChange={e=>{setExpected(e.target.value);reset()}} placeholder="64 lowercase hexadecimal characters" maxLength={64} spellCheck={false} autoComplete="off" disabled={busy}/></label>
   <button className="primary" type="submit" disabled={busy}>{busy?"Checking…":"Verify record"}</button>
  </form>
  {error&&<p role="alert"><strong>Verification failed:</strong> {error}</p>}
  {result&&<div role="status" className="record-check"><h3>{result.matchedIndependentDigest?"Matches the independently supplied checksum":"Matches the included checksum only"}</h3><p><code>{result.digest}</code></p><p>{result.matchedIndependentDigest?"The file matches the reference you supplied.":"No independent reference was supplied; replacement of both data and checksum cannot be detected."}</p></div>}
 </section>
}
