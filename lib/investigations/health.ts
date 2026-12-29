// Historical public indicators only. No personal data or live inventory.
export const healthRecords = new Map([
  ["question-counselling-waits",{
    area:"Canada · Reporting jurisdictions",period:"2023/24",publisher:"CIHI",
    observation:"Among clients in the scheduled community mental health counselling data, one in ten waited at least 143 days.",
    limit:"The figures exclude walk-ins and privately paid care. They cannot predict a particular person’s wait.",
    url:"https://www.cihi.ca/en/taking-the-pulse-measuring-shared-priorities-for-canadian-health-care-2024/making-mental-health-and-substance-use-services-accessible-in-the-community"
  }],
  ["question-treatment-access",{
    area:"British Columbia",period:"June 2025",publisher:"B.C. Ministry of Health",
    observation:"B.C. counted 3,780 publicly funded community beds for adults and youth across withdrawal management, treatment, supportive recovery and transitions.",
    limit:"This is historical capacity across several services. Staffing, vacancies and time to admission are unknown.",
    url:"https://www2.gov.bc.ca/assets/gov/health/mental-health/building_a_mental_health_and_substance_use_system_of_care_snapshot.pdf#page=30"
  }]
]);
