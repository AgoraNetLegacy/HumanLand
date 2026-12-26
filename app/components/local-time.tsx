"use client";
import { useEffect, useState } from "react";

// Render the same UTC fallback on the server and the client's first render.
export function LocalTime({iso}:{iso:string}) {
  const [local,setLocal]=useState(false);
  useEffect(()=>{setLocal(true)},[]);
  const date=new Date(iso);
  const utc=date.toISOString().slice(0,16).replace("T"," ")+" UTC";
  const display=local?new Intl.DateTimeFormat(undefined,{year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(date):utc;
  return <time dateTime={iso} title={utc}>{display}</time>;
}
