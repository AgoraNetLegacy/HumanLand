"use client";
import {useRef,useState} from "react";
import {checkDownload,checkMessage,limits,maxBytes,parseDownload,type CheckResult} from "@/lib/issues/directory";
import pins from "@/lib/issues/releases.json";
import s from "./library.module.css";

async function read(file:File){
  if(file.size>maxBytes)throw new Error();
  return parseDownload(new Uint8Array(await file.arrayBuffer()));
}

export default function LibraryPanel(){
  const candidate=useRef<HTMLInputElement>(null),saved=useRef<HTMLInputElement>(null);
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
      setResult(await checkDownload(await read(file),reference?await read(reference):undefined,pins));
    }catch(e){
      setError(checkMessage(e));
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
          {result.reference&&<><p>Saved directory</p><code>{result.reference}</code></>}
        </details>
      </div>}
    </div>
  </section>
}
