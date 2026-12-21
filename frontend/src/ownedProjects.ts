import type { Project } from "./project";
import type { ShareAccess } from "./projectNavigation";

export interface AccountSession {
  id: string;
  isAdmin: boolean;
  getToken: () => Promise<string>;
}

export type ProjectSummary = Pick<Project, "id" | "name"> & { updatedAt?: string | null };

export interface OwnedProject {
  id: string;
  revision: number;
  content: Omit<Project, "id">;
  updatedAt?: string;
}

export class ProjectRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function authorizedRequest(account: AccountSession, path: string, options: RequestInit) {
  const token = await account.getToken();
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(import.meta.env.BASE_URL + "api/projects" + path, { ...options, headers });
}

async function request<T>(account: AccountSession, path: string, options: RequestInit): Promise<T> {
  return readResponse(await authorizedRequest(account, path, options));
}

export async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    throw new ProjectRequestError(response.status,
      typeof body?.detail === "string" ? body.detail : "Could not complete the project request.");
  }
  return response.json();
}

export function readShareStatus(account: AccountSession, id: string, signal: AbortSignal) {
  return request<{ active: boolean; token?: string }>(account, "/" + encodeURIComponent(id) + "/share", { signal });
}

export function createViewingLink(account: AccountSession, id: string, signal: AbortSignal) {
  return request<{ token: string }>(account, "/" + encodeURIComponent(id) + "/share", { method: "POST", signal });
}

export function revokeViewingLink(account: AccountSession, id: string, signal: AbortSignal) {
  return request<{ active: boolean }>(account, "/" + encodeURIComponent(id) + "/share", { method: "DELETE", signal });
}

export async function readSharedProject(access: ShareAccess, signal: AbortSignal): Promise<Project> {
  const response = await fetch(import.meta.env.BASE_URL + "api/shared/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(access),
    signal
  });
  return readResponse(response);
}

export function listOwnedProjects(account: AccountSession, signal: AbortSignal) {
  return request<ProjectSummary[]>(account, "", { signal });
}

export function readOwnedProject(account: AccountSession, id: string, signal: AbortSignal) {
  return request<OwnedProject>(account, "/" + encodeURIComponent(id), { signal });
}

export async function deleteOwnedProject(account: AccountSession, id: string, signal: AbortSignal) {
  const response = await authorizedRequest(account, "/" + encodeURIComponent(id), { method: "DELETE", signal });
  if (!response.ok) await readResponse(response);
}

export function saveOwnedProject(account: AccountSession, { id, ...content }: Project, revision?: number) {
  const creating = revision === undefined;
  return request<OwnedProject>(account, creating ? "" : "/" + encodeURIComponent(id), {
    method: creating ? "POST" : "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(creating ? { requestId: id, content } : { revision, content }),
    signal: AbortSignal.timeout(20000)
  });
}
