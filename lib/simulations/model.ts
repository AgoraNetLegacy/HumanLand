import type {Listing} from "./catalogue";

// A row is a non-overlapping group of units. Stable IDs keep comparisons
// correct even when two plans present the same groups in different orders.
export type Outcome={
  id:string;name:string;weight:number;reached:boolean;result:string;
  detail?:string;calculation?:string;
};
export type Choice<P>={label:string;detail?:string;patch:Partial<P>};
export type Run={rows:Outcome[];summary:string;warning?:string};
export type Model<P extends object,C extends number,R extends Run=Run>={
  listing:Listing;
  total:number;target:number;unit:string;
  initial:P;conditions:readonly [C,...C[]];
  controls:{legend:string;options:Choice<P>[]}[];
  conditionLabel:(c:C)=>string;
  planKey:(plan:P)=>string;
  limit:string;
  label:(plan:P)=>string;
  run:(plan:P,c:C)=>R;
};
export function chosen<P extends object>(plan:P,option:Choice<P>){
  return (Object.keys(option.patch) as (keyof P)[]).every(k=>option.patch[k]===plan[k]);
}

function checkRows(rows:Outcome[],total:number){
  const groups=new Set<string>();
  for(const row of rows){
    if(!row.id||groups.has(row.id)||!Number.isSafeInteger(row.weight)||row.weight<=0||
       typeof row.reached!=="boolean")throw Error("Invalid or duplicate simulation group");
    groups.add(row.id);
  }
  if(rows.reduce((sum,r)=>sum+r.weight,0)!==total)throw Error("Incomplete simulation population");
}

export function score<P extends object,C extends number,R extends Run>(model:Model<P,C,R>,plan:P,c:C){
  if(!Number.isSafeInteger(model.total)||model.total<=0||!Number.isSafeInteger(model.target)||
    model.target<=0||model.target>model.total||!model.conditions.includes(c))throw Error("Invalid simulation settings");
  const result=model.run(plan,c);
  checkRows(result.rows,model.total);
  const count=result.rows.reduce((n,row)=>n+(row.reached?row.weight:0),0);
  return {...result,count,met:count>=model.target};
}

export function compare<P extends object,C extends number,R extends Run>(model:Model<P,C,R>,plan:P,reference:P,c:C){
  // Both plans must experience the same external condition.
  const current=score(model,plan,c),other=score(model,reference,c);
  const baseline=new Map(other.rows.map(row=>[row.id,row]));
  const rows=current.rows.map(row=>{
    const prev=baseline.get(row.id);
    if(!prev||prev.weight!==row.weight)throw Error("Plans must describe the same population");
    const change=row.reached===prev.reached?"Same":row.reached?"Gained":"Lost";
    return {...row,previous:prev.result,change};
  });
  const gains=rows.filter(r=>r.change==="Gained"),losses=rows.filter(r=>r.change==="Lost");
  const count=(group:Outcome[])=>group.reduce((n,r)=>n+r.weight,0);
  return {current,other,rows,gains,losses,gained:count(gains),lost:count(losses)};
}

export function sweep<P extends object,C extends number>(model:Model<P,C>,plan:P){
  return model.conditions.map(c=>{
    const {count,met}=score(model,plan,c);
    return {condition:c,label:model.conditionLabel(c),count,met};
  });
}

// Only model-supplied public labels enter a proposal. Never serialize a
// state object, session, URL, or a text field supplied by a participant.
export type Proposal<P,C>={
  filename:string;intro:string;resultVerb?:string;
  describe:(p:P)=>string;assumptions:(c:C)=>string;
  changes:string;scenario:(c:C)=>string;
  next:(p:P)=>string[];
  resultNotes?:(current:Run,other:Run)=>string[];
};
export function proposal<P extends object,C extends number>(model:Model<P,C>,copy:Proposal<P,C>,plan:P,reference:P,c:C){
  const {current,other,rows,gained,lost}=compare(model,plan,reference,c);
  return [
    "# "+model.listing.title+" · Fictional trial proposal",copy.intro,"## What to try",
    model.label(plan)+" compared with "+model.label(reference)+". "+copy.describe(plan),
    copy.assumptions(c),"## Model result",
    current.count+" of "+model.total+" "+model.unit+" "+(copy.resultVerb??"reached")+" compared with "+other.count+". Target "+model.target+". "+gained+" gained and "+lost+" lost.",
    ...(copy.resultNotes?.(current,other)??[]),
    ...rows.map(r=>"- "+r.name+" ("+r.weight+") · "+r.previous+" → "+r.result+" · "+r.change),
    "## "+copy.changes,...sweep(model,plan).map(r=>"- "+copy.scenario(r.condition)+" · "+r.count+" of "+model.total+" "+(copy.resultVerb??"reached")),
    "## Before a real trial",...copy.next(plan)
  ].join("\n\n")+"\n";
}
