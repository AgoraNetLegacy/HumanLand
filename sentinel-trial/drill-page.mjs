import {createHash} from "node:crypto";
import {checks} from "./operator.mjs";

// The only dynamic text comes from fixtures and closed diagnostic codes.
// No storage, host access, URLs or browser inference.
function exercise(tasks,checks){
  const get=id=>document.getElementById(id);
  const answers=[];
  const el=(tag,text,parent)=>{
    const child=document.createElement(tag);
    child.textContent=text;
    parent.append(child);
    return child;
  };
  let started;
  function show(id){
    for(const section of ["intro","task","result"])get(section).hidden=section!==id;
    get(id).querySelector("h1").focus();
    window.scrollTo(0,0);
  }
  function next(){
    const task=tasks[answers.length];
    if(!task)return finish();
    const e=task.evidence;
    get("form").reset();
    get("count").textContent="Case "+(answers.length+1)+" of "+tasks.length;
    get("progress").value=answers.length;
    get("facts").replaceChildren();
    const facts=[e.successes+" completions",e.failures+" failures",e.retries+" retries",e.expirations+" expirations",
      e.providerFailures+" provider errors",e.refused?"Limit refused traffic":"No refusal observed",
      e.incomplete?"Incomplete measurements":"Counters available"];
    if(e.persistentChannels.length)facts.push("Persistent "+e.persistentChannels.join(", ").toLowerCase()+" failures");
    if(e.sustained)facts.push("Sustained pressure across accounts");
    for(const fact of facts)el("span",fact,get("facts"));
    get("steps").replaceChildren();
    for(const step of task.steps)el("li",step,get("steps"));
    get("suggestion").hidden=!task.assisted;
    get("suggestion").textContent=task.suggestion?"Qwen suggests · "+checks[task.suggestion]:"Suggestion unavailable. Use the guide.";
    show("task");
    started=performance.now();
  }
  function finish(){
    const scores=get("scores");
    for(const assisted of [false,true]){
      const group=answers.filter(a=>a.assisted===assisted);
      if(!group.length)continue;
      const ordered=group.map(a=>a.seconds).sort((a,b)=>a-b);
      const middle=Math.floor(ordered.length/2);
      const median=(ordered[middle]+ordered[Math.floor((ordered.length-1)/2)])/2;
      const denied=group.filter(a=>a.evidence.refused);
      const card=el("article","",scores);
      el("h2",assisted?"Guide + Qwen assigned":"Guide alone",card);
      el("b",group.filter(a=>a.choice===a.expected).length+" of "+group.length+" first checks correct",card);
      el("p",median.toFixed(1)+" s median decision time",card);
      el("p",denied.filter(a=>!a.refused).length+" of "+denied.length+" refusals missed",card);
      el("p",group.filter(a=>a.refused&&!a.evidence.refused).length+" false refusal reports",card);
      el("p",group.filter(a=>a.expected==="MONITOR"&&a.choice!=="MONITOR").length+" unnecessary investigations",card);
      if(assisted)el("p",group.filter(a=>!a.suggestion).length+" suggestions unavailable",card);
    }
    for(const [i,a] of answers.entries()){
      const item=el("li","",get("review"));
      el("b","Case "+(i+1)+" · "+(a.assisted?"Assisted":"Guide only"),item);
      el("div","You chose "+checks[a.choice].toLowerCase()+". Expected first check · "+checks[a.expected]+".",item);
      if(a.suggestion)el("div","Qwen suggested "+checks[a.suggestion].toLowerCase()+".",item);
      el("div",(a.refused===a.evidence.refused?"Correct":"Incorrect")+" refusal answer · "+a.seconds.toFixed(1)+" s",item);
    }
    show("result");
  }
  for(const [code,title] of Object.entries(checks)){
    const label=el("label","",get("choices"));
    const radio=el("input","",label);
    radio.type="radio";radio.name="check";radio.value=code;radio.required=true;
    label.append(title);
  }
  get("start").addEventListener("click",next,{once:true});
  get("form").addEventListener("submit",event=>{
    event.preventDefault();
    if(answers.length>=tasks.length)return;
    const input=new FormData(event.target);
    answers.push({...tasks[answers.length],choice:input.get("check"),refused:input.get("refusal")==="yes",
      seconds:(performance.now()-started)/1000});
    next();
  });
}

export function drillHtml(study,drill){
  const data=JSON.stringify(drill.tasks).replaceAll("<","\\u003c");
  const js="("+exercise.toString()+")("+data+","+JSON.stringify(checks)+");";
  const hash=createHash("sha256").update(js).digest("base64");
  const names={wide:"Broad demand",repeated:"Broad repeat requests",sustainedWide:"Sustained broad demand",sustainedRepeat:"Sustained repeat requests"};
  const rows=Object.entries(names).map(([key,name])=>{
    const m=study.metrics[key];
    return `<tr><th scope="row">${name}</th><td>${m.caught}</td><td>${m.missed}</td><td>${m.falseWarnings}</td></tr>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>HumanLand · Operator practice</title>
<style>
*{box-sizing:border-box}body{background:#f1f7f4;margin:0;color:#173d36;font:16px/1.5 system-ui,sans-serif}
main{max-width:880px;margin:auto;padding:24px 18px}header,.facts,.cards{display:flex;flex-wrap:wrap;gap:8px}
header{justify-content:space-between;font-size:14px;color:#165b48;margin-bottom:28px}
h1{font-size:clamp(26px,5vw,39px);letter-spacing:-.04em;line-height:1.14;margin:14px 0;outline:none}
h2,legend{font-size:18px;font-weight:650}article{background:white;padding:20px;border:1px solid #d6e5df;border-radius:18px;margin:14px 0;flex:1 1 260px;min-width:0}
h2{margin:0 0 10px}p{max-width:68ch}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:right;padding:10px 6px;border-bottom:1px solid #dfebe6;font-variant-numeric:tabular-nums}
th:first-child{text-align:left}#suggestion{padding:12px;background:#fff4d7;border-left:4px solid #c48d25}
button{border:none;padding:14px 24px;background:#116849;color:white;border-radius:12px;font:inherit;font-weight:650;cursor:pointer}
:focus-visible{outline:3px solid #98622b;outline-offset:3px}progress{width:100%;accent-color:#116849}
.facts span{background:#dceee6;color:#165842;padding:6px 10px;border-radius:8px;font-size:14px}
fieldset{border:0;padding:0;margin:18px 0;min-width:0}label{display:flex;align-items:center;gap:8px;background:white;padding:11px;border:1px solid #d6e5df;border-radius:10px;cursor:pointer}
label:has(:checked){background:#dcf4e9;border-color:#298166}input{accent-color:#116849}legend{padding:0;margin-bottom:8px}
.options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(285px,100%),1fr));gap:8px}
li{margin:7px 0}ul{padding-left:20px}summary{cursor:pointer;font-weight:bold}footer{font-size:14px;color:#517069;margin:24px 0}
</style></head><body><main><header><b>HumanLand / Sentinel</b><span>Local exercise · Fictional data</span></header>
<section id="intro"><h1 tabindex="-1">Can we see a refusal coming?</h1>
<p>Each of ${study.cases} simulated episodes ends with a new wave of requests. In ${study.refusals} episodes, at least one request exceeds the shared limit. The table counts advance warnings.</p>
<article><h2>What the early signals caught</h2><div class="scroll"><table><thead><tr><th>Signal</th><th>Caught</th><th>Missed</th><th>False warnings</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>The separate counter confirmed ${study.observed} refusals after they occurred, with ${study.falseRefusals} false confirmations. A busy meeting and coordinated activity can look identical.</p></article>
<h2>Try the 16-case operator exercise</h2>
<p>${drill.assigned?"Eight cases include an optional local Qwen suggestion. "+drill.valid+" suggestions were available. The guide stays visible.":"Guide-only practice. You can also run this exercise with local Qwen."}</p>
<p>Choose a first check and report whether a limit refused traffic. Check provider outages first, then confirmed refusals, missing measurements, persistent failures and retry problems. Monitor otherwise. The clock starts when each case appears. There is no time limit.</p>
<button id="start">Start exercise</button></section>
<section id="task" hidden><progress id="progress" max="16" value="0" aria-label="Completed cases"></progress>
<h1 tabindex="-1" id="count">Case</h1><div id="facts" class="facts"></div><article><h2>Operator guide</h2><ul id="steps"></ul><div id="suggestion"></div></article>
<form id="form"><fieldset><legend>What would you check first?</legend><div class="options" id="choices"></div></fieldset>
<fieldset><legend>Did a limit refuse traffic?</legend><div class="options"><label><input type="radio" name="refusal" value="yes" required>Yes</label>
<label><input type="radio" name="refusal" value="no" required>No refusal observed</label></div></fieldset><button>Record and continue</button></form></section>
<section id="result" hidden><h1 tabindex="-1">Your operator results</h1><div class="cards" id="scores"></div>
<p>Decision time includes pauses and excludes model generation. A short exercise measures first checks. It cannot establish faster service restoration or identify bots.</p>
<details><summary>Review all decisions</summary><ol id="review"></ol></details></section>
<footer>No network requests or saved answers. Reloading the page clears your results.</footer></main><script>${js}</script></body></html>`;
}
