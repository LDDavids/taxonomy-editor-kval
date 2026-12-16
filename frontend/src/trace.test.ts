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
    expect(explorer.connectionTo("outdoor", "team")).toBe("none");
    expect(explorer.connectionTo("off-route", "gear")).toBe("direct");
  });

  it("rejects links outside allowed column pairs and preserves other items' links", () => {
    expect(() => setItemLinks(project, "anna", ["compass"])).toThrow("allowed");
    const links = setItemLinks(project, "anna", ["night", "night"]);
    expect(links).toContainEqual(["mark", "hike"]);
    expect(links.filter(pair => pair.includes("anna"))).toEqual([["anna", "night"]]);
  });
});
