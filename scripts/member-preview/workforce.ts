export const workforceId="question-productivity-gains";

export type Plan={
  gain:number; hours:number; jobs:number; pay:number; orders:number;
  overhead:number; tools:number; prices:number; spillover:number;
};

export const baseline:Plan={
  gain:0,hours:40,jobs:100,pay:1000,orders:1000,
  overhead:15000,tools:0,prices:0,spillover:0
};
export const trial:Plan={...baseline,gain:25,hours:36,orders:1100,tools:5000};
export const cases=[
  {label:"Shorter week",plan:trial},
  {label:"Fewer jobs",plan:{...trial,hours:40,jobs:80,orders:1000}},
  {label:"Weak demand",plan:{...trial,orders:850}},
  {label:"Extra review",plan:{...trial,gain:5,spillover:4}}
];

export const price=150, parts=20;

// Integer inputs. Keep fractional capacity until the final display or sale.
// One standard repair takes four hours before assistance.
export function simulate(plan:Plan){
  const {jobs,hours,gain,pay,orders,overhead,tools,prices,spillover}=plan;
  const effort=jobs*hours*(100+gain);
  const capacity=Math.round(effort/40)/100;
  const available=Math.floor(effort/400);
  const sold=Math.min(orders,available);
  const revenue=sold*price;
  const payroll=jobs*pay;
  const costs=payroll+overhead+tools+sold*parts;
  return {
    capacity,available,sold,revenue,payroll,costs,profit:revenue-costs,
    breakEven:Math.ceil((payroll+overhead+tools)/(price-parts)),
    hoursBack:(40-hours-spillover)*52,
    fullTimeNeeded:Math.ceil(10000/(100+gain)),
    realPayroll:Math.round(payroll*100/(100+prices)),
    realPay:Math.round(pay*100/(100+prices))
  };
}

export const workforceSteps=[
  {
    posts:[
      "I spend the last hour of my shift writing up repairs. Could AI draft the notes while I check the work and talk to customers?",
      "I run the shop. We need enough people on every shift to take urgent calls. How would a shorter week work on Fridays?"
    ],
    prompt:"Which task would you hand to AI, and which decision must stay with a person?"
  },
  {
    posts:[
      "Count the time I spend correcting drafts, including work after my shift ends.",
      "Before a trial, record hours, pay, stress, repeat repairs, customer wait times and profit after costs. Compare with a similar team doing the same kinds of jobs."
    ],
    prompt:"What would show that workers and customers both benefited?"
  },
  {
    posts:[
      "We changed our booking system that month too. Maybe it cut the paperwork.",
      "If we finish more jobs but customers keep coming back for fixes, have we really gained anything?"
    ],
    prompt:"How would you separate the effect of AI from other changes?"
  },
  {
    posts:[
      "Keeping our pay means we can still spend at local businesses. What happens to demand if many employers cut jobs?",
      "A small shop might need the savings just to stay open. Extra capacity earns nothing if there are no more orders."
    ],
    prompt:"What would make the shorter week fail, and who would bear the cost?"
  },
  {
    posts:[
      "My draft for a Human-AI Prosperity Compact gives workers a say in tool choice, paid training and the right to reject a draft. No individual speed quotas.",
      "Try eight weeks with jobs and weekly pay protected. Stagger time off for coverage. Compare a shorter week with using the same time for quality checks and customer care."
    ],
    prompt:"How would you share the time saved among staff, customers and the business?"
  },
  {
    posts:[
      "Would you still choose 36 hours if the gain after checking drafts were only 5%? Try it in the calculator.",
      "Subtract software, training and extra staffing costs from the value of work actually sold. Compare that with changes in stress and customer complaints."
    ],
    prompt:"What minimum results would justify continuing your preferred plan?"
  },
  {
    posts:[
      "Record objections from part-time staff and trainees too. Who loses a chance to learn when AI handles routine work?",
      "At week eight, have staff and management review the results together. Pause earlier if unpaid overtime rises or repair quality falls."
    ],
    prompt:"What would you publish, who could challenge it and when would you reconsider?"
  }
];
