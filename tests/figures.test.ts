import {expect,it} from "vitest";
import {figure} from "../lib/figures";
import {compareDistribution,fiscal} from "../lib/investigations/gambling";

it("shows a readable amount and preserves source precision",()=>{
  expect(figure(fiscal.revenue*1000,"CAD")).toEqual({short:"$2.8 billion CAD",exact:"$2,803,327,000 CAD"});
  expect(figure(-5_430_000,"USD")).toEqual({short:"−$5.43 million USD",exact:"−$5,430,000 USD"});
  expect(figure(1_450_000_000_000,"USD").short).toBe("$1.45 trillion USD");
  expect(figure(125000,"CAD").short).toBe("$125,000 CAD");
  expect(figure(999_999_999,"CAD").short).toBe("$1 billion CAD");
});
it("keeps cents after scenario calculations and displays zero once",()=>{
  expect(figure(compareDistribution(1,99).gap,"CAD").exact).toBe("$139,482.70 CAD");
  expect(figure(0,"CAD")).toEqual({short:"$0 CAD",exact:"$0 CAD"});
});
it("keeps percentage points and population counts distinct",()=>{
  expect(figure(12.5,"percent").short).toBe("12.5%");
  expect(figure(2345000,"count")).toEqual({short:"2.35 million",exact:"2,345,000"});
  expect(figure(1,"people").short).toBe("1 person");
  expect(figure(3_451_112,"people")).toEqual({short:"3.45 million people",exact:"3,451,112 people"});
  expect(()=>figure(NaN,"CAD")).toThrow();
});
