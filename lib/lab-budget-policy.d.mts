export const LAB_BUDGET_LIMITS: Readonly<{
 global: Readonly<Record<"acknowledge"|"admission"|"workshop"|"review"|"checkpoint"|"workshop-ingress",number>>;
 account: Readonly<Record<"acknowledge"|"admission"|"workshop"|"review"|"checkpoint",number>>;
 workshop: Readonly<Record<"workshop"|"review"|"checkpoint",number>>;
}>;
