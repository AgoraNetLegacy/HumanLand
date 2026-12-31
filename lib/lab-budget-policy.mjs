// Shared thresholds for enforcement and read-only Sentinel reporting.
export const LAB_BUDGET_LIMITS=Object.freeze({
 global:Object.freeze({acknowledge:240,admission:300,workshop:300,review:300,checkpoint:120,"workshop-ingress":900}),
 account:Object.freeze({acknowledge:30,admission:60,workshop:60,review:60,checkpoint:12}),
 workshop:Object.freeze({workshop:120,review:120,checkpoint:60})
});
