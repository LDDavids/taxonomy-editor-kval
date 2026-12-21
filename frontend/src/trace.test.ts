import { describe, expect, it } from "vitest";
import { createExplorer, setItemLinks } from "./trace";
import type { Project } from "./project";

const project: Project = {
  id: "team", name: "Team", columns: [
    { id: "team", label: "Team", fields: [] },
    { id: "activities", label: "Activities", fields: [] },
    { id: "gear", label: "Gear", fields: [] },
    { id: "location", label: "Locations", fields: [] }
  ],
  items: [
    { id: "anna", columnId: "team", label: "Anna" },
    { id: "mark", columnId: "team", label: "Mark" },
    { id: "hike", columnId: "activities", label: "Hike" },
    { id: "night", columnId: "activities", label: "Night hike" },
    { id: "compass", columnId: "gear", label: "Compass" },
    { id: "lamp", columnId: "gear", label: "Lamp" },
    { id: "shed", columnId: "location", label: "Shed" }
  ],
  rules: [["team", "activities"], ["activities", "gear"], ["gear", "location"]],
  links: [["anna", "hike"], ["anna", "night"], ["mark", "hike"],
    ["hike", "compass"], ["night", "compass"], ["night", "lamp"], ["compass", "shed"]]
};

describe("configurable explorer", () => {
  it("uses one selection column and follows all configured columns without returning to a role", () => {
    const result = createExplorer(project).trace(["anna"], "OR");
    expect(result.related).toEqual(new Set(["hike", "night", "compass", "lamp", "shed"]));
    expect(result.context).toEqual(new Set(["hike", "night", "compass"]));
    expect(result.weak.size).toBe(0);
    expect(result.related.has("mark")).toBe(false);
  });

  it("combines any or all of the selected elements and keeps common results' connectors", () => {
    const explorer = createExplorer(project);
    expect(explorer.trace(["anna", "mark"], "OR").related.has("lamp")).toBe(true);
    const common = explorer.trace(["anna", "mark"], "AND");
    expect(common.related.has("lamp")).toBe(false);
    expect(common.related.has("compass")).toBe(true);
    expect(common.context.has("night")).toBe(true);
  });

  it("overrides matching per direction and leaves intermediate paths available to other results", () => {
    const explorer = createExplorer({ ...project, matchOverrides: [
      { sourceColumnId: "team", targetColumnId: "activities", mode: "AND" },
      { sourceColumnId: "team", targetColumnId: "gear", mode: "OR" }
    ] });
    for (const mode of ["OR", "AND"] as const) {
      const result = explorer.trace(["anna", "mark"], mode);
      expect(result.related.has("hike")).toBe(true);
      expect(result.related.has("night")).toBe(false);
      expect(result.context.has("night")).toBe(true);
      expect(result.related.has("lamp")).toBe(true);
    }
    expect(explorer.trace(["compass", "lamp"], "AND").related.has("mark")).toBe(false);
    expect(explorer.trace(["compass", "lamp"], "OR").related.has("mark")).toBe(true);
  });

  it("uses the destination's override for weak results", () => {
    const withHierarchy: Project = { ...project, items: [
      ...project.items, { id: "parent", columnId: "activities", label: "Parent" },
      { id: "child", columnId: "activities", label: "Child", parentId: "parent" }
    ], links: [...project.links, ["anna", "child"]] };
    const trace = (mode: "OR" | "AND") => createExplorer({ ...withHierarchy, matchOverrides: [
      { sourceColumnId: "team", targetColumnId: "activities", mode }
    ] });
    expect(trace("AND").trace(["anna", "mark"], "OR").weak.has("parent")).toBe(false);
    expect(trace("OR").trace(["anna", "mark"], "AND").weak.has("parent")).toBe(true);
  });

  it("traces descendants when a parent is selected and keeps parents as context", () => {
    const tree = { ...project, items: [
      ...project.items, { id: "outdoor", columnId: "activities", label: "Outdoor" },
      { id: "off-route", columnId: "activities", label: "Route", parentId: "outdoor" }
    ], links: [...project.links, ["off-route", "lamp"]] as Project["links"] };
    const explorer = createExplorer(tree);
    expect(explorer.trace(["outdoor"], "OR").related.has("lamp")).toBe(true);
    const fromLamp = explorer.trace(["lamp"], "OR");
    expect(fromLamp.related.has("off-route")).toBe(true);
    expect(fromLamp.related.has("outdoor")).toBe(false);
    expect(fromLamp.context.has("outdoor")).toBe(true);
    expect(fromLamp.weak.has("outdoor")).toBe(true);
  });

  it("finds weak matches through a parent in either direction and gives direct matches priority", () => {
    const tree: Project = { ...project, items: [
      ...project.items, { id: "outdoor", columnId: "activities", label: "Outdoor" },
      { id: "off-route", columnId: "activities", label: "Route", parentId: "outdoor" }
    ], links: [...project.links, ["outdoor", "lamp"], ["outdoor", "compass"], ["off-route", "compass"]] };
    const explorer = createExplorer(tree);
    const fromChild = explorer.trace(["off-route"], "OR");
    expect(fromChild.weak.has("lamp")).toBe(true);
    expect(fromChild.weak.has("compass")).toBe(false);
    expect(fromChild.related.has("compass")).toBe(true);
    expect(explorer.trace(["lamp"], "OR").weak.has("off-route")).toBe(true);
    expect(explorer.coverageColor("outdoor", "team")).toBe("red");
    expect(explorer.coverageColor("off-route", "gear")).toBe("green");
    expect(explorer.coverageColor("lamp", "activities")).toBe("green");
  });

  it("counts distinct direct links for an unordered pair's green threshold", () => {
    const explorer = createExplorer({ ...project,
      items: [...project.items, { id: "other", columnId: "team", label: "Other" },
        { id: "child", columnId: "team", label: "Child", parentId: "anna" }],
      links: [...project.links, ["mark", "hike"]],
      linkThresholds: [{ columns: ["activities", "team"], greenMin: 2 }]
    });
    expect(explorer.coverageColor("anna", "activities")).toBe("green");
    expect(explorer.coverageColor("mark", "activities")).toBe("orange");
    expect(explorer.coverageColor("child", "activities")).toBe("orange");
    expect(explorer.coverageColor("other", "activities")).toBe("red");
    expect(explorer.coverageColor("night", "team")).toBe("orange");
    expect(explorer.coverageColor("hike", "gear")).toBe("green");
  });

  it("rejects links outside allowed column pairs and preserves other items' links", () => {
    expect(() => setItemLinks(project, "anna", ["compass"])).toThrow("allowed");
    const links = setItemLinks(project, "anna", ["night", "night"]);
    expect(links).toContainEqual(["mark", "hike"]);
    expect(links.filter(pair => pair.includes("anna"))).toEqual([["anna", "night"]]);
  });
});
