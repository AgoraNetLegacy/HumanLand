// Self-contained, script-free reading copy. Never embed the source JSON,
// filenames, account data or links to live services. All record text is plain.
import type {Document} from "./directory";
import type {Collection,Reference} from "./recovery";

function text(value:string){
  return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#39;");
}

const styles=`
*{box-sizing:border-box}
html{scroll-padding:18px}
body{margin:0;background:#f6f7f2;color:#193c34;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
main,header,footer{max-width:990px;margin:auto;padding:0 24px}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
header{padding-block:24px}
.brand{display:flex;gap:10px;align-items:center;font-size:22px;font-weight:750;letter-spacing:-1px}
small,.eyebrow{font:700 12px/1.4 system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#43675c}
a{color:#1b5c48;text-underline-offset:4px}
a:focus-visible,summary:focus-visible{outline:3px solid #1a775d;outline-offset:4px}
h1,h2,h3,p{margin:0}
h1,h2{font-family:Georgia,serif;line-height:1.1;letter-spacing:-.035em}
h1{font-size:clamp(36px,6vw,62px);margin:10px 0}
h2{font-size:clamp(28px,4vw,40px);max-width:25ch;margin:10px 0 16px}
h3{font-size:18px;line-height:1.35}
p{max-width:70ch}
.hero{background:#dfefe5;padding:clamp(22px,5vw,46px);border-radius:20px}
.hero p{max-width:58ch}
nav{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));margin:16px 0 32px}
nav a,nav span{border:1px solid #d1ddd5;background:white;border-radius:12px;padding:18px;display:grid;gap:7px;text-decoration:none}
nav a:hover{border-color:#24644f}
nav b{font:700 23px Georgia,serif}
nav small{letter-spacing:.04em}
article{background:white;border:1px solid #dae4dd;border-radius:18px;margin:18px 0;padding:clamp(18px,4vw,36px)}
.question{font-size:18px;margin-bottom:20px}
.metrics{background:#eff5ee;display:flex;gap:24px;padding:18px;border-radius:10px;margin:18px 0;flex-wrap:wrap;align-items:center}
.metrics b{display:block;font:700 30px Georgia,serif}
.metrics span{flex:1 1 150px}
.note{border-left:4px solid #427860;padding:6px 16px;margin:16px 0}
.dissent{background:#fff5e3;border-radius:10px;padding:18px;margin:16px 0;color:#60411c}
h3+p{margin-top:6px}
dl{display:grid;grid-template-columns:1fr 1fr;gap:16px 28px}
dt{font-weight:700;margin-bottom:4px}
dd{margin:0;color:#35574e}
details{border-top:1px solid #dce7df;padding:13px 0;margin-top:8px}
summary{cursor:pointer;font-weight:650}
details[open]>summary{margin-bottom:16px}
ol{padding-left:22px}
li+li{margin-top:18px}
code{font:13px/1.6 monospace;display:block;overflow-wrap:anywhere}
.earlier{margin-top:24px}
footer{padding-block:20px 48px;color:#486459;font-size:14px}
@media(max-width:620px){main,header,footer{padding-inline:14px}dl{grid-template-columns:1fr}.metrics{gap:12px 22px}nav{gap:8px;margin-bottom:20px}nav a,nav span{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 16px}nav b{font-size:20px}header{padding-block:16px}.row{font-size:14px}}
`;

function edition(file:Document){
  const {record:r,manifest}=file;
  const m=r.measure;
  const fields=[
    ["Human impact",r.impact],["Working assumption",r.assumption],["Possible causes",r.causes],
    ["Existing system",r.system],["Proposed change",r.proposal],["Experiment",r.experiment]
  ];
  return `<p class="question">${text(r.question)}</p>
    ${m?`<div class="metrics"><div><small>Observed</small><b>${m.observed??"Pending"}</b></div>
      <div><small>Target</small><b>${m.target}</b></div><span>Out of ${m.total} · ${text(m.unit)}</span></div>`:""}
    <div class="note"><h3>${text(r.kind)} · ${text(r.date)}</h3><p>${text(r.reason)}</p></div>
    <dl>${fields.map(([key,value])=>`<div><dt>${key}</dt><dd>${text(value)}</dd></div>`).join("")}</dl>
    <div class="dissent"><h3>Unresolved disagreement</h3><p>${text(r.dissent)}</p></div>
    <h3>What would you check next?</h3><p>${text(r.next)}</p>
    <details><summary>Evidence and limits (${r.sources.length})</summary><ol>
    ${r.sources.map(s=>`<li><b>${text(s.title)}</b> · ${text(s.date)}
      <p>${text(s.method)}</p><p>${text(s.finding)}</p><p><b>Limit</b> · ${text(s.limit)}</p></li>`).join("")}</ol></details>
    <details><summary>Edition record</summary>
    <p>${text(r.id)} · Edition ${r.version}</p>${r.policy?`<p>Review policy · ${text(r.policy)}</p>`:""}
    <p>SHA-256</p><code>${text(manifest.digest)}</code>
    ${r.previous?`<p>Previous edition</p><code>${text(r.previous)}</code>`:""}</details>`;
}

function article(files:Document[]){
  const last=files.at(-1)!;
  const r=last.record;
  return `<article id="${text(r.id)}">
    <div class="row"><small>${text(r.topic)} · Edition ${r.version} in this copy</small><a href="#cases">All cases ↑</a></div>
    <h2>${text(r.title)}</h2>${edition(last)}
    ${r.id==="HL-WATER-0001"?'<p>Related exercise in the local app · <code>/projects#refill</code>This route is a navigation aid. The signed history contains no project edition.</p>':""}
    <h3 class="earlier">Earlier editions</h3>
    ${files.slice(0,-1).reverse().map(f=>`<details><summary>Edition ${f.record.version} · ${text(f.record.kind)} · ${text(f.record.date)}</summary>
      <h3>${text(f.record.title)}</h3>${edition(f)}</details>`).join("")}</article>`;
}

export function renderReader(collection:Collection,reference:Reference){
  const histories=[...collection.values()].reverse();
  const editions=histories.reduce((n,h)=>n+h.length,0);
  const withheld=reference.plan.entries.filter(e=>e.status==="withheld");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>World challenges · HumanLand offline library</title><style>${styles}</style></head>
  <body><header><div class="brand"><svg aria-hidden="true" width="38" height="38" viewBox="-22 -22 44 44" stroke="#327359" fill="none">
  <circle r="21"/><circle r="10"/>${Array.from({length:6},(_,i)=>`<circle cx="10" r="10" transform="rotate(${i*60})"/>`).join("")}
  </svg>humanland</div><small>Offline library</small></header>
  <main><section class="hero"><div class="eyebrow">Fictional exercise · ${collection.size} cases · ${editions} editions</div>
  <h1>World challenges</h1>
  <p>Follow a decision back to its evidence. Open earlier editions to see what changed and which objections remain.</p></section>
  <nav id="cases" aria-label="Cases in this copy">${histories.map(files=>{
    const r=files.at(-1)!.record;
    return `<a href="#${text(r.id)}"><b>${text(r.topic)} ↘</b><small>${files.length} editions</small></a>`;
  }).join("")}${withheld.map(e=>`<span><small>Withheld</small>${text(e.id)}</span>`).join("")}</nav>
  <p>These are the latest editions in this saved copy. Newer editions may exist elsewhere.</p>
  ${histories.map(article).join("")}</main>
  <footer><p>This read-only copy cannot establish truth, approval or current status. Compare the original JSON files with a reference held separately.</p>
  <div>Recovery reference · SHA-256<code>${text(reference.manifest.digest)}</code></div></footer></body></html>`;
}
