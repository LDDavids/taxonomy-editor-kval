import type { Project } from "./project";

type BrowserStorage = Pick<Storage, "length" | "key" | "getItem">;
const prefix = "taxonomyExplorer.project.v1:";
const previousKey = "taxonomyExplorer.projects.v1";

function previousProjects(storage: BrowserStorage): Project[] {
  const saved = JSON.parse(storage.getItem(previousKey) ?? "[]");
  if (!Array.isArray(saved)) throw new Error("Invalid saved project list.");
  return saved;
}

export function listProjects(storage: BrowserStorage): Project[] {
  const projects = new Map(previousProjects(storage).map(project => [project.id, project]));
  // The newer per-project entries take precedence over the original shared browser list.
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const value = storage.getItem(key);
    if (value) projects.set(key.slice(prefix.length), JSON.parse(value));
  }
  return [...projects.values()];
}

