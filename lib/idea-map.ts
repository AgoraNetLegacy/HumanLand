// Work exclusively with one viewer's authorized projection of one workshop.
// Never read drafts, poll results, identities, or unpublished editing history here.
export type IdeaInput = {
  id:string; phase:string; cycleKey:string; kind:string; replyToId:string|null;
  assistance?:string; body:string; claimType:string; sourceUrl:string|null; sourceRole:string|null;
  shared:boolean; restricted?:boolean; canView?:boolean;
  revisions:readonly {kind:string;body?:string;assistance?:string}[];
};

export type Idea<T extends IdeaInput> = {
  first:T;
  originals:T[];
  sources:Map<string,Set<string|null>>;
};

export function available(c:IdeaInput){
  return c.shared && c.canView!==false && !c.restricted;
}

// Literal equality deliberately preserves case, punctuation, units, whitespace and qualifiers.
// A correction can materially change the claim. Keep the corrected record separate.
function ideaKey(c:IdeaInput){
  return JSON.stringify([c.phase,c.cycleKey,c.kind,c.replyToId,c.claimType,c.body,
    c.revisions.some(r=>r.kind==="CORRECTION")?c.id:null]);
}

export function groupIdeas<T extends IdeaInput>(items:readonly T[]){
  const groups=new Map<string,Idea<T>>();
  for(const c of items){
    if(!available(c)) continue;
    const key=ideaKey(c);
    let group=groups.get(key);
    if(!group){
      group={first:c,originals:[],sources:new Map()};
      groups.set(key,group);
    }
    group.originals.push(c);
    if(c.sourceUrl){
      const roles=group.sources.get(c.sourceUrl)??new Set<string|null>();
      roles.add(c.sourceRole);
      group.sources.set(c.sourceUrl,roles);
    }
  }
  return [...groups.values()];
}

export function ideaThreads<T extends IdeaInput>(items:readonly T[]){
  type Thread={idea:Idea<T>;responses:Idea<T>[]};
  const groups=groupIdeas(items);
  const parents=new Map<string,Thread>();
  const threads=new Map<string,Thread>();
  for(const idea of groups){
    const thread={idea,responses:[]};
    threads.set(idea.first.id,thread);
    if(idea.first.kind==="PRIMARY"){
      for(const item of idea.originals) parents.set(item.id,thread);
    }
  }
  for(const reply of groups){
    const c=reply.first;
    if(c.kind!=="RESPONSE"||!c.replyToId) continue;
    const parent=parents.get(c.replyToId);
    if(parent && parent.idea.first.phase===c.phase && parent.idea.first.cycleKey===c.cycleKey){
      parent.responses.push(reply);
      threads.delete(c.id);
    }
  }
  // Unattached replies remain visible without restoring a restricted parent.
  return [...threads.values()];
}

export function reviewSignals<T extends IdeaInput>(items:readonly T[],selected:readonly string[]){
  const linked=new Set(selected);
  const visible=items.filter(available);
  const sources=new Set<string>();
  let repeatedSource=false;
  for(const c of visible){
    if(!linked.has(c.id)||!c.sourceUrl)continue;
    if(sources.has(c.sourceUrl))repeatedSource=true;
    sources.add(c.sourceUrl);
  }
  // Preserve first appearance of dissent, even when the first occurrence of
  // the wording was a different source. A supporting link cannot cover a dispute.
  const key=(c:T)=>JSON.stringify([ideaKey(c),c.sourceUrl,c.sourceRole]);
  const challenges=visible.filter(c=>c.claimType==="COUNTERARGUMENT"||c.sourceRole==="DISPUTES");
  const seen=new Set(challenges.filter(c=>linked.has(c.id)).map(key));
  const unlinkedChallenges=challenges.filter(c=>{
    const k=key(c);
    if(seen.has(k))return false;
    seen.add(k);
    return true;
  });
  return {repeatedSource,unlinkedChallenges};
}
