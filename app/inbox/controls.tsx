"use client";
import {useEffect,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {Activity} from "@/lib/inbox";
import s from "./inbox.module.css";

export function useControls(handle:string){
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const [busy,start]=useTransition();
  const [notice,setNotice]=useState("");
  const router=useRouter();
  function act(action:string,target:string,message:string,version?:number,assessment?:{decision:string;reason:string}){
    if(!ready||busy)return;
    start(async()=>{
      setNotice("");
      try{
        const response=await fetch("/api/demo/inbox",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...assessment,handle,action,target,version})});
        if(!response.ok){
          const data=await response.json();
          setNotice(data.error||"Update unavailable. Refresh and try again.");
          return;
        }
        setNotice(message);
        router.refresh();
      }catch{setNotice("Could not confirm this change. Refresh to check before trying again.")}
    });
  }
  return {act,disabled:busy||!ready,status:<div className={s.status} role="status">{busy?"Updating…":notice}</div>};
}

type RecordState=Activity["records"][number];
export function FindingControls({handle,item}:{handle:string;item:Pick<RecordState,"id"|"version"|"underReview">&Partial<RecordState>}){
  const {act,disabled,status}=useControls(handle);
  function change(action:string,message:string){act(action,item.id,message,item.version)}
  return <div className={s.controls}>
    <div className={s.buttons}>
      <button disabled={disabled} aria-pressed={!!item.saved} onClick={()=>item.saved?
        change("unsave","Removed from your reading list."):change("save","Saved to your reading list.")}>
        {item.saved?"Remove from reading list":"Save for later"}
      </button>
      {item.following?<><button disabled={disabled} onClick={()=>change("unfollow","Finding unfollowed.")}>Unfollow finding</button>
        {(!item.muted||!item.underReview)&&<button disabled={disabled} onClick={()=>item.muted?
          change("resume","Future updates resumed."):change("mute","Finding updates muted.")}>
          {item.muted?"Resume updates":"Mute updates"}
        </button>}</>:!item.underReview&&<button disabled={disabled} onClick={()=>change("follow","Following future updates.")}>Follow finding</button>}
    </div>
    {status}
  </div>;
}
