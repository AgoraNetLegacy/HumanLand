"use client";
import {useState} from "react";
import {avatars,boardProfile,emptyProfile,type OwnProfile,type ProfileFields} from "@/lib/profile-fields";
import {topics} from "@/lib/circle-topics.mjs";
import {Avatar,Identity} from "./avatar";
import s from "./member.module.css";

type Props={initial:OwnProfile;handle:string;welcome:boolean;circle?:{id:string;name:string}};
export default function Editor({initial,handle,welcome,circle}:Props) {
  const [draft,setDraft]=useState<OwnProfile>(initial);
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const destination=circle?"/circles?c="+circle.id:"/";
  const preview=boardProfile(draft);
  function update(changes:Partial<ProfileFields>) {
    setNotice("");
    setDraft(current=>({...current,...changes}));
  }
  function toggle(t:string) {
    const interests=draft.interests.includes(t)?draft.interests.filter(i=>i!==t):[...draft.interests,t];
    update({interests,shareInterests:draft.shareInterests&&!!interests.length});
  }
  async function save(profile:ProfileFields) {
    if(saving)return;
    setSaving(true);setNotice("");
    try {
      const r=await fetch("/api/demo/profile",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({handle,revision:draft.revision,profile})});
      const data=await r.json();
      if(!r.ok){setNotice(data.error||"Unable to save. Please try again.");return}
      if(welcome){window.location.assign(destination);return}
      setDraft(data.profile);
      setNotice("Profile saved. Your preview matches what circle members can see.");
    }catch{setNotice("Could not confirm the save. Reload to check your settings.")}
    finally{setSaving(false)}
  }
  return <div className={s.wrap}>
    <div className={s.header}>
      <div><span className={s.kicker}>{welcome?"Step 3 of 3 · Optional":"Account · "+handle}</span>
        <h1>{welcome?"Make it yours":"My profile"}</h1></div>
      <a href={welcome?destination:"/passkeys"}>{welcome?"Skip for now →":"Membership & recovery →"}</a>
    </div>
    <p>Everything here is optional. Use fictional details only. Your handle stays the same across HumanLand.</p>
    <form className={s.split} method="post" onSubmit={e=>{e.preventDefault();void save(draft)}}>
      <section className={s.card}>
        <fieldset disabled={saving}><legend>Choose an avatar</legend>
          <div className={s.avatars}>{avatars.map(a=><label key={a}>
            <input type="radio" name="avatar" value={a} checked={draft.avatar===a}
              onChange={()=>update({avatar:a,shareAvatar:a!=="Initial"&&draft.shareAvatar})}/>
            <Avatar name={a} handle={handle}/><span>{a}</span>
          </label>)}</div>
        </fieldset>
        <label className={s.field}>Introduction
          <textarea rows={3} placeholder="What would you like to help solve?" maxLength={180} value={draft.bio} disabled={saving}
            onChange={e=>update({bio:e.target.value,shareBio:!!e.target.value.trim()&&draft.shareBio})}/>
        </label>
        <small>{draft.bio.length} / 180</small>
        <fieldset disabled={saving}><legend>What interests you?</legend>
          <p>Your home will suggest circles around these topics.</p>
          <div className={s.pills}>{topics.map(t=><button type="button" aria-pressed={draft.interests.includes(t)} key={t} onClick={()=>toggle(t)}>{t}</button>)}</div>
        </fieldset>
      </section>
      <section className={s.card}>
        <h2>Who can see this?</h2>
        <p>Only you, unless you choose to share fields beside your existing and future circle questions. Anyone with active demo membership can join a circle. The local operator can read stored profiles.</p>
        <fieldset disabled={saving} className={s.choices}><legend>Share on question boards</legend>
          <label><input type="checkbox" disabled={draft.avatar==="Initial"} checked={draft.shareAvatar} onChange={e=>update({shareAvatar:e.target.checked})}/>Avatar</label>
          <label><input type="checkbox" disabled={!draft.bio.trim()} checked={draft.shareBio} onChange={e=>update({shareBio:e.target.checked})}/>Introduction</label>
          <label><input type="checkbox" disabled={!draft.interests.length} checked={draft.shareInterests} onChange={e=>update({shareInterests:e.target.checked})}/>Interests</label>
        </fieldset>
        <div className={s.preview} aria-label="Question board preview" role="group">
          <p className={s.kicker}>Question board preview</p>
          <Identity handle={handle} {...preview}/>
          {!Object.keys(preview).length&&<p>Only your handle and initial will appear.</p>}
        </div>
        <button className={s.primary} disabled={saving}>{saving?"Saving…":welcome?"Save and continue →":"Save profile"}</button>
        {!welcome&&<button className={s.quiet} type="button" disabled={saving} onClick={()=>{
          if(window.confirm("Remove your avatar, introduction, interests and sharing choices? Your handle and questions will remain."))void save(emptyProfile);
        }}>Clear profile</button>}
        <p role="status" className={s.notice}>{notice}</p>
        {welcome&&circle&&<p>Next stop · {circle.name}. You decide whether to join.</p>}
      </section>
    </form>
  </div>;
}
