"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CLAIM_TYPES, SOURCE_ROLES, isClaimType, isSourceRole } from "@/lib/claim-types";
import { available, ideaThreads, type Idea, type IdeaInput } from "@/lib/idea-map";
import { ReasoningMap } from "./reasoning-map";
import styles from "./idea-discussion.module.css";

type Entry=IdeaInput & {moderation?:readonly unknown[]};
type Props<T extends Entry>={question:string;items:T[];renderOriginal:(item:T)=>ReactNode};

function IdeaCard<T extends Entry>({idea,renderOriginal}:{idea:Idea<T>;renderOriginal:Props<T>["renderOriginal"]}){
  const {first,originals,sources}=idea;
  if(originals.length===1)return <>{renderOriginal(first)}</>;
  return <div className={styles.group} data-idea-group="">
    <strong>{isClaimType(first.claimType)?CLAIM_TYPES[first.claimType]:"Contribution"} · Shared wording</strong>
    <p className={styles.body}>{first.body}</p>
    {sources.size>0&&<ul>{Array.from(sources,([url,roles])=>
      <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
        {Array.from(roles,role=><span key={role??""}> · {isSourceRole(role)?SOURCE_ROLES[role]:"Relationship unspecified"}</span>)}
      </li>
    )}</ul>}
    <details open={originals.some(c=>c.moderation?.length)||undefined}>
      <summary>Inspect individual contributions and actions</summary>
      {originals.map(renderOriginal)}
    </details>
  </div>;
}

export function IdeaDiscussion<T extends Entry>({items,question,renderOriginal}:Props<T>){
  const [explore,setExplore]=useState(false);
  const [chronological,setChronological]=useState(false);
  // A private evidence or moderation link should still reach the exact original.
  useEffect(()=>{
    function reveal(){
      const hash=window.location.hash.slice(1);
      if(!/^(contribution|moderation)-/.test(hash))return;
      const target=document.getElementById(hash);
      if(!target)return;
      const closed=target.closest("details:not([open])");
      if(closed instanceof HTMLDetailsElement){
        closed.open=true;
        target.scrollIntoView({block:"center"});
      }
    }
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[items,chronological]);

  const threads=useMemo(()=>ideaThreads(items),[items]);
  if(!threads.length)return <>{items.map(renderOriginal)}</>;
  return <div className={styles.discussion}>
    <div role="group" aria-label="Discussion view" className={styles.tabs}>
      <button type="button" aria-pressed={!chronological} onClick={()=>setChronological(false)}>By idea</button>
      <button type="button" aria-pressed={chronological} onClick={()=>setChronological(true)}>In order</button>
      <button type="button" aria-expanded={explore} onClick={()=>setExplore(!explore)}>{explore?"Close reasoning map":"Explore reasoning map"}</button>
    </div>
    {explore&&<ReasoningMap items={items} question={question}/>}
    {chronological?items.map(renderOriginal):<>
      <p>Replies sit below the idea they address. Matching wording and labels share a card. Repetition adds no evidence. Switch to “In order” to see each original separately.</p>
      {threads.map(({idea,responses})=><div className={styles.thread} key={idea.first.id}>
        <div className={styles.phase}>{idea.first.phase}{idea.first.kind==="RESPONSE"?" · Original unavailable":""}</div>
        <IdeaCard idea={idea} renderOriginal={renderOriginal}/>
        {responses.length>0&&<div className={styles.replies}>
          <strong>Responses to this idea</strong>
          {responses.map(reply=><IdeaCard key={reply.first.id} idea={reply} renderOriginal={renderOriginal}/>)}
        </div>}
      </div>)}
      {items.filter(c=>!available(c)).map(renderOriginal)}
    </>}
  </div>;
}
