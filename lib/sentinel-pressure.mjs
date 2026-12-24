// Local, read-only observations. Keep only timing for the configured account scopes.
// Several polls may see the same 60-second bucket. Require a full minute
// between endpoints, with no missing 30-second poll (15 seconds of slack).
import {LAB_BUDGET_LIMITS} from "./lab-budget-policy.mjs";
export const breadth=20;
export const repeatFloor=4;
const scopes=Object.keys(LAB_BUDGET_LIMITS.account);

export function pressureSnapshot(report) {
  const wide=[],repeated=[];
  for(const scope of scopes){
    const global=report.groups.find(g=>g.scope===scope&&g.layer==="global");
    const accounts=report.groups.find(g=>g.scope===scope&&g.layer==="account");
    if(!global?.nearLimitBuckets || !accounts || accounts.activeBuckets<breadth || accounts.nearLimitBuckets)continue;
    wide.push(scope);
    if(report.repeatScopes.includes(scope))repeated.push(scope);
  }
  return {wide,repeated};
}

export function pressureWatch(){
  const since=new Map();
  let last;
  return (report,now=performance.now())=>{
    if(!Number.isFinite(now)||now<0)throw Error("Invalid watch time");
    if(last!==undefined && (now<=last || now-last>45000))since.clear();
    last=now;
    const current=pressureSnapshot(report);
    function sustained(kind){
      return scopes.filter(scope=>{
        const key=kind+"-"+scope;
        if(!current[kind].includes(scope)){
          since.delete(key);
          return false;
        }
        if(!since.has(key))since.set(key,now);
        return now-since.get(key)>=60000;
      });
    }
    return {...current,sustainedWide:sustained("wide"),sustainedRepeat:sustained("repeated")};
  };
}
