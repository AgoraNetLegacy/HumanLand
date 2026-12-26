import { describe,expect,it } from "vitest";
import { canSeeContribution } from "../lib/visibility";
describe("initial contribution visibility",()=>{
 it("keeps open and superseded initial contributions private but reveals closed rounds",()=>{
  for(const state of ["OPEN","SUPERSEDED","UNKNOWN"]){
   const c={kind:"PRIMARY",memberId:"author",round:{state}};
   expect(canSeeContribution(c,"other")).toBe(false);expect(canSeeContribution(c,"author")).toBe(true);
  }
  expect(canSeeContribution({kind:"PRIMARY",memberId:"author",round:{state:"CLOSED"}},"other")).toBe(true);
  expect(canSeeContribution({kind:"RESPONSE",memberId:"author",round:{state:"OPEN"}},"other")).toBe(true);
 });
});
