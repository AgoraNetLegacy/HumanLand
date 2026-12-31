import {it,expect} from "vitest";
import {spawnSync} from "node:child_process";

// Exercise the same dependency-free commands an offline operator will use.
it("checks signed checkpoints, mirror repair and restoration in a clean reader",()=>{
  const result=spawnSync(process.execPath,["--experimental-strip-types","scripts/test-checkpoints.mjs"],{
    encoding:"utf8",timeout:90000
  });
  expect(result.status,result.stdout+result.stderr).toBe(0);
  expect(result.stdout).toContain("Clean reader");
},100000);
