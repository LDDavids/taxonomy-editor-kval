export function createProjectTrace(project) {
  const columnByItem = new Map();
  const neighbors = new Map();

  for (const column of project.columns) {
    for (const item of column.items) {
      columnByItem.set(item.id, column.id);
      neighbors.set(item.id, new Set());
    }
  }

  for (const [left, right] of project.links) {
    if (!neighbors.has(left) || !neighbors.has(right)) continue;
    if (columnByItem.get(left) === columnByItem.get(right)) continue;
    neighbors.get(left).add(right);
    neighbors.get(right).add(left);
  }

  return function trace(selectedIds) {
    const paths = [];

    for (const source of new Set(selectedIds)) {
      if (!neighbors.has(source)) continue;

      for (const related of neighbors.get(source)) {
        paths.push([source, related]);
        for (const target of neighbors.get(related)) {
          // Stop a path from returning to the starting role, e.g. team → activity → team.
          if (columnByItem.get(target) === columnByItem.get(source)) continue;
          paths.push([source, related, target]);
        }
      }
    }

    return paths;
  };
}
