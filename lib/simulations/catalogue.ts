// Keep public navigation separate from the calculation and rendering code.
export const busListing={slug:"last-bus",title:"The Last Bus",topic:"Housing",issueId:"HL-HOUSING-0001",edition:3,
    prompt:"Design a night route for hospital workers. Which neighbourhoods lose service?"} as const;
export const registerListing={slug:"seven-days",title:"Seven Days",topic:"Governance",issueId:"HL-GOVERNANCE-0001",edition:3,
    prompt:"Give residents an update on every overdue repair. Which dates have both offices agreed to?"} as const;
export const simulations=[busListing,registerListing] as const;

export type Listing=typeof simulations[number];
export const simulationPath=(item:Listing)=>"/projects/"+item.slug;
export const simulationFor=(id:string,version:number)=>simulations.find(item=>item.issueId===id&&version>=item.edition);
