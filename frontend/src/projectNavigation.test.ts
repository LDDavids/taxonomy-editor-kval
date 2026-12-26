import { expect, it } from "vitest";
import { projectRoute, projectUrl, recordUrl, sharedProjectUrl } from "./projectNavigation";

it("opens the projects list when no project is specified", () => {
  expect(projectUrl()).toBe("/Projects/");
  expect(projectRoute("?code=login&state=state")).toEqual({ projectId: null, itemId: null, share: null, edit: false });
  expect(projectRoute("?item=orphan")).toEqual({ projectId: null, itemId: null, share: null, edit: false });
});

it("opens a publication or problem feature in Project Explorer's item details", () => {
  expect(recordUrl("publications", "papers:p/1")).toBe("/Projects/?project=publications&item=papers%3Ap%2F1");
  expect(recordUrl("publications", "taxonomy:t1")).toBe("/Projects/?project=publications&item=taxonomy%3At1");
});

it("gives a custom record its own URL and keeps its project in the back link", () => {
  expect(recordUrl("my project", "a&b")).toBe("/Projects/?project=my+project&item=a%26b");
  expect(projectUrl("my project")).toBe("/Projects/?project=my+project");
  expect(projectRoute("?project=my+project&item=a%26b")).toEqual({
    projectId: "my project", itemId: "a&b", share: null, edit: false
  });
});

it("links directly to edit mode from the private projects list", () => {
  expect(projectUrl("my project", true)).toBe("/Projects/?project=my+project&edit=1");
  expect(projectRoute("?project=my+project&edit=1").edit).toBe(true);
  expect(projectRoute("?shared=my+project&edit=1", "#key=secret_key").edit).toBe(false);
});

it("keeps the viewing key in the fragment when navigating to and from shared item details", () => {
  const share = { projectId: "project-one", token: "secret_key" };
  expect(sharedProjectUrl(share)).toBe("/Projects/?shared=project-one#key=secret_key");
  const url = new URL(recordUrl(share.projectId, "a&b", share), "http://localhost");
  expect(url.search).toBe("?shared=project-one&item=a%26b");
  expect(projectRoute(url.search, url.hash)).toEqual({ projectId: "project-one", itemId: "a&b", share, edit: false });
  expect(projectRoute(url.search).share).toEqual({ ...share, token: "" });
});
