import { expect, it } from "vitest";
import { projectRoute, projectUrl, recordUrl } from "./projectNavigation";

it("opens the projects list when no project is specified", () => {
  expect(projectUrl()).toBe("/Projects/");
  expect(projectRoute("?code=login&state=state")).toEqual({ projectId: null, itemId: null });
  expect(projectRoute("?item=orphan")).toEqual({ projectId: null, itemId: null });
});

it("opens a publication or problem feature on its original details page", () => {
  expect(recordUrl("publications", "papers", "papers:p/1")).toBe("/Papers/view.html?id=p%2F1");
  expect(recordUrl("publications", "taxonomy", "taxonomy:t1")).toBe("/Taxonomy/view.html?id=t1");
});

it("gives a custom record its own URL and keeps its project in the back link", () => {
  expect(recordUrl("my project", "people", "a&b")).toBe("/Projects/?project=my+project&item=a%26b");
  expect(projectUrl("my project")).toBe("/Projects/?project=my+project");
  expect(projectRoute("?project=my+project&item=a%26b")).toEqual({ projectId: "my project", itemId: "a&b" });
});
