"use client";
import {FindingControls} from "../inbox/controls";
import type {Activity} from "@/lib/inbox";
import { useState } from "react";
import type { PublicListing } from "@/lib/discovery";

type Guide = { id:string; title:string; question:string };
type Filter = "all" | "guided" | "published";

export default function DiscoveryList({ guide, records, handle, preferences }: {handle?:string;preferences?:Activity["records"];guide:Guide|null; records:PublicListing[] }) {
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<Filter>("all");
  const q=query.trim().toLowerCase();
  const includes=(item:Guide)=>[item.title,item.question].some(value=>value.toLowerCase().includes(q));
  const showGuide=guide&&filter!=="published"&&includes(guide);
  const visible=filter==="guided"?[]:records.filter(includes);
  const count=Number(!!showGuide)+visible.length;
  return <section id="discussions" aria-label="Discussion directory" className="directory-section">
    <div className="directory-heading">
      <div><h2>Explore discussions</h2><p>Try a guided workshop or read a published finding.</p></div>
      <label className="directory-search"><span className="sr-only">Search discussions and findings</span><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search discussions"/></label>
    </div>
    <div className="directory-toolbar">
      <div className="directory-filters" aria-label="Filter discussions">
        {([["all","All"],["guided","Guided demo"],["published","Published findings"]] as const).map(([key,label])=><button key={key} type="button" onClick={()=>setFilter(key)} aria-pressed={filter===key}>{label}</button>)}
      </div>
      <span role="status">{count} {count===1?"result":"results"}</span>
    </div>
    <div className="directory-grid">
      {showGuide&&<article className="directory-card guided-card">
        <div className="directory-card-meta"><span className="status-tag">Guided demo</span><span>Community &amp; governance</span></div>
        <h3>{guide.title}</h3><p>{guide.question}</p>
        <div className="directory-card-bottom"><span>Fictional participants · 7 phases</span><a className="directory-link" href="/workshop">Open workshop →</a></div>
      </article>}
      {visible.map(item=><article key={item.id} className="directory-card">
        <div className="directory-card-meta"><span className={"status-tag"+(item.underReview?" under-review":"")}>{item.underReview?"Under review":"Published"}</span><span>Version {item.version}</span></div>
        <h3>{item.title}</h3><p>{item.question}</p>
        <div className="directory-card-bottom"><time dateTime={item.publishedAt}>{item.publishedAt.slice(0,10)}</time><a className="directory-link" href={"/public-record/"+encodeURIComponent(item.id)}>Read finding →</a></div>
        {handle&&<FindingControls key={handle+item.id} handle={handle} item={{...preferences?.find(p=>p.id===item.id),id:item.id,version:item.version,underReview:item.underReview}}/>}
      </article>)}
    </div>
    {count===0&&<div className="directory-empty"><h3>{q?"No matching discussions":"Nothing here yet"}</h3><p>{q?"Try a different search or change the filter.":filter==="published"?"Findings appear after a workshop completes review and its members consent to publication.":"Start the seeded local demo to explore a guided discussion."}</p>{q&&<button className="outline" onClick={()=>setQuery("")}>Clear search</button>}</div>}
    <p className="directory-privacy">Unpublished account workshops are private to their members and do not appear here.</p>
  </section>;
}
