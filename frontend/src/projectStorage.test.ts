import { expect, it } from "vitest";
import { listProjects } from "./projectStorage";
import type { Project } from "./project";

class BrowserStorage {
  private readonly data = new Map<string, string>();
  get length() { return this.data.size; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

const project = (id: string, name: string): Project => ({ id, name, columns: [], items: [], rules: [], links: [] });

it("reads projects saved under both browser formats", () => {
  const storage = new BrowserStorage();
  storage.setItem("taxonomyExplorer.projects.v1", JSON.stringify([project("a", "Project A")]));
  storage.setItem("taxonomyExplorer.project.v1:b", JSON.stringify(project("b", "Project B")));
  expect(listProjects(storage).map(item => item.name)).toEqual(["Project A", "Project B"]);
});

it("uses the newer per-project record if both formats contain the same project", () => {
  const storage = new BrowserStorage();
  storage.setItem("taxonomyExplorer.projects.v1", JSON.stringify([project("a", "Original")]));
  storage.setItem("taxonomyExplorer.project.v1:a", JSON.stringify(project("a", "Newer save")));
  expect(listProjects(storage).map(item => item.name)).toEqual(["Newer save"]);
});
