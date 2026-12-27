import {describe, expect, it} from "vitest";
import {calculate, startingValues} from "../lib/investigations/rent-calculation";
import {rentExample} from "../lib/investigations/housing";

const base = startingValues(rentExample.assumptions);
describe("two-earner rent exercise", () => {
  it("reproduces edition 1 and leaves the starting figures intact", () => {
    const result = calculate(base).result!;
    expect(result.annual).toBe(83200);
    expect(result.monthly).toBeCloseTo(6933.33333333);
    expect(result.benchmark).toBe(2080);
    expect(result.gap).toBe(370);
    expect(result.share).toBeCloseTo(35.33654);
    expect(calculate({...base, rent:"2080"}).result?.gap).toBe(0);
    expect(calculate({...base, rent:"1980"}).result?.gap).toBe(-100);
    expect(calculate({...base, hours:"35"}).result?.gap).toBe(630);
    expect(calculate({...base, percent:"40"}).result?.gap).toBeCloseTo(-323.333333);
    expect(base).toEqual(startingValues(rentExample.assumptions));
  });

  it("uses fractional pay and hours without rounding intermediate results", () => {
    const result = calculate({...base, wage:"20.43", hours:"37.25", weeks:"47", percent:"30.25"}).result!;
    const income = 2 * 20.43 * 37.25 * 47;
    expect(result.annual).toBeCloseTo(income, 7);
    expect(result.gap).toBeCloseTo(2450 - income * 0.3025 / 12, 7);
    expect(calculate({...base, rent:"2080.01"}).result?.gap).toBe(0.01);
  });

  it("explains zero income without dividing by zero", () => {
    for (const key of ["hours","weeks","wage"]) {
      expect(calculate({...base, [key]:"0"}).result).toMatchObject({gap:2450, share:null, benchmark:0});
    }
    expect(calculate({...base, rent:"0"}).result?.share).toBe(0);
  });

  it("withholds stale results on missing, negative or ambiguous units", () => {
    for (const [key, text] of [["rent","-1"],["rent","2,450"],["rent","12 USD"],["hours","169"],
        ["weeks","52.5"],["weeks","53"],["percent","100.01"],["wage",""],["wage","1e3"],
        ["hours","1.005"],["rent","Infinity"],["rent","NaN"],["rent","100001"]]) {
      const {errors,result} = calculate({...base, [key]:text});
      expect(result).toBeNull();
      expect(errors).toHaveProperty(key);
    }
  });
});
