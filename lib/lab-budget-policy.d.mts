export const LAB_BUDGET_LIMITS: Readonly<{
 global: Readonly<Record<"admission"|"workshop"|"review"|"checkpoint"|"workshop-ingress",number>>;
 account: Readonly<Record<"admission"|"workshop"|"review"|"checkpoint",number>>;
 workshop: Readonly<Record<"workshop"|"review"|"checkpoint",number>>;
}>;
