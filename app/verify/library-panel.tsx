"use client";
import {useRef,useState} from "react";
import {checkDownload,checkMessage,limits,maxBytes,parseDownload,type CheckResult} from "@/lib/issues/directory";
import {chain,checkSnapshot,CheckpointError,compare,publicKey} from "@/lib/issues/checkpoints";
import pins from "@/lib/issues/releases.json";
import s from "./library.module.css";

async function read(file:File){
  if(file.size>maxBytes)throw new Error();
  return parseDownload(new Uint8Array(await file.arrayBuffer()));
}

export default function LibraryPanel(){
  const candidate=useRef<HTMLInputElement>(null),saved=useRef<HTMLInputElement>(null);
  const keyFile=useRef<HTMLInputElement>(null),release=useRef<HTMLInputElement>(null),checkpoint=useRef<HTMLInputElement>(null);
  const [result,setResult]=useState<CheckResult>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  function reset(){setResult(undefined);setError("")}
  async function verify(event:React.FormEvent){
    event.preventDefault();
    const file=candidate.current?.files?.[0],reference=saved.current?.files?.[0];
    if(!file||busy)return;
    reset();
    if(file.size>maxBytes||(reference&&reference.size>maxBytes)){
      setError("Each file must be 4 MiB or smaller.");return;
    }
    setBusy(true);
    try{
      const pub=keyFile.current?.files?.[0],current=release.current?.files?.[0],prior=checkpoint.current?.files?.[0];
      if(pub||current||prior){
        if(!pub||!current||reference)throw new CheckpointError("For signed checks, choose a full snapshot, public key and release chain. Clear the saved library snapshot.");
        const key=await publicKey(await read(pub));
        const checked=await chain(await read(current),key);
        const title=prior?compare(checked,await chain(await read(prior),key)):"Signature matches · No saved checkpoint";
        const digest=await checkSnapshot(await read(file),checked);
        setResult({title,detail:"Snapshot matches signed release "+checked.history.length+" with the selected key. Checked "+new Date().toISOString(),
          digest,reference:checked.digest,changes:[]});
      }else setResult(await checkDownload(await read(file),reference?await read(reference):undefined,pins));
    }catch(e){
      setError(e instanceof CheckpointError?e.message:keyFile.current?.files?.length?
        "Signed check failed. Check the public key, release history, snapshot and browser Ed25519 support.":checkMessage(e));
    }finally{setBusy(false)}
  }
  return <section id="library" aria-labelledby="library-title" className={"review-box "+s.panel}>
    <h2 id="library-title">Check World challenges</h2>
    <p>Did a correction disappear? Choose the latest library download first and an earlier copy you kept separately second. For one local correction, use a snapshot that includes that edition.</p>
    <p>Only select public demo files, up to 4 MiB each. This browser checks them locally without uploading or saving them.</p>
    <form onSubmit={verify} onReset={reset} onChange={reset}>
      <div className={s.fields}>
        <label>Library snapshot or issue edition
          <input type="file" accept=".json,application/json" required ref={candidate} disabled={busy}/>
        </label>
        <label>Saved library snapshot (optional)
          <input type="file" accept=".json,application/json" ref={saved} disabled={busy}/>
        </label>
      </div>
      <details>
        <summary>Check a signed release (optional)</summary>
        <p>Use a full library snapshot above and leave the saved snapshot empty. Get the public key separately from someone you trust. Never select a private key. A saved chain can reveal a rollback.</p>
        <div className={s.fields}>
          <label>Public key<input type="file" accept=".json" ref={keyFile} disabled={busy}/></label>
          <label>Release chain<input type="file" accept=".json" ref={release} disabled={busy}/></label>
          <label>Separately saved chain (optional)<input type="file" accept=".json" ref={checkpoint} disabled={busy}/></label>
        </div>
      </details>
      <div className={s.actions}>
        <button type="submit" className="primary" disabled={busy}>{busy?"Checking…":"Check library file"}</button>
        <button type="reset" className="outline" disabled={busy}>Clear files</button>
        <a href="/challenges">Go to World challenges →</a>
      </div>
    </form>
    {error&&<p role="alert" className={s.failure}>{error}</p>}
    <div role="status" aria-atomic="true">
      {result&&<div className={s.result}>
        <h3>{result.title}</h3>
        <p>{result.detail}</p>
        {result.changes.map(change=><p key={change}>{change}</p>)}
        <p>{limits}</p>
        <details><summary>Compare SHA-256 checksums</summary>
          <p>Checked file</p><code>{result.digest}</code>
          {result.reference&&<><p>Reference digest</p><code>{result.reference}</code></>}
        </details>
      </div>}
    </div>
  </section>
}
