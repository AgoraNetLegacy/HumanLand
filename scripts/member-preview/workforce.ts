export const workforceId="question-productivity-gains";

export function compareWeek(gain:number,hours:number){
  // 100 workers, 40 hours each, fixed weekly pay. Gain includes review time.
  const rate=1+gain/100;
  return {
    capacity:Number((100*hours*rate/40).toFixed(2)),
    hoursBack:(40-hours)*52,
    fullTimeNeeded:Math.ceil(100/rate)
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
