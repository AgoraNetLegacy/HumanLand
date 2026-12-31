// V4-03: explicit, scoped source relationships; no inference from URLs.
// Callers must supply only records visible to the current reader.
export type SourceNode = { id: string; kind: "publication" | "observation" | "dataset" };
export type SourceLink = {
  id: string; from: string; to: string;
  status: "proposed" | "accepted" | "disputed";
  attribution: "human" | "ai"; reason: string;
};
export function traceSourceGraph(nodes: readonly SourceNode[], links: readonly SourceLink[], roots: readonly string[]) {
  const byId = new Map(nodes.map(n => [n.id,n]));
  if (byId.size !== nodes.length || new Set(links.map(l=>l.id)).size !== links.length)
    throw Error("Duplicate provenance identifier");
  const origins = new Set<string>(), unresolved = new Set<string>();
  const disputes = new Set<string>(), suggestions = new Set<string>();
  const outgoing = new Map<string, SourceLink[]>();
  for (const link of links) {
    const list = outgoing.get(link.from) ?? [];
    list.push(link); outgoing.set(link.from,list);
  }
  // Iterative traversal: bounded by visible nodes and edges, including cycles.
  const visited = new Set<string>(), pending = [...roots];
  while (pending.length) {
    const id = pending.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = byId.get(id);
    if (!node) { unresolved.add(id); continue; }
    if (node.kind !== "publication") { origins.add(id); continue; }
    let accepted = false;
    for (const link of outgoing.get(id) ?? []) {
      if (link.status === "disputed") { disputes.add(link.id); unresolved.add(id); }
      else if (link.status !== "accepted" || link.attribution === "ai") {
        suggestions.add(link.id); unresolved.add(id);
      } else { accepted = true; pending.push(link.to); }
    }
    if (!accepted) unresolved.add(id);
  }
  // Determine which visited publications have a path to a known origin.
  const reachable = new Set(origins);
  const reverse = new Map<string,string[]>();
  for (const link of links) {
    if (link.status !== "accepted" || link.attribution !== "human" ||
        byId.get(link.from)?.kind !== "publication" || !visited.has(link.from)) continue;
    const list = reverse.get(link.to) ?? [];
    list.push(link.from); reverse.set(link.to,list);
  }
  const queue = [...origins];
  for (let i=0;i<queue.length;i++) {
    for (const parent of reverse.get(queue[i]) ?? []) {
      if (!reachable.has(parent)) { reachable.add(parent); queue.push(parent); }
    }
  }
  for (const id of visited) if (!reachable.has(id)) unresolved.add(id);
  return {
    origins: [...origins].sort(), unresolved: [...unresolved].sort(),
    disputes: [...disputes].sort(), suggestions: [...suggestions].sort(),
    // Distinct recorded origins do not prove independent observations.
    independence: "unknown" as const
  };
}
