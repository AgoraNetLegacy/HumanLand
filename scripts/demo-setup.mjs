// Keep this dependency-free so it can explain a missing or partial npm ci.
// Do not open a database, read .env or inspect the process using a port.
import {access,readFile} from "node:fs/promises";
import {constants} from "node:fs";
import {createServer} from "node:net";
import {join} from "node:path";

export const webPort=3000;
export const databasePort=55432;

export function compatibleNode(version) {
  const [major,minor]=version.split(".").map(Number);
  return (major===22 && minor>=12) || major===23 || major===24;
}

export function portAvailable(port) {
  return new Promise((resolve,reject)=>{
    const server=createServer();
    server.once("error",reject);
    server.listen({host:"127.0.0.1",port,exclusive:true},()=>server.close(resolve));
  });
}

async function installed(path, expected) {
  try {
    return !!expected && JSON.parse(await readFile(join(path,"package.json"),"utf8")).version===expected;
  } catch {return false}
}

export async function inspectSetup(root, probe=portAvailable) {
  const results=[];
  const check=(name,ok,fix)=>results.push({name,ok,fix});
  check("Node "+process.versions.node,compatibleNode(process.versions.node),"Use Node.js 24 or 22.12+ in the 22 series.");
  const {packages}=JSON.parse(await readFile(join(root,"package-lock.json"),"utf8"));
  const deps=Object.keys({...packages[""].dependencies,...packages[""].devDependencies});
  const missing=[];
  for (const dep of deps) {
    const key="node_modules/"+dep;
    if (!await installed(join(root,key),packages[key]?.version)) missing.push(dep);
  }
  check("Locked direct dependencies",!missing.length,
    "Missing or different versions of "+missing.join(", ")+". Stop any running demo, then run npm ci.");
  const platform=process.platform==="win32"?"windows":process.platform;
  const key="node_modules/@embedded-postgres/"+platform+"-"+process.arch;
  const native=join(root,key);
  let binaries=await installed(native,packages[key]?.version);
  if (binaries) {
    for (const bin of ["pg_ctl","postgres","initdb"]) {
      try {await access(join(native,"native","bin",bin+(platform==="windows"?".exe":"")),constants.X_OK)}
      catch {binaries=false}
    }
  }
  check("Embedded PostgreSQL for "+platform+"-"+process.arch,binaries,
    packages[key]?"Install optional packages with npm ci --include=optional. Check executable permissions.":
      "No bundled database for this platform. See the Docker instructions in docs/DEMO-GUIDE.md.");
  if (process.getuid?.()===0) check("Local user",false,"Run the demo as a regular user. PostgreSQL refuses to start as root.");
  for (const [port,name] of [[webPort,"Web"],[databasePort,"Database"]]) {
    let error;
    try {await probe(port)} catch (e) {error=e}
    check(name+" port "+port,!error,error?.code==="EADDRINUSE"
      ?"Already in use. Check for an earlier demo in another terminal. Stop that demo with Ctrl+C before restarting."
      :"Could not bind to 127.0.0.1. Check local network permissions.");
  }
  return results;
}

export function setupReport(results) {
  return results.map(({name,ok,fix})=>ok?"OK    "+name:"CHECK "+name+" — "+fix).join("\n");
}
