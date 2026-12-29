// BCLC consolidated statements, 31 March 2025. Amounts in thousands of CAD.
// Use the annual distribution for the scenario. Cash paid includes settlement
// of earlier balances. The province's distribution includes revenue sharing.
export const fiscal = {
  revenue:2_803_327, expenses:1_320_603, indirectTax:75_166,
  netIncome:1_407_558, federal:12_731, distribution:1_394_827, cashPaid:1_448_193
} as const;

export const gamblingTopic="question-gambling-revenue";
export const statements="https://bcbudget.gov.bc.ca/Annual_Reports/2024_2025/pdf/agency/bclc.pdf";
export const publicHealth="https://www.who.int/news-room/fact-sheets/detail/gambling/";
export const announcement="https://news.gov.bc.ca/releases/2026PSSG0025-000312";
export const gamblingSources=[
  "BCLC · 2024/25 · CAD thousands · revenue "+fiscal.revenue+", net income "+fiscal.netIncome+
    ", provincial distribution "+fiscal.distribution+", cash paid "+fiscal.cashPaid+" · "+statements,
  "WHO · 2 December 2024 · Gambling harms and potential government incentives · "+publicHealth,
  "British Columbia · 25 March 2026 · Announcement of a change to gambling support services · "+announcement
];

// Both controls are whole percentages. Keep calculations in dollars until display.
export function compareDistribution(decline:number,coverage:number){
  if(![decline,coverage].every(n=>Number.isInteger(n)&&n>=0&&n<=100))
    throw new RangeError("Choose a whole percentage from 0 to 100.");
  const baseline=fiscal.distribution*1000;
  const loss=baseline*decline/100;
  const replacement=loss*coverage/100;
  return {remaining:baseline-loss,loss,replacement,gap:loss-replacement};
}
