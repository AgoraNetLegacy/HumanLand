import {checkOfflineClaims} from "./check-examination-browser.mjs";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {exerciseBus} from "./check-bus-browser.mjs";
import {exerciseRegister} from "./check-register-browser.mjs";

export async function exerciseOffline(browser,file,width=390){
  const page=await browser.newPage({viewport:{width,height:850},offline:true});
  const requests=[],errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{
    if(!/^(file|blob):/.test(r.url()))requests.push(r.method());
  });
  try{
    await page.goto(pathToFileURL(file).href);
    await exerciseRegister(page);
    await page.getByRole("radio",{name:/Give the clerk/}).press("Space");
    await page.getByRole("button",{name:"The Last Bus",exact:true}).press("Enter");
    await exerciseBus(page);
    await page.getByRole("button",{name:"Seven Days",exact:true}).press("Enter");
    await page.getByRole("status").getByText("2 short").waitFor();
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
  }finally{await page.close()}
}

export async function checkOfflineSimulations(browser){
  const dir=await mkdtemp(join(tmpdir(),"hl-sim-"));
  try{
    const file=join(dir,"exercises.html");
    const build=()=>spawnSync(process.execPath,["scripts/build-simulations.mjs",file],{encoding:"utf8",timeout:25000});
    const first=build();
    assert.equal(first.status,0,first.stderr);
    const original=await readFile(file);
    const second=build();
    assert.equal(second.status,1);
    assert.match(second.stderr,/already exists/);
    assert.deepEqual(await readFile(file),original);
    await exerciseOffline(browser,file);
    const claims=join(dir,"claims.html");
    const result=spawnSync(process.execPath,["scripts/build-simulations.mjs","--claims",claims],{encoding:"utf8",timeout:25000});
    assert.equal(result.status,0,result.stderr);
    await checkOfflineClaims(browser,claims);
  }finally{await rm(dir,{recursive:true,force:true})}
}
