export function demoEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
}
export const DEMO_HANDLES = ["alice", "ben", "casey"] as const;
