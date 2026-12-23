"use client";
import {useEffect,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import type {workshopInbox} from "@/lib/workshop-invitations";
import {LocalTime} from "../components/local-time";
import s from "./invitations.module.css";

export type Invitations=Awaited<ReturnType<typeof workshopInbox>>;

function useInvitation(handle:string) {
  const router=useRouter();
  const [ready,setReady]=useState(false);
  useEffect(()=>{setReady(true)},[]);
  const [message,setMessage]=useState("");
  const [busy,start]=useTransition();
  function submit(action:string,data:object,success:string){
    if(busy)return;
    setMessage("");
    start(async()=>{
      try {
        const r=await fetch("/api/demo/account-workshops",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action,expectedHandle:handle,...data})});
        const result=await r.json();
        if(!r.ok){setMessage(result.error||"Refresh and try again.");return}
        setMessage(success);
        if(result.id)router.push("/account-workshops?w="+encodeURIComponent(result.id));
        else router.refresh();
      }catch{setMessage("Could not confirm the change. Refresh My workshops before trying again.")}
    });
  }
  return {busy:busy||!ready,submit,status:<div role="status" className={s.status}>{busy?"Updating…":message}</div>};
}

export function Inbox({invitations,handle}:{invitations:Invitations;handle:string}){
  const {submit,busy,status}=useInvitation(handle);
  return <div id="invitations" className={s.area}>
    {invitations.length>0&&<section aria-label="Workshop invitations" className={s.inbox}>
      <h2>Workshop invitations · {invitations.length}</h2>
      <p>Joining shares your handle with participants. Declining is private. Blocking also hides each other’s Circle questions and cancels invitations between you. Invitations close when contributions begin or the opening round ends.</p>
      {invitations.map(i=><article key={i.id}>
        <div><h3>{i.title}</h3><p>From <strong>{i.from}</strong> · Expires by <LocalTime iso={i.expires}/></p></div>
        <div className={s.actions}>
          <button className="primary" disabled={busy} onClick={()=>submit("accept-invite",{invitationId:i.id},"Workshop joined.")}>Accept and join</button>
          <button className="outline" disabled={busy} onClick={()=>submit("decline-invite",{invitationId:i.id},"Invitation declined privately.")}>Decline</button>
          <button className="outline" disabled={busy} onClick={()=>submit("block-inviter",{invitationId:i.id},"Sender blocked. Manage blocks in Circles.")}>Decline and block sender</button>
        </div>
      </article>)}
    </section>}
    {status}
  </div>;
}

export function InviteForm({workshopId,handle}:{workshopId:string;handle:string}){
  const {submit,busy,status}=useInvitation(handle);
  const [target,setTarget]=useState("");
  return <form className={s.area} method="post" onSubmit={e=>{
    e.preventDefault();
    const withdraw=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="withdraw";
    submit(withdraw?"withdraw-invite":"invite",{handle:target,workshopId},withdraw?
      "Any pending invitation for this handle was withdrawn.":
      "Invitation requested for "+target.trim()+". Check the participant list for acceptances.");
  }}>
    <h3>Invite a participant</h3>
    <p>Only your handle and workshop title appear in their invitation. Wait for everyone to accept before the first contribution. Each handle gets one invitation per workshop, valid for up to 48 hours.</p>
    <label>Fictional participant handle<input autoComplete="off" required maxLength={24} value={target} onChange={e=>setTarget(e.target.value)}/></label>
    <div className={s.actions}>
      <button className="primary" disabled={busy}>Send invitation</button>
      <button value="withdraw" className="outline" disabled={busy}>Withdraw invitation</button>
    </div>
    {status}
  </form>;
}
