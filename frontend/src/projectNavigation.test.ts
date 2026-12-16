import { expect, it } from "vitest";
import { projectUrl, recordUrl } from "./projectNavigation";

it("opens a publication or problem feature on its original details page", () => {
  expect(recordUrl("publications", "papers", "papers:p/1")).toBe("/Papers/view.html?id=p%2F1");
  expect(recordUrl("publications", "taxonomy", "taxonomy:t1")).toBe("/Taxonomy/view.html?id=t1");
});

it("gives a custom record its own URL and keeps its project in the back link", () => {
  expect(recordUrl("my project", "people", "a&b")).toBe("/Projects/?project=my+project&item=a%26b");
  expect(projectUrl("my project")).toBe("/Projects/?project=my+project");
});
