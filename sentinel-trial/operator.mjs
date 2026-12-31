import { randomInt } from "node:crypto";
import { buildSentinelReport } from "../lib/sentinel.mjs";
import { operatorGuide } from "../lib/sentinel-guide.mjs";
import { outcomeEvidence } from "../lib/sentinel-outcomes.mjs";
import { llamaAssessment } from "../lib/llama-server.mjs";

export const checks={
  PROVIDER:"Check provider health and affected deadlines",
  CAPACITY:"Investigate denied access and shared limits",
  COVERAGE:"Verify missing measurements",
  CLIENT:"Reproduce the failing participant flow",
  RETRIES:"Check timeouts and repeat receipts",
  MONITOR:"Monitor the next sample"
};

// Paired tasks with hand-written first checks. Randomize which variant gets
// help and interleave pairs. The reference and assignment never enter prompts.
export function operatorCases(){
  const pairs=[];
  for(let i=0;i<2;i++){
    const add=(expected,windows,refused=false,sustained=false)=>{
      const budget=refused?{exhaustedBuckets:1,rejectionObservedBuckets:1}:{};
      const groups=sustained||refused?[{scope:"workshop",layer:"global",activeBuckets:1,nearLimitBuckets:1,...budget}]:[];
      if(sustained)groups.push({scope:"workshop",layer:"account",activeBuckets:50+i,repeated:true});
      const report=buildSentinelReport(groups,new Date(0),windows);
      const guide=operatorGuide(report,{sustainedRepeat:sustained?["workshop"]:[]});
      const evidence={...outcomeEvidence(windows),refused:guide.limitRefusalObserved,sustained};
      pairs.push({expected,steps:guide.steps,evidence});
    };
    add("PROVIDER",[{providerUnavailable:1+i,actionAccepted:64+i*8}],true);
    add("CAPACITY",[{registered:53+i*7}],true,true);
    add("COVERAGE",[{registrationRejected:12+i},{sampleLoss:1},{registrationRejected:20+i}]);
    add("CLIENT",[{wrongScope:11+i,proofAccepted:2},{},{wrongScope:19+i}]);
    add("RETRIES",[{actionAccepted:55+i*4},i?{retry:8}:{expired:8}]);
    add("MONITOR",[{actionAccepted:61+i*4,retry:2}],false,true);
    add("CAPACITY",[{actionAccepted:36+i*5,expired:9}],true);
    add("MONITOR",[{registered:64+i*3,registrationRejected:2}]);
  }
  return pairs;
}

const instructions=`Select one first diagnostic check. Provider failures take priority over all other checks. Otherwise a confirmed refusal matters even with many successful completions. Incomplete measurements take priority over persistent channels. Reproduce persistent problems, investigate eight or more retries or expirations, otherwise monitor. Sustained broad activity alone does not establish harm. Never infer participant identity. Choose one code from ${JSON.stringify(checks)}.`;
const schema={type:"object",additionalProperties:false,required:["check"],properties:{check:{type:"string",enum:Object.keys(checks)}}};

/** @param {{target?:object|null,fetcher?:typeof fetch,draw?:(n:number)=>number}} [options] */
export async function makeDrill({target=null,fetcher=fetch,draw=n=>randomInt(n)}={}){
  const tasks=operatorCases();
  const half=tasks.length/2;
  for(let i=0;i<half;i++){
    const side=draw(2);
    tasks[i].assisted=!!target&&side===0;
    tasks[i+half].assisted=!!target&&side===1;
  }
  for(let i=tasks.length-1;i>0;i--){
    const j=draw(i+1);
    [tasks[i],tasks[j]]=[tasks[j],tasks[i]];
  }
  let failed=0,attempted=0,valid=0;
  for(const task of tasks){
    task.suggestion=null;
    if(!task.assisted || failed>=3)continue;
    attempted++;
    try{
      const content=await llamaAssessment(target,instructions,JSON.stringify(task.evidence),schema,fetcher);
      if(typeof content!=="string")throw Error();
      const answer=JSON.parse(content);
      if(!answer||Object.keys(answer).length!==1||typeof answer.check!=="string"||!Object.hasOwn(checks,answer.check))throw Error();
      task.suggestion=answer.check;
      valid++;failed=0;
    }catch{failed++}
  }
  return {tasks,attempted,valid,assigned:tasks.filter(t=>t.assisted).length};
}
