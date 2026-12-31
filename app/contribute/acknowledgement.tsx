"use client";
import {useEffect,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {Thanks} from "@/lib/contribution-paths";
import s from "./contribute.module.css";

type Props={handle:string;workshopId:string;contributionId:string;correctionCount:number;kind:Thanks;marked:boolean};

export default function Acknowledgement(props:Props){
  const {kind,marked}=props;
  const [ready,setReady]=useState(false);
  const [pending,start]=useTransition();
  const [error,setError]=useState("");
  const router=useRouter();
  useEffect(()=>setReady(true),[]);
  function change(){
    if(!ready||pending)return;
    start(async()=>{
      setError("");
      try{
        const res=await fetch("/api/demo/acknowledge",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...props,marked:!marked})});
        const result=await res.json();
        if(!res.ok||!result.ok){setError(result.error||"Refresh and try again.");return}
        router.refresh();
      }catch{setError("Could not confirm the update. Refresh to check or try again.")}
    });
  }
  return <div>
    <button type="button" onClick={change} disabled={pending||!ready} aria-pressed={marked} className={s.ack}>
      {kind==="source"?"This source helped":"This objection clarified the issue"}
    </button>
    <div role="status" className={s.status}>{pending?"Saving…":error||(marked?"Acknowledged · Select again to undo":"")}</div>
  </div>;
}
