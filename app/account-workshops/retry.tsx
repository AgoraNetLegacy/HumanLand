"use client";
import {useEffect,useState} from "react";

// A local reminder only. The server still checks permissions, deadlines,
// request budgets and any fresh challenge on every manual submission.
type Pause={scope:string; until:number; ready:boolean};
export function useRetryWindow(scope:string|undefined){
 const [pause,setPause]=useState<Pause|null>(null);
 const current=pause&&scope===pause.scope?pause:null;
 useEffect(()=>{
  if(!current||current.ready)return;
  const timer=setTimeout(()=>setPause(p=>p===current?{...p,ready:true}:p),Math.max(0,current.until-Date.now()));
  return ()=>clearTimeout(timer);
 },[current]);
 function wait(response:Response){
  const seconds=response.headers.get("Retry-After");
  if(!scope||response.status!==429||!seconds||!/^([1-9]|[1-5][0-9]|60)$/.test(seconds))return false;
  setPause({scope,until:Date.now()+Number(seconds)*1000,ready:false});
  return true;
 }
 return {current,waiting:!!current&&!current.ready,wait,clear:()=>setPause(null)};
}

export function RetryNotice({pause,action}:{pause:Pause|null;action:"contribution"|"vote"}){
 if(!pause)return null;
 const time=new Date(pause.until);
 return <p role="status" className="notice">{pause.ready?
  <>You can retry your {action} now. Check the deadline before submitting.</>:
  <>This {action} was rate limited. Try again after <time dateTime={time.toISOString()}>{time.toLocaleTimeString()}</time>. Keep this page open. Nothing will be submitted automatically.</>}</p>;
}
