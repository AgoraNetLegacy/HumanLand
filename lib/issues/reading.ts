import {fields,type Edition,type Issue} from "./catalogue";

export function editionAt(issue:Issue,value:unknown){
  if(value===undefined)return issue.editions.at(-1);
  if(typeof value!=="string"||!/^[1-9]\d{0,5}$/.test(value))return;
  return issue.editions.find(e=>e.version===Number(value));
}

export const pathForIssue=(id:string,version?:number)=>"/challenges/"+id+(version?"?edition="+version:"");

export function measureText(e:Edition){
  const m=e.measure;
  if(!m)return "Target still open";
  return (m.observed===null?"Awaiting results":m.observed+" of "+m.total)+" · Target "+m.target+" "+m.unit;
}

export function compareEditions(earlier:Edition,later:Edition){
  const rows:{label:string;before:string;after:string}[]=(Object.keys(fields) as (keyof typeof fields)[]).map(k=>({label:fields[k],before:earlier[k],after:later[k]}));
  rows.push({label:"Measurement",before:measureText(earlier),after:measureText(later)},
    {label:"Evidence",before:earlier.sources.map(s=>s.title).join(" · "),after:later.sources.map(s=>s.title).join(" · ")});
  return rows.filter(row=>row.before!==row.after);
}
