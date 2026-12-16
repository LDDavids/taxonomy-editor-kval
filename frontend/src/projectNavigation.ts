import { classicDirectory } from "./project";

export function projectUrl(projectId: string): string {
  return "/Projects/?" + new URLSearchParams({ project: projectId });
}

export function recordUrl(projectId: string, columnId: string, itemId: string): string {
  const directory = classicDirectory[columnId];
  if (projectId === "publications" && directory) {
    const id = itemId.slice(columnId.length + 1);
    return "/" + directory + "/view.html?" + new URLSearchParams({ id });
  }
  return "/Projects/?" + new URLSearchParams({ project: projectId, item: itemId });
}
