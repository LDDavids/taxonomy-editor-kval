import { classicDirectory } from "./project";

const projectsPath = "/Projects/";

export function projectUrl(projectId: string | null = null): string {
  return projectId ? projectsPath + "?" + new URLSearchParams({ project: projectId }) : projectsPath;
}

export function projectRoute(search: string) {
  const query = new URLSearchParams(search);
  const projectId = query.get("project") || null;
  return { projectId, itemId: projectId ? query.get("item") : null };
}

export function recordUrl(projectId: string, columnId: string, itemId: string): string {
  const directory = classicDirectory[columnId];
  if (projectId === "publications" && directory) {
    const id = itemId.slice(columnId.length + 1);
    return "/" + directory + "/view.html?" + new URLSearchParams({ id });
  }
  return projectsPath + "?" + new URLSearchParams({ project: projectId, item: itemId });
}
