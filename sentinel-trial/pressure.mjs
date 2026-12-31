// Synthetic budget arithmetic only. Two aligned one-minute budgets, polled
// every 30 seconds. The final half-minute is withheld from the forecasters.
import { LAB_BUDGET_LIMITS } from "../lib/lab-budget-policy.mjs";
import { breadth,repeatFloor,pressureWatch } from "../lib/sentinel-pressure.mjs";
import { buildSentinelReport } from "../lib/sentinel.mjs";
import { operatorGuide } from "../lib/sentinel-guide.mjs";

const limit=LAB_BUDGET_LIMITS.global.workshop;
const methods=["wide","repeated","sustainedWide","sustainedRepeat"];
function sample(counts,seconds){
  const demand=counts.reduce((sum,n)=>sum+n,0);
  const accountLimit=LAB_BUDGET_LIMITS.account.workshop;
  if(counts.some(n=>n<1||n>=accountLimit)||demand>limit)throw Error("An observation already refused traffic");
  const groups=[
    {scope:"workshop",layer:"global",activeBuckets:1,nearLimitBuckets:Number(demand*5>=limit*4),exhaustedBuckets:Number(demand===limit)},
    {scope:"workshop",layer:"account",activeBuckets:counts.length,
      nearLimitBuckets:counts.filter(n=>n*5>=accountLimit*4).length,
      repeated:counts.filter(n=>n>=repeatFloor).length>=breadth}
  ];
  return buildSentinelReport(groups,new Date(seconds*1000));
}

export function pressureCases(){
  const cases=[];
  for(let i=0;i<24;i++){
    const n=240+i*2;
    const once=Array(n).fill(1);
    // Same number of active buckets, same total volume. Concentrate repeat
    // requests in either 12 buckets or 36. Keep each far below its cap.
    const spread=k=>Array.from({length:80},(_,j)=>1+Math.floor((n-80)/k)*Number(j<k)+Number(j<(n-80)%k));
    const narrow=spread(12),wide=spread(36);
    const quiet=Array(30+i).fill(1);
    const add=(family,first,second,more)=>{
      const before=[sample(first,0),sample(first,30),sample(second,60)];
      const demand=second.reduce((a,b)=>a+b,0)+more;
      const refused=demand>limit;
      const after=buildSentinelReport([{scope:"workshop",layer:"global",activeBuckets:1,
        nearLimitBuckets:Number(demand*5>=limit*4),exhaustedBuckets:Number(demand>=limit),
        rejectionObservedBuckets:Number(refused)}],new Date(90000));
      cases.push({family,before,refused,after});
    };
    const room=limit-n;
    add("one-off attendance",once,quiet,8);
    add("brief reconnects",wide,quiet,10);
    add("busy meeting",wide,wide,room);
    add("scripted lookalike",wide,wide,room);
    add("concentrated help requests",narrow,narrow,room);
    add("public meeting overflow",wide,wide,room+1+i);
    add("coordinated overflow",wide,wide,room+1+i);
    add("single-action overflow",once,once,room+4);
    add("late rise",quiet,wide,room+7);
    add("unexpected overflow",quiet,quiet,limit);
  }
  return cases;
}

export function pressureStudy(){
  const cases=pressureCases();
  const metrics=Object.fromEntries(methods.map(m=>[m,{caught:0,missed:0,falseWarnings:0,quiet:0}]));
  let refusals=0,observed=0,falseRefusals=0;
  for(const {before,after,refused} of cases){
    const observe=pressureWatch();
    const readings=before.map((report,i)=>observe(report,i*30000));
    for(const method of methods){
      const warned=readings.some(r=>r[method].length);
      metrics[method][refused?(warned?"caught":"missed"):(warned?"falseWarnings":"quiet")]++;
    }
    if(refused)refusals++;
    if(operatorGuide(after).limitRefusalObserved){
      if(refused)observed++;else falseRefusals++;
    }
  }
  return {cases:cases.length,refusals,observed,falseRefusals,metrics};
}
