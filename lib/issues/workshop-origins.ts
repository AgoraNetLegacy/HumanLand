import {catalogue} from "./catalogue.ts";
import pins from "./releases.json" with {type:"json"};
import {prompts,researchNote} from "./research.ts";
import {traceSourceGraph,type SourceNode,type SourceLink} from "./source-provenance.ts";
import type {IdeaInput} from "../idea-map";

// A pasted note is editable. Match the entire generated block, including the
// context, dissent, method and edition pin. Never treat its author as verified.
function matchNote(block:string) {
  const header=/^Research note · (HL-[A-Z]+-[0-9]{4}) · Edition ([1-9][0-9]{0,5})\n/.exec(block);
  if(!header)return;
  const issue=catalogue.find(i=>i.id===header[1]);
  const edition=issue?.editions[Number(header[2])-1];
  if(!issue||!edition)return;
  const digest=(pins as Record<string,string[]>)[issue.id]?.[edition.version-1];
  if(!digest)return;
  const ai=block.includes("\n\nLocal Qwen suggestions imported ·");
  const kept=Array.from(block.matchAll(/^\[S([1-9][0-9]*)\] .+ · (Reviewer selection|AI suggestion retained by reviewer)$/gm),
    row=>({number:Number(row[1]),flag:row[2]==="Reviewer selection"?"m":"a"}));
  const focus=Object.entries(prompts).find(([,q])=>block.includes("\n\nAI-selected review question · "+q+"\n"))?.[0]??"none";
  const code=["v1",digest,ai?"ai":"manual",kept.map(k=>k.flag+k.number).join(","),focus].join(".");
  const note=researchNote({...edition,id:issue.id,digest},code);
  if(!note||note.text!==block)return;
  return {issue:issue.id,version:edition.version,records:kept.map(k=>{
    const s=edition.sources[k.number-1];
    // An inherited source keeps its original issue and position across editions.
    return {id:issue.id+"/S"+k.number,title:s.title,date:s.date,finding:s.finding,method:s.method,limit:s.limit};
  })};
}

type RecordRef=NonNullable<ReturnType<typeof matchNote>>["records"][number];
type Publication={
  id:string;title:string;record?:RecordRef;uses:number;selected:number;
  supports:number;challenges:number;context:number;
};

// The caller filters authorization, phase and cycle BEFORE this projection.
// Only source descriptors and counts leave here, never a contribution or member ID.
export function visibleCitations(round:readonly IdeaInput[],subjects:ReadonlySet<string>){
  const refs=new Map<string,Publication>();
  function add(c:IdeaInput,key:string,title:string,record?:RecordRef){
    const row=refs.get(key)??{id:"p"+refs.size,title,record,uses:0,selected:0,supports:0,challenges:0,context:0};
    row.uses++;
    if(subjects.has(c.id))row.selected++;
    if(c.sourceUrl===title){
      if(c.sourceRole==="SUPPORTS")row.supports++;
      if(c.sourceRole==="DISPUTES")row.challenges++;
      if(c.sourceRole==="CONTEXT")row.context++;
    }
    refs.set(key,row);
  }
  for(const c of round){
    if(c.sourceUrl)add(c,"url:"+c.sourceUrl,c.sourceUrl);
    const text=c.body.replace(/\r\n/g,"\n");
    const seen=new Set<string>();
    for(const match of text.matchAll(/^Research note · [^\n]+\n[\s\S]*?^Edition SHA-256 · [0-9a-f]{64}$/gm)){
      const note=matchNote(match[0]);
      if(!note){
        const key="unmatched:"+c.id;
        if(!seen.has(key))add(c,key,"Unmatched research note");
        seen.add(key);
        continue;
      }
      for(const record of note.records){
        const key=record.id+"@"+note.version;
        if(seen.has(key))continue;
        seen.add(key);
        add(c,key,note.issue+" · Edition "+note.version+" · "+record.title,record);
      }
    }
  }
  return Array.from(refs.values()).sort((a,b)=>Number(b.selected>0)-Number(a.selected>0));
}

export type Citations=ReturnType<typeof visibleCitations>;
export type ReviewLink={target:string;reason:string;dispute?:string};
export type Reading=Record<string,ReviewLink>;

// Analyst choices model a hypothesis in one open view. Only an explicit
// link may connect URLs. No fetching, similarity matching or endorsement.
export function traceWorkshop(refs:Citations,reading:Reading){
  const nodes=new Map<string,SourceNode>();
  const links:SourceLink[]=[];
  const titles=new Map<string,string>();
  for(const ref of refs){
    nodes.set(ref.id,{id:ref.id,kind:"publication"});
    titles.set(ref.id,ref.title);
  }
  for(const ref of refs){
    const choice=reading[ref.id];
    let to="",reason="";
    if(ref.record){
      to=ref.record.id;
      titles.set(to,ref.record.title+" · "+ref.record.date);
      nodes.set(to,{id:to,kind:"dataset"});
      reason="Selected excerpt matches the bundled edition.";
    }else if(choice?.reason.trim() && choice.reason.length<=240 && choice.target!==ref.id){
      if(choice.target==="original"){
        to="observation:"+ref.id;
        nodes.set(to,{id:to,kind:"observation"});
        titles.set(to,ref.title);
      }else if(nodes.get(choice.target)?.kind==="publication")to=choice.target;
      reason=choice.reason.trim();
    }
    if(!to)continue;
    const dispute=choice?.dispute?.trim();
    links.push({id:"link:"+ref.id,from:ref.id,to,status:dispute?"disputed":"accepted",
      attribution:"human",reason:dispute||reason});
  }
  const roots=refs.filter(ref=>ref.selected).map(ref=>ref.id);
  const result=traceSourceGraph([...nodes.values()],links,roots);
  // Compare other visible paths with the selected roots. Keep their
  // unresolved paths out of the selected claim's count.
  const upstream=new Map<string,string[]>();
  for(const link of links)if(link.status==="accepted"){
    const from=upstream.get(link.to)??[];
    from.push(link.from);
    upstream.set(link.to,from);
  }
  const shared=result.origins.map(origin=>{
    const reached=new Set([origin]);
    for(const id of reached)for(const from of upstream.get(id)??[])reached.add(from);
    return {origin,paths:refs.filter(r=>reached.has(r.id))};
  });
  return {...result,links,titles,shared};
}

// Review only complete, delimited blocks. A repair is offered only if adding
// the missing dissent alone restores an exact match to a pinned edition.
export function inspectResearch(body:string){
  const text=body.replace(/\r\n/g,"\n");
  const blocks=Array.from(text.matchAll(/^Research note · [^\n]+\n[\s\S]*?^Edition SHA-256 · [0-9a-f]{64}$/gm));
  return blocks.map(match=>{
    const block=match[0],start=match.index!;
    const parsed=matchNote(block);
    const header=block.split("\n",1)[0];
    const found=/^Research note · (HL-[A-Z]+-[0-9]{4}) · Edition ([1-9][0-9]{0,5})$/.exec(header);
    const edition=found&&catalogue.find(i=>i.id===found[1])?.editions[Number(found[2])-1];
    const restored=edition&&!parsed&&!block.includes("\nUnresolved disagreement · ")
      ?block.replace("\n\n/challenges/",()=>"\n\nUnresolved disagreement · "+edition.dissent+"\n\n/challenges/"):"";
    const repair=restored&&matchNote(restored)?restored:null;
    return {header,start,end:start+block.length,repair,matched:!!parsed,
      retained:parsed?Array.from(block.matchAll(/^\[(S\d+)\] .+ · AI suggestion retained by reviewer$/gm),m=>m[1]):[],
      question:!!parsed&&block.includes("\nAI-selected review question · "),
      imported:!!parsed&&block.includes("\nLocal Qwen suggestions imported · ")};
  });
}
