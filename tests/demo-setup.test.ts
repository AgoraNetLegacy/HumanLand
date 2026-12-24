import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {createServer} from "node:net";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
import {compatibleNode,inspectSetup,portAvailable,setupReport} from "../scripts/demo-setup.mjs";

describe("demo preflight",()=>{
  it("follows the root Node engine range",()=>{
    for(const version of ["22.12.0","23.1.0","24.24.0"])expect(compatibleNode(version)).toBe(true);
    for(const version of ["20.19.0","22.11.9","25.0.0"])expect(compatibleNode(version)).toBe(false);
  });
  it("explains a clean checkout and both busy ports without printing private errors",async()=>{
    const root=await mkdtemp(join(tmpdir(),"humanland-setup-"));
    try{
      await writeFile(join(root,"package-lock.json"),JSON.stringify({packages:{
        "":{dependencies:{next:"1.0.0"},devDependencies:{prisma:"1.0.0"}},
        "node_modules/next":{version:"1.0.0"},"node_modules/prisma":{version:"1.0.0"}
      }}));
      const report=setupReport(await inspectSetup(root,async()=>{
        throw Object.assign(new Error("private test marker"),{code:"EADDRINUSE"});
      }));
      expect(report).toContain("next, prisma");
      expect(report).toContain("npm ci");
      expect(report).toContain("Web port 3000");
      expect(report).toContain("Database port 55432");
      expect(report).toContain("Ctrl+C");
      expect(report).not.toContain("private test marker");
    }finally{await rm(root,{recursive:true,force:true})}
  });
  it("recognizes a loopback listener and releases the probe immediately",async()=>{
    const listener=createServer();
    await new Promise<void>((resolve,reject)=>listener.once("error",reject).listen(0,"127.0.0.1",resolve));
    const addr=listener.address();
    if(!addr||typeof addr==="string")throw Error("Expected a loopback listener");
    try{
      await expect(portAvailable(addr.port)).rejects.toMatchObject({code:"EADDRINUSE"});
      expect(listener.listening).toBe(true);
    }finally{await new Promise<void>(resolve=>listener.close(()=>resolve()))}
    await portAvailable(addr.port);
    await portAvailable(addr.port);
  });
});
