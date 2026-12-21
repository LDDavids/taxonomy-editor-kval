import { classicDirectory } from "./project";

const projectsPath = "/Projects/";

export interface ShareAccess {
  projectId: string;
  token: string;
}

export function projectUrl(projectId: string | null = null, edit = false): string {
  if (!projectId) return projectsPath;
  const query = new URLSearchParams({ project: projectId });
  if (edit) query.set("edit", "1");
  return projectsPath + "?" + query;
}

export function sharedProjectUrl(access: ShareAccess, itemId?: string): string {
  const query = new URLSearchParams({ shared: access.projectId });
  if (itemId) query.set("item", itemId);
  return projectsPath + "?" + query + "#" + new URLSearchParams({ key: access.token });
}

export function projectRoute(search: string, hash = "") {
  const query = new URLSearchParams(search);
  const sharedId = query.get("shared");
  const share = sharedId ? {
    projectId: sharedId,
    token: new URLSearchParams(hash.replace(/^#/, "")).get("key") ?? ""
  } : null;
  const projectId = sharedId || query.get("project") || null;
  return { projectId, itemId: projectId ? query.get("item") : null, share,
    edit: !!projectId && !share && query.get("edit") === "1" };
}

export function recordUrl(projectId: string, columnId: string, itemId: string, share?: ShareAccess | null): string {
  if (share) return sharedProjectUrl(share, itemId);
  const directory = classicDirectory[columnId];
  if (projectId === "publications" && directory) {
    const id = itemId.slice(columnId.length + 1);
    return "/" + directory + "/view.html?" + new URLSearchParams({ id });
  }
  return projectsPath + "?" + new URLSearchParams({ project: projectId, item: itemId });
}
