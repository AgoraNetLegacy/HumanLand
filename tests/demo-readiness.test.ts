import {mkdtemp, mkdir, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {describe,expect,it,vi} from "vitest";
import {demoPages,pageReady,watchDemoInputs} from "../scripts/demo-readiness.mjs";

describe("local demo recovery",()=>{
  it("verifies both the guest library and the individual case",()=>{
    expect(demoPages.map(([path])=>path)).toEqual(expect.arrayContaining([
      "/passkeys","/projects","/inbox","/challenges","/challenges/HL-WATER-0001"
    ]));
    expect(pageReady(undefined, "HumanLand", "Explore")).toBe(false);
    for(const [,marker,section] of demoPages) {
      expect(pageReady('<main>Loading</main>',marker,section)).toBe(false);
      expect(pageReady('<main '+marker+'>',marker,section)).toBe(true);
      const failure='<main '+marker+'><section data-community="restart">';
      expect(()=>pageReady(failure,marker,section)).toThrow("could not load "+section+".");
    }
  });

  it("does not suggest reinstalling dependencies for a history check failure",()=>{
    const check=()=>pageReady('<section data-archive="unavailable">','data-archive="ready"',"World challenges");
    expect(check).toThrow("edition history");
    expect(check).not.toThrow("npm ci");
  });

  it("warns once after an update without restarting the app",async()=>{
    const root=await mkdtemp(join(tmpdir(),"humanland-inputs-"));
    const schema=join(root,"prisma","schema.prisma");
    const notify=vi.fn();
    let stop:undefined|(()=>void);
    try {
      await mkdir(join(root,"prisma","migrations"),{recursive:true});
      await writeFile(schema,"first");
      await writeFile(join(root,"package-lock.json"),"{}");
      stop=watchDemoInputs(root,notify,25);
      await new Promise(resolve=>setTimeout(resolve,100));
      expect(notify).not.toHaveBeenCalled();
      await writeFile(schema,"second version");
      await vi.waitFor(()=>expect(notify).toHaveBeenCalledWith(expect.stringContaining("npm ci && npm run demo")));
      await mkdir(join(root,"prisma","migrations","new"));
      await new Promise(resolve=>setTimeout(resolve,100));
      expect(notify).toHaveBeenCalledTimes(1);
    } finally {
      stop?.();
      await rm(root,{recursive:true,force:true});
    }
  });
});
