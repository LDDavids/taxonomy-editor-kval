import { containsPair, type Item, type Pair, type Project } from "./project";

export type MatchMode = "OR" | "AND";
type Match = { sources: Set<string>; connectors: Set<string> };

export function createExplorer(project: Project) {
  const items = new Map(project.items.map(item => [item.id, item]));
  const neighbors = new Map(project.items.map(item => [item.id, new Set<string>()]));
  const weakNeighbors = new Map(project.items.map(item => [item.id, new Set<string>()]));
  const children = new Map<string, string[]>();

  for (const item of project.items) {
    if (!item.parentId) continue;
    const siblings = children.get(item.parentId) ?? [];
    siblings.push(item.id);
    children.set(item.parentId, siblings);
  }
  for (const [left, right] of project.links) {
    if (!neighbors.has(left) || !neighbors.has(right)) continue;
    if (!containsPair(project.rules, items.get(left)!.columnId, items.get(right)!.columnId)) continue;
    neighbors.get(left)!.add(right);
    neighbors.get(right)!.add(left);
  }

  function addWeakLink(left: string, right: string) {
    if (left === right || neighbors.get(left)?.has(right)) return;
    weakNeighbors.get(left)?.add(right);
    weakNeighbors.get(right)?.add(left);
  }

  for (const item of project.items) {
    // Inherit one endpoint of an explicit link through the same column's hierarchy.
    // Inferred links stay separate so they cannot create a chain of inherited relationships.
    let parentId = item.parentId;
    const seen = new Set([item.id]);
    while (parentId && !seen.has(parentId)) {
      const parent = items.get(parentId);
      if (!parent || parent.columnId !== item.columnId) break;
      seen.add(parentId);
      for (const target of neighbors.get(item.id) ?? []) addWeakLink(parentId, target);
      for (const target of neighbors.get(parentId) ?? []) addWeakLink(item.id, target);
      parentId = parent.parentId;
    }
  }

  function connectionTo(id: string, columnId: string): "direct" | "weak" | "none" {
    for (const target of neighbors.get(id) ?? []) if (items.get(target)?.columnId === columnId) return "direct";
    for (const target of weakNeighbors.get(id) ?? []) if (items.get(target)?.columnId === columnId) return "weak";
    return "none";
  }

  function branch(id: string): Set<string> {
    const ids = new Set([id]);
    // Set iteration includes newly discovered children and stops naturally on a repeated ID.
    for (const parent of ids) {
      for (const child of children.get(parent) ?? []) ids.add(child);
    }
    return ids;
  }

  function trace(selectedIds: Iterable<string>, mode: MatchMode) {
    const sourceIds = [...new Set(selectedIds)].filter(id => items.has(id));
    const selected = new Set<string>();
    const byTarget = new Map<string, Match>();
    const weakByTarget = new Map<string, Match>();
    for (const source of sourceIds) {
      for (const id of branch(source)) {
        selected.add(id);
        walk([id], new Set([items.get(id)!.columnId]), source);
      }
    }

    function record(matches: Map<string, Match>, target: string, path: string[], source: string) {
      const routes = matches.get(target) ?? { sources: new Set<string>(), connectors: new Set<string>() };
      routes.sources.add(source);
      path.slice(1).forEach(id => routes.connectors.add(id));
      matches.set(target, routes);
    }

    function walk(path: string[], columns: Set<string>, source: string) {
      const last = path[path.length - 1];
      for (const next of neighbors.get(last) ?? []) {
        const column = items.get(next)!.columnId;
        // Returning through a shared activity must not pull in other team members.
        if (columns.has(column)) continue;
        const route = [...path, next];
        record(byTarget, next, path, source);
        // The original explorer crosses at most three links, from requirements to solutions.
        if (route.length < 4) walk(route, new Set([...columns, column]), source);
      }
      for (const next of weakNeighbors.get(last) ?? []) {
        if (!columns.has(items.get(next)!.columnId)) record(weakByTarget, next, path, source);
      }
    }

    const related = new Set<string>();
    const context = new Set<string>();
    const weak = new Set<string>();
    for (const [target, routes] of byTarget) {
      if (mode === "AND" && routes.sources.size !== sourceIds.length) continue;
      related.add(target);
      routes.connectors.forEach(id => context.add(id));
    }
    for (const [target, routes] of weakByTarget) {
      if (related.has(target) || selected.has(target)) continue;
      const sources = new Set([...(byTarget.get(target)?.sources ?? []), ...routes.sources]);
      if (mode === "AND" && sources.size !== sourceIds.length) continue;
      weak.add(target);
      context.add(target);
      routes.connectors.forEach(id => context.add(id));
    }
    for (const id of [...related, ...context]) {
      // A matched child gives its parent context, without adding a direct match.
      let parent = items.get(id)?.parentId;
      const seen = new Set([id]);
      while (parent && !seen.has(parent)) {
        seen.add(parent);
        context.add(parent);
        parent = items.get(parent)?.parentId;
      }
    }

    return { selected, related, context, weak };
  }

  return { trace, items, children, connectionTo };
}

export function setItemLinks(project: Project, sourceId: string, targetIds: string[]): Pair[] {
  const byId = new Map<string, Item>(project.items.map(item => [item.id, item]));
  const source = byId.get(sourceId);
  const links = project.links.filter(pair => !pair.includes(sourceId));
  for (const targetId of new Set(targetIds)) {
    const target = byId.get(targetId);
    if (!source || !target || !containsPair(project.rules, source.columnId, target.columnId)) {
      throw new Error("One or more links are outside the allowed column pairs.");
    }
    links.push([sourceId, targetId]);
  }
  return links;
}
