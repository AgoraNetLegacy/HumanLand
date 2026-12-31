// Build one self-contained reader. Never copy the app directory, environment or local data.
import {rolldown} from "rolldown";
import {transform} from "lightningcss";
import {mkdirSync,readFileSync,writeFileSync,readdirSync,lstatSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,relative} from "node:path";

const sandbox=process.argv.includes("--member-demo");
const out=sandbox?"member-demo-dist":"explore-dist";
mkdirSync(out,{recursive:true});
if(!lstatSync(out).isDirectory()||readdirSync(out).some(f=>f!=="index.html"||!lstatSync(out+"/"+f).isFile()))
  throw Error("Expected a dedicated output folder");
const css=[readFileSync("app/globals.css","utf8")];
const bundle=await rolldown({
  input:resolve(sandbox?"scripts/member-preview/standalone.tsx":"scripts/explore-preview.tsx"),platform:"browser",tsconfig:false,
  transform:{define:{"process.env.NODE_ENV":JSON.stringify("production")},jsx:{runtime:"automatic"}},
  onLog(level,log,forward){if(log.code!=="MODULE_LEVEL_DIRECTIVE")forward(level,log)},
  plugins:[{
    name:"public-explore",
    resolveId(path){if(path.startsWith("@/"))return resolve(path.slice(2)+".ts")},
    load(id){
      if(!id.endsWith(".module.css"))return;
      const result=transform({filename:relative(process.cwd(),id),code:readFileSync(id),cssModules:true});
      css.push(result.code.toString());
      return {moduleType:"js",code:"export default "+JSON.stringify(Object.fromEntries(Object.entries(result.exports).map(([k,v])=>[k,v.name])))};
    }
  }]
});
const {output}=await bundle.generate({format:"iife",minify:true});
await bundle.close();
if(output.length!==1||output[0].type!=="chunk"||output[0].imports.length||output[0].dynamicImports.length)
  throw Error("Expected a single self-contained reader");
const script=output[0].code.replace(/<\/script/gi,"<\\/script");
const hash=createHash("sha256").update(script).digest("base64");
const logo=readFileSync("public/flower-of-life.svg").toString("base64");
const notices=["react","react-dom","scheduler"].map(name=>name+"\n"+readFileSync("node_modules/"+name+"/LICENSE","utf8"));
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>HumanLand · ${sandbox?"Member demo":"A public square for humans alone"}</title>
${sandbox?'<meta name="robots" content="noindex">':''}
<meta name="description" content="HumanLand is a free, open-source social media platform for human-led deliberation. Explore world challenges and try a workshop as a fictional member without signing up.">
<link rel="icon" href="data:image/svg+xml;base64,${logo}">
<style>${css.join("\n")}</style></head>
<body><div id="root"></div><noscript>Enable JavaScript to explore HumanLand.</noscript>
<script>${script}</script><!--\n${notices.join("\n")}\n--></body></html>`;
writeFileSync(out+"/index.html",html);
console.log("Built "+out+"/index.html");
