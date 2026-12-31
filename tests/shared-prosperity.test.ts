import {describe,expect,it} from "vitest";
import {baseline,simulate,trial} from "../scripts/member-preview/workforce";

describe("Shared Prosperity",()=>{
  it("rounds exact half hundredths up and never sells partial work",()=>{
    for(let gain=-20;gain<=50;gain++)for(let hours=30;hours<=40;hours++){
      const model=simulate({...trial,gain,hours});
      const numerator=hours*(100+gain);
      expect(model.capacity).toBe(Math.floor((numerator*5+1)/2)/100);
      expect(model.available).toBe(Math.floor(numerator/4));
      expect(model.hoursBack).toBe((40-hours)*52);
      expect(model.fullTimeNeeded).toBe(Math.ceil(10000/(100+gain)));
    }
    expect(simulate({...trial,gain:1,hours:37}).capacity).toBe(93.43);
  });
  it("compares the original week with sold output in the trial",()=>{
    expect(simulate(baseline)).toMatchObject({profit:15000,revenue:150000,sold:1000,hoursBack:0});
    expect(simulate(trial)).toMatchObject({capacity:112.5,available:1125,sold:1100,profit:23000,
      breakEven:924,hoursBack:208,fullTimeNeeded:80,realPayroll:100000});
    expect(simulate({...trial,orders:850}).profit).toBe(-9500);
    expect(simulate({...trial,orders:923}).profit).toBeLessThan(0);
    expect(simulate({...trial,orders:924}).profit).toBeGreaterThan(0);
  });
  it("separates changes in jobs, purchasing power, time, pay and business costs",()=>{
    const fewer=simulate({...trial,jobs:80,hours:40,prices:25});
    expect(fewer).toMatchObject({capacity:100,realPayroll:64000,realPay:800,profit:30000});
    const costly=simulate({...trial,pay:1100,overhead:17000,tools:7000,spillover:5});
    expect(costly).toMatchObject({profit:9000,realPay:1100,hoursBack:-52});
    expect(simulate({...trial,gain:5,spillover:4})).toMatchObject({capacity:94.5,hoursBack:0,sold:945});
  });
});
