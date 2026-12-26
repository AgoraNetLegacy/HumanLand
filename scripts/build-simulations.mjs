// Build from a trusted checkout. The only input argument is a new output path.
import {rolldown} from "rolldown";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";

const claims=process.argv[2]==="--claims";
const [destination,...extra]=process.argv.slice(claims?3:2);
const title=claims?"Examine this claim":"Simulations";
if(!destination?.endsWith(".html")||extra.length){
  console.error("Usage: npm run "+(claims?"claims":"simulations")+":offline -- NEW_FILE.html");
  process.exit(2);
}
const sheet=resolve(claims?"app/components/claim-examination.module.css":"app/projects/simulations/simulation.module.css");
const css=readFileSync(sheet,"utf8");
const bundle=await rolldown({
  input:resolve(claims?"scripts/offline-claims.tsx":"scripts/offline-simulations.tsx"),platform:"browser",tsconfig:false,
  transform:{define:{"process.env.NODE_ENV":JSON.stringify("production")},jsx:{runtime:"automatic"}},
  onLog(level,log,forward){
    if(log.code!=="MODULE_LEVEL_DIRECTIVE")forward(level,log);
  },
  plugins:[{
    name:"single-stylesheet",
    // Only one stylesheet is embedded, so the original class names are unique.
    resolveId(path,importer){
      if(importer&&resolve(importer,"..",path)===sheet)return "\0simulation-styles";
    },
    load(id){
      if(id==="\0simulation-styles")return "export default new Proxy({}, {get:(_,key)=>key})";
    }
  }]
});
const {output}=await bundle.generate({format:"iife",minify:true});
await bundle.close();
if(output.length!==1||output[0].type!=="chunk"||output[0].imports.length||output[0].dynamicImports.length)
  throw Error("Expected a self-contained simulation bundle");
const script=output[0].code.replace(/<\/script/gi,"<\\/script");
const hash=createHash("sha256").update(script).digest("base64");
const licenses=["react","react-dom","scheduler"].map(name=>name+"\n"+readFileSync("node_modules/"+name+"/LICENSE","utf8"));
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>HumanLand · ${title}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f8f2;padding:clamp(14px,4vw,42px);font:15px/1.5 system-ui,sans-serif;color:#183e36}
button,input{font:inherit}
#picker,footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px;max-width:1100px;margin:0 auto 20px}
#picker button{border:1px solid #a8c8b9;border-radius:9px;padding:10px 14px;font-weight:650;cursor:pointer;color:#1d5946;background:white}
#picker button[aria-pressed=true]{background:#205d49;color:white}
#picker button:focus-visible{outline:3px solid #1d5946;outline-offset:3px}
#picker span,footer{font-size:13px;color:#48615a}
footer{margin-top:20px}footer a{color:inherit}
#claims{max-width:940px;margin:auto}
#claims>small{color:#306652;font-weight:700;letter-spacing:.12em}
#claims>h1{font:600 clamp(32px,5vw,48px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:12px 0}
#claims>p{max-width:75ch;margin:0 0 18px}
${css}
</style></head>
<body><main id="root"><h1>HumanLand · ${title}</h1>
<p>Open this file in a browser with JavaScript enabled to try the offline exercises.</p></main>
<footer>HumanLand · Fictional exercises · AGPL-3.0-only
<a href="https://github.com/AgoraNetLegacy/HumanLand/tree/work/passkey-lab">Source code</a></footer>
<script>${script}</script>
<!-- ${licenses.join("\n")} -->
</body></html>`;
try{
  writeFileSync(destination,html,{flag:"wx",mode:0o600});
}catch(error){
  if(error.code!=="EEXIST")throw error;
  console.error("The output file already exists. Choose a new filename.");
  process.exit(1);
}
console.log("Created offline "+title+" ·",Buffer.byteLength(html),"bytes");
